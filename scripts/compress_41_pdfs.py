import json
import os
import sys
import pymupdf

sys.stdout.reconfigure(encoding="utf-8")

PROJECT_ROOT = r"E:\Antigravity_Projects\egyptology-library"
SERVER_DIR = os.path.join(PROJECT_ROOT, "server")
DATA_DIR = os.path.join(PROJECT_ROOT, "src", "data")
OUT_PDF_DIR = os.path.join(PROJECT_ROOT, "public_pdfs")
os.makedirs(OUT_PDF_DIR, exist_ok=True)

with open(os.path.join(SERVER_DIR, "book-paths.json"), encoding="utf-8") as f:
    src_paths = json.load(f)

with open(os.path.join(DATA_DIR, "books.json"), encoding="utf-8") as f:
    books = json.load(f)

books_by_id = {b["id"]: b for b in books}
new_paths = {}

orig_total_bytes = 0
comp_total_bytes = 0

for book_id, src_path in src_paths.items():
    if not os.path.exists(src_path):
        print(f"SKIP MISSING: {book_id}")
        continue

    orig_sz = os.path.getsize(src_path)
    orig_total_bytes += orig_sz
    out_path = os.path.join(OUT_PDF_DIR, f"{book_id}.pdf")

    try:
        doc = pymupdf.open(src_path)
        orig_mb = orig_sz / (1024 * 1024)

        # Smart compression: downsample oversized scan images (> 15 MB PDFs) while keeping crisp readability
        if orig_mb > 35:
            doc.rewrite_images(
                dpi_threshold=150,
                dpi_target=120,
                quality=68,
                lossy=True,
                lossless=True,
                bitonal=False,
            )
        elif orig_mb > 15:
            doc.rewrite_images(
                dpi_threshold=170,
                dpi_target=135,
                quality=74,
                lossy=True,
                lossless=True,
                bitonal=False,
            )

        doc.save(
            out_path,
            garbage=4,
            deflate=True,
            deflate_images=True,
            deflate_fonts=True,
            clean=False,
        )
        doc.close()

        comp_sz = os.path.getsize(out_path)
        # If compression somehow made a tiny file bigger, copy original instead
        if comp_sz > orig_sz:
            import shutil
            shutil.copy2(src_path, out_path)
            comp_sz = orig_sz

        comp_total_bytes += comp_sz
        new_paths[book_id] = out_path
        if book_id in books_by_id:
            books_by_id[book_id]["sizeMB"] = round(comp_sz / (1024 * 1024), 1)
            books_by_id[book_id]["originalSizeMB"] = round(orig_mb, 1)

        pct = round((1 - comp_sz / orig_sz) * 100, 1) if orig_sz else 0
        print(f"  {book_id:20s}: {orig_mb:6.1f} MB -> {comp_sz/(1024*1024):6.1f} MB ({pct:+5.1f}%)")
    except Exception as e:
        print(f"  ERR {book_id}: {e} -> copying original")
        import shutil
        shutil.copy2(src_path, out_path)
        comp_total_bytes += orig_sz
        new_paths[book_id] = out_path

# Save updated paths pointing strictly to public_pdfs/<id>.pdf
with open(os.path.join(SERVER_DIR, "book-paths.json"), "w", encoding="utf-8") as f:
    json.dump(new_paths, f, ensure_ascii=False, indent=2)

# Save updated books.json with compressed sizes
with open(os.path.join(DATA_DIR, "books.json"), "w", encoding="utf-8") as f:
    json.dump(books, f, ensure_ascii=False, indent=2)

orig_mb_all = round(orig_total_bytes / (1024 * 1024), 1)
comp_mb_all = round(comp_total_bytes / (1024 * 1024), 1)
saved_pct = round((1 - comp_total_bytes / max(orig_total_bytes, 1)) * 100, 1)
print(f"\n=== COMPRESSION COMPLETE ({len(new_paths)} PDFs) ===")
print(f"Original total  : {orig_mb_all} MB ({round(orig_mb_all/1024, 2)} GB)")
print(f"Compressed total: {comp_mb_all} MB ({round(comp_mb_all/1024, 2)} GB) — Saved {saved_pct}%!")
