import json
import sys

sys.stdout.reconfigure(encoding="utf-8")

with open(r"E:\Antigravity_Projects\egyptology-library\audit\raw_scan.json", encoding="utf-8") as f:
    data = json.load(f)

interesting = [
    "185 (1)_250203_053751.pdf", "null-3.pdf", "doc (6)_٠٧٣٤٢٩.pdf", "doc (8).pdf", "doc-1.pdf",
    "561B26ABD0443235.pdf", "D_30302210103288.PDF", "AEL_1.pdf", "العارق.pdf", "اثار-1.pdf",
    "بدايات الديموطيقي.pdf", "العمارة-1.pdf", "العمارة.pdf", "الفنون_المصرية_حتي_نهاية_الأسرة_ال14.pdf",
    "الأجانب في مصر الفرعونية فى عصر الدولة الحديثة.pdf", "الدولة المتوسطه في مصر القديمه.pdf",
    "كتاب جاب الله علي جاب الله (1).pdf", "تاريخ بطلمي-1.pdf", "modern history (1).pdf",
    "modern history 2.pdf", "المعابد المصرية (عبد الرحمن)-1.pdf", "مقابر بني حسن الصورة والدلالة.pdf",
    "الديانة 2025.pdf", "الديانة المصرية القديمة 3.pdf", "الديانة المصرية القديمة.pdf",
    "الديانه المصريه القديمه تشرنى.pdf", "تاريخ بطلمي.pdf", "تاريخ مصر البطلمي.pdf",
    "تاريخ مصر الحديث 3.pdf", "تاريخ مصر الحديث.pdf", "تاريخ مصر القديم.pdf",
    "كتابي الهيرو.pdf", "كتابي هيرو الجزء التاني.pdf", "الهيرو3.pdf",
    "المتحف المصرى.pdf", "المتحف المصري (1).pdf", "المتحف المصري.pdf",
    "Eمتحف مصرى.pdf", "ديموطيقي 3.pdf", "قبطي بحيري.pdf", "مفتاح اللغة المصرية القديمة 3.pdf",
    "الادب المصري القديم.pdf", "المصرى سنوحى 3.pdf", "موسوعه الحضارة المصريه 3.pdf",
    "ديانة قدماء المصريين 2.pdf", "ديانة مصر القديمة 3.pdf", "الهة المصريين.pdf",
    "تاريخ وحضارة مصر القديمة 3.pdf", "كتاب دكتور عبد الحليم ( كامل ).pdf", "doc.pdf",
]

by_name = {r["filename"]: r for r in data}
for name in interesting:
    r = by_name.get(name)
    if not r:
        continue
    snip = r["snippet"].replace("\n", " ")[:180]
    print(f"[{r['folder'][:2]}] {name} ({r['pages']}p, {r['size_mb']}MB, CH:{int(r['avg_chars_per_page'])}, CRE:{r['creator'][:20]})")
    if r["pdf_title"] or r["pdf_author"]:
        print(f"   META: title={r['pdf_title'][:60]} | author={r['pdf_author'][:40]}")
    if snip:
        print(f"   TEXT: {snip}")
