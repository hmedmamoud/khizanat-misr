import json
import math
import os
import sys
import pymupdf

sys.stdout.reconfigure(encoding="utf-8")

LIBRARY_ROOT = r"E:\ملفاتي\كتب"
CLASSIFIED_JSON = r"E:\Antigravity_Projects\egyptology-library\audit\classified_books.json"
SHEETS_DIR = r"E:\Antigravity_Projects\egyptology-library\audit\yellow_sheets"
os.makedirs(SHEETS_DIR, exist_ok=True)

with open(CLASSIFIED_JSON, encoding="utf-8") as f:
    rows = json.load(f)

yellow = [r for r in rows if r["verdict"] == "REAL_BOOK" and r["legal_status"] == "NEEDS_REVIEW"]
yellow.sort(key=lambda x: (x["folder"], x["filename"]))

# Save indexed manifest of yellow books
manifest_path = os.path.join(SHEETS_DIR, "yellow_manifest.json")
for idx, r in enumerate(yellow, 1):
    r["yellow_idx"] = idx
with open(manifest_path, "w", encoding="utf-8") as f:
    json.dump(yellow, f, ensure_ascii=False, indent=2)

# Build contact sheets: 5 books per sheet, 4 pages per book (pages 0..3)
BOOKS_PER_SHEET = 5
PAGES_PER_BOOK = 4
CELL_W = 420
CELL_H = 560
HEADER_H = 38
PAD = 12
SHEET_W = PAD + PAGES_PER_BOOK * (CELL_W + PAD)

num_sheets = math.ceil(len(yellow) / BOOKS_PER_SHEET)

for s_idx in range(num_sheets):
    batch = yellow[s_idx * BOOKS_PER_SHEET : (s_idx + 1) * BOOKS_PER_SHEET]
    sheet_h = PAD + len(batch) * (HEADER_H + CELL_H + PAD)

    canvas_doc = pymupdf.open()
    page = canvas_doc.new_page(width=SHEET_W, height=sheet_h)
    # Light gray background
    page.draw_rect(page.rect, color=None, fill=(0.94, 0.93, 0.90))

    for row_i, item in enumerate(batch):
        y_top = PAD + row_i * (HEADER_H + CELL_H + PAD)
        # Draw header strip
        hdr_rect = pymupdf.Rect(PAD, y_top, SHEET_W - PAD, y_top + HEADER_H - 4)
        page.draw_rect(hdr_rect, color=None, fill=(0.1, 0.16, 0.25))
        label = f"#{item['yellow_idx']:02d}  [{item['folder'][:2]}]  {item['pages']}p  {item['size_mb']}MB  |  {item['filename'][:65]}"
        # Insert ASCII-safe tag + index (Arabic renders nicely via insert_htmlbox!)
        page.insert_htmlbox(
            pymupdf.Rect(PAD + 8, y_top + 4, SHEET_W - PAD - 8, y_top + HEADER_H - 4),
            f"<div style='color:#fff;font-family:sans-serif;font-size:15px;font-weight:bold;direction:ltr;'>#{item['yellow_idx']:02d} [{item['folder'][:2]}] ({item['pages']}p, {item['size_mb']}MB) — {item['filename']}</div>",
        )

        full_path = os.path.join(LIBRARY_ROOT, item["rel_path"])
        try:
            src = pymupdf.open(full_path)
            # Pick pages 0, 1, 2, 3 (or 0, 1, 2, 4 if page 3 is blank? Keep 0..3 consistently)
            for p_i in range(min(PAGES_PER_BOOK, len(src))):
                sp = src[p_i]
                r = sp.rect
                scale = min(CELL_W / max(r.width, 1), CELL_H / max(r.height, 1)) * 1.15
                scale = min(max(scale, 0.25), 2.0)
                pix = sp.get_pixmap(matrix=pymupdf.Matrix(scale, scale), alpha=False)
                img_bytes = pix.tobytes("jpeg", jpg_quality=78)
                x0 = PAD + p_i * (CELL_W + PAD)
                y0 = y_top + HEADER_H
                cell_rect = pymupdf.Rect(x0, y0, x0 + CELL_W, y0 + CELL_H)
                page.draw_rect(cell_rect, color=(0.75, 0.75, 0.75), fill=(1, 1, 1), width=1)
                page.insert_image(cell_rect, stream=img_bytes, keep_proportion=True)
            src.close()
        except Exception as e:
            print(f"Error rendering #{item['yellow_idx']} {item['filename']}: {e}")

    sheet_pix = page.get_pixmap(dpi=72, alpha=False)
    out_img = os.path.join(SHEETS_DIR, f"sheet_{s_idx + 1:02d}.jpg")
    sheet_pix.save(out_img, jpg_quality=82)
    canvas_doc.close()
    print(f"Saved {out_img} ({len(batch)} books)")

print(f"Done! Created {num_sheets} contact sheets for {len(yellow)} books.")
