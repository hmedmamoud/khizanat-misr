import json
import sys

sys.stdout.reconfigure(encoding="utf-8")

with open(r"E:\Antigravity_Projects\egyptology-library\audit\raw_scan.json", encoding="utf-8") as f:
    data = json.load(f)

keep_cats = {"full_book", "booklet_or_short_book", "academic_thesis"}
cands = [r for r in data if r["category"] in keep_cats]
excl_big = [r for r in data if r["category"] not in keep_cats and r["pages"] >= 60]

out_path = r"E:\Antigravity_Projects\egyptology-library\audit\candidates_dump.txt"
with open(out_path, "w", encoding="utf-8") as out:
    out.write(f"=== CANDIDATES ({len(cands)}) ===\n")
    for i, r in enumerate(sorted(cands, key=lambda x: (x["folder"], x["filename"])), 1):
        fc = r["folder"][:2]
        cat = r["category"][:6]
        cre = (r["creator"] or r["producer"] or "")[:24]
        out.write(f"{i:3d}|[{fc}]|{cat}|{r['pages']:4d}p|{r['size_mb']:6.1f}MB|CAM:{int(r['is_camscanner'])}|CH:{int(r['avg_chars_per_page']):4d}|{r['filename']}|CRE:{cre}\n")

    out.write(f"\n=== EXCLUDED BUT >= 60 PAGES ({len(excl_big)}) ===\n")
    for i, r in enumerate(sorted(excl_big, key=lambda x: -x["pages"]), 1):
        fc = r["folder"][:2]
        cat = r["category"][:12]
        out.write(f"{i:3d}|[{fc}]|{cat}|{r['pages']:4d}p|{r['size_mb']:6.1f}MB|{r['filename']}|{r['reasons']}\n")

print(f"Wrote {len(cands)} candidates and {len(excl_big)} large exclusions to {out_path}")
