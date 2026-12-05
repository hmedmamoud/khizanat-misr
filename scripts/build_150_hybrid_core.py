import json
import os
import re
import sys
import pymupdf

sys.stdout.reconfigure(encoding="utf-8")

LIBRARY_ROOT = r"E:\ملفاتي\كتب"
PROJECT_ROOT = r"E:\Antigravity_Projects\egyptology-library"
COVERS_DIR = os.path.join(PROJECT_ROOT, "public", "covers")
DATA_DIR = os.path.join(PROJECT_ROOT, "src", "data")
SERVER_DIR = os.path.join(PROJECT_ROOT, "server")
AUDIT_FINAL = os.path.join(PROJECT_ROOT, "audit", "classified_books_final.json")

os.makedirs(COVERS_DIR, exist_ok=True)

# 1. Load existing 41 handcrafted safe books
with open(os.path.join(DATA_DIR, "books.json"), encoding="utf-8") as f:
    existing_41 = json.load(f)

with open(os.path.join(SERVER_DIR, "book-paths.json"), encoding="utf-8") as f:
    safe_41_paths = json.load(f)

# Keep only the 41 safe books (in case script is re-run)
safe_41 = [b for b in existing_41 if b["rights"] in ("public_domain", "open_access")]
safe_filenames = {b["fileName"] for b in safe_41}

# 2. Load the 192 verified real books from audit
with open(AUDIT_FINAL, encoding="utf-8") as f:
    audit_rows = json.load(f)

FOLDER_TO_DEPT = {
    "01": "lang",
    "02": "arch",
    "03": "history",
    "04": "religion",
    "05": "greco-roman",
    "06": "islamic",
    "07": "coptic",
    "08": "near-east",
    "09": "arch",  # archaeology conservation / dictionary / tourism guidance books rescued from 09
}

DEPT_DEFAULT_ERA = {
    "lang": "pharaonic-all",
    "arch": "pharaonic-all",
    "history": "pharaonic-all",
    "religion": "pharaonic-all",
    "greco-roman": "greco-roman",
    "islamic": "islamic",
    "coptic": "coptic",
    "near-east": "modern",
}

def infer_era(text, dept_id):
    t = text.lower()
    if any(k in t for k in ["1936", "الحديث", "نابليون", "الجمهوري", "الشرقية", "مرشد سياحي", "السياحة"]):
        return "modern"
    if any(k in t for k in ["إسلام", "اسلام", "المماليك", "الأيوبية", "ابن طولون", "الأندلس", "أبو بكر", "عمر بن الخطاب", "المأمون", "المسجد", "مساجد", "الحشاشين", "عمرو بن العاص", "النبوي"]):
        return "islamic"
    if any(k in t for k in ["قبطي", "القبطية", "البيزنطي", "الرهبنة", "العائلة المقدسة", "الكنائس", "باخوميوس"]):
        return "coptic"
    if any(k in t for k in ["بطلم", "يونان", "إغريق", "اغريق", "رومان", "الإسكندرية", "الاسكندرية", "سنيكا", "هرقل"]):
        return "greco-roman"
    if any(k in t for k in ["الدولة الحديثة", "أخناتون", "اخناتون", "آتوني", "توت عنخ", "حتشبسوت", "نفرتيتي", "العمارنة", "رمسيس", "أحمس", "احمس", "سن نجم", "الأقصر", "الاقصر", "وادي الملوك", "وادى الملوك", "طيبة", "أبو سمبل", "late egyptian"]):
        return "new-kingdom"
    if any(k in t for k in ["الدولة الوسطى", "بني حسن", "middle egyptian"]):
        return "middle-kingdom"
    if any(k in t for k in ["الدولة القديمة", "ما قبل التاريخ", "ما قبل الأسرات", "الجيزة", "سقارة", "خوفو", "العصور الحجرية", "منف"]):
        return "old-kingdom"
    return DEPT_DEFAULT_ERA.get(dept_id, "pharaonic-all")

def infer_lang(fname, title):
    if re.search(r"[\u0600-\u06FF]", title):
        return "ar"
    low = (fname + " " + title).lower()
    if "faraones" in low or "piramides" in low:
        return "es"
    return "en"

def clean_title_and_author(row):
    raw_id_title = (row.get("identified_title") or "").strip()
    reason = row.get("legal_reason") or ""
    fname = row.get("filename") or ""

    # If visual verification already gave "Title — Author (Year)"
    if " — " in raw_id_title:
        parts = raw_id_title.split(" — ", 1)
        title = parts[0].strip()
        rest = parts[1].strip()
        year_m = re.search(r"\((\d{4})\)", rest)
        year = year_m.group(1) if year_m else ""
        author = re.sub(r"\s*\(\d{4}\)\s*", "", rest).strip()
        return title, author, year

    # Otherwise clean filename nicely
    t = fname
    t = re.sub(r"\.(pdf|PDF)$", "", t)
    t = t.replace("_", " ").replace("+", " ")
    t = re.sub(r"^history\d+\s*", "", t)
    t = re.sub(r"^\d+-\s*", "", t)
    t = re.sub(r"\s*\(\d+\)\s*$", "", t)
    t = re.sub(r"\s+[23]\s*$", "", t)
    t = re.sub(r"\s+\d{3,4}\s*$", "", t)
    t = re.sub(r"\s+", " ", t).strip()

    # Try to extract author from legal_reason before first '('
    author = "مؤلف متخصص (فهرس مكتبة خزانة مصر)"
    year = ""
    ym = re.search(r"\b(18\d{2}|19\d{2}|20[0-2]\d)\b", reason + " " + fname)
    if ym:
        year = ym.group(1)

    m_auth = re.match(r"^([^(\n—]+)", reason)
    if m_auth:
        cand = m_auth.group(1).strip()
        bad_starts = ["كتاب ", "طبعة ", "ترجمة ", "دراسة ", "رسالة", "مذكرة ", "موسوعة ", "معجم ", "أصل ", "نص ", "إصدار ", "مقتنيات", "حقوق", "جميع"]
        if len(cand) >= 4 and len(cand) <= 65 and not any(cand.startswith(b) for b in bad_starts):
            author = cand

    return t, author, year

def infer_type(row, title):
    low = (row["filename"] + " " + title + " " + row.get("legal_reason", "")).lower()
    if any(k in low for k in ["رسالة", "ماجستير", "دكتوراه", "مذكرة ماجستير", "thesis"]):
        return "thesis"
    if any(k in low for k in ["قاموس", "معجم", "dictionary", "etymological"]):
        return "dictionary"
    if any(k in low for k in ["موسوعة", "موسوعه", "أطلس", "اطلس"]):
        return "encyclopedia"
    if any(k in low for k in ["دليل", "متحف", "guide", "museum"]):
        return "reference"
    return "book"

def infer_sites(title, dept_id):
    sites = []
    checks = [
        ("الأقصر", ["الأقصر", "الاقصر", "طيبة"]),
        ("الجيزة", ["الجيزة", "خوفو", "أهرام", "الأهرام"]),
        ("سقارة", ["سقارة", "منف", "ميت رهينة"]),
        ("الإسكندرية", ["الإسكندرية", "الاسكندرية"]),
        ("القاهرة التاريخية", ["القاهرة", "مساجد", "الفسطاط", "المسجد", "الكنائس", "المتحف المصري", "Egyptian Museum"]),
        ("المنيا / بني حسن", ["بني حسن", "المنيا", "العمارنة"]),
        ("أبو سمبل", ["أبو سمبل"]),
        ("إدفو", ["إدفو", "ادفو"]),
        ("وادي الملوك", ["وادي الملوك", "وادى الملوك", "سن نجم"]),
        ("أبيدوس", ["أبيدوس", "ابيدوس"]),
        ("بلاد الرافدين", ["العراق", "بابل", "حمورابي", "الساميين"]),
        ("بلاد الشام", ["الشام", "النبوي"]),
    ]
    for label, kws in checks:
        if any(k in title for k in kws):
            sites.append(label)
    if not sites:
        fallback = {
            "lang": ["مصر القديمة"],
            "arch": ["المواقع الأثرية المصرية"],
            "history": ["مصر القديمة"],
            "religion": ["معابد ومقابر مصر القديمة"],
            "greco-roman": ["الإسكندرية وحوض المتوسط"],
            "islamic": ["القاهرة التاريخية"],
            "coptic": ["مصر القديمة والأديرة المصرية"],
            "near-east": ["مصر والشرق الأدنى"],
        }
        sites = fallback.get(dept_id, ["مصر"])
    return sites[:3]

def pick_best_cover_page(doc):
    """Skip completely blank or almost-blank white/dark binding pages among first 5 pages."""
    for idx in range(min(5, len(doc))):
        p = doc[idx]
        pix = p.get_pixmap(matrix=pymupdf.Matrix(0.25, 0.25), alpha=False)
        samples = pix.samples
        # Compute simple variance / contrast across pixels to avoid solid white or solid brown binding
        if len(samples) < 300:
            continue
        step = max(len(samples) // 600, 3)
        vals = [samples[i] for i in range(0, len(samples), step)]
        mn, mx = min(vals), max(vals)
        mean = sum(vals) / len(vals)
        var = sum((v - mean) ** 2 for v in vals) / len(vals)
        # If page has meaningful visual contrast (text/illustration), use it!
        if (mx - mn) > 90 and var > 450:
            return idx
    return 0

# 3. Select the 109 best non-safe verified real books to reach EXACTLY 150 total!
# Priority:
#   1) All 14 OPEN_ACCESS_OR_THESIS (excluding the 2 already in safe_41)
#   2) All 12 PUBLIC_DOMAIN_CHECK_TRANSLATOR (cataloged safely until translator verified)
#   3) Top 83 RESTRICTED_COPYRIGHT balanced across departments (preferring Archaeology/Egyptology/History of Egypt over general non-Egyptian Islamic bios if trimming)
candidates = [
    r for r in audit_rows
    if r["verdict"] == "REAL_BOOK"
    and r["filename"] not in safe_filenames
    and r["legal_status"] in ("OPEN_ACCESS_OR_THESIS", "PUBLIC_DOMAIN_CHECK_TRANSLATOR", "RESTRICTED_COPYRIGHT")
]

# De-prioritize non-Egypt general books slightly so Egyptology & Archaeology stay 100% dense in the 109
DEPRIORITIZE = [
    "أبو بكر الصديق.pdf", "الخليفة الأول أبو بكر الصديق.pdf",
    "سيرة أمير المؤمنين عمر بن الخطاب.pdf", "المأمون الخليفة العالم 3.pdf",
    "الأندلس من الفتح إلى السقوط.pdf", "حركة الحشاشين",
    "المسجد_النبوي", "تاريخ العرب القديم", "بلاد الشام", "تاريخ العراق القديم",
    "حضارة العراق", "حمورابي", "معالم حضارة الساميين", "سنيكا هرقل",
    "السياحة والسياسة", "Faraones y piramides",
]

def sort_priority(r):
    tier = 2
    if r["legal_status"] == "OPEN_ACCESS_OR_THESIS":
        tier = 0
    elif r["legal_status"] == "PUBLIC_DOMAIN_CHECK_TRANSLATOR":
        tier = 1
    deprio = 1 if any(d in r["filename"] for d in DEPRIORITIZE) else 0
    # Boost coptic & arch & religion & greco-roman for department balance
    fc = r["folder"][:2]
    dept_boost = 0 if fc in ("07", "02", "04", "05", "06") else 1
    return (deprio, tier, dept_boost, -r["pages"])

candidates.sort(key=sort_priority)
selected_109 = candidates[:109]

catalog_109 = []
errors = []

for idx, row in enumerate(selected_109, 1):
    fc = row["folder"][:2]
    dept_id = FOLDER_TO_DEPT.get(fc, "history")
    book_id = f"cat-{idx:03d}"
    title, author, year = clean_title_and_author(row)
    era_id = infer_era(title + " " + row["filename"], dept_id)
    lang = infer_lang(row["filename"], title)
    btype = infer_type(row, title)
    sites = infer_sites(title, dept_id)

    if row["legal_status"] == "OPEN_ACCESS_OR_THESIS":
        rights = "thesis_catalog"
        desc = f"رسالة علمية أو دراسة أكاديمية موثّقة ({row['pages']} صفحة) ضمن قسم {row['folder'][5:]}. مُدرجة في فهرس خزانة مصر مع بيانات التوثيق الأكاديمي الجاهز، ويمكن إتاحة نصها الكامل فور موافقة الباحث."
    elif row["legal_status"] == "PUBLIC_DOMAIN_CHECK_TRANSLATOR":
        rights = "catalog_only"
        desc = f"مرجع كلاسيكي مترجم ({row['pages']} صفحة) في {row['folder'][5:]}. مُدرج حالياً كبطاقة فهرسة وتوثيق أكاديمي لحين استكمال التحقق القانوني من حقوق الترجمة العربية."
    else:
        rights = "catalog_only"
        desc = f"مرجع متخصص موثّق ({row['pages']} صفحة) ضمن {row['folder'][5:]}. يعرض الموقع بطاقته الببليوجرافية الكاملة والتوثيق الأكاديمي الجاهز مع رابط للبحث عن النسخة الرسمية احتراماً لحقوق المؤلف والناشر."

    # Extract real cover thumbnail cleanly
    full_path = os.path.join(LIBRARY_ROOT, row["rel_path"])
    cover_url = None
    if os.path.exists(full_path):
        try:
            doc = pymupdf.open(full_path)
            if len(doc) > 0:
                best_p = pick_best_cover_page(doc)
                page = doc[best_p]
                rect = page.rect
                scale = 420.0 / max(rect.width, 1)
                scale = min(max(scale, 0.3), 2.0)
                pix = page.get_pixmap(matrix=pymupdf.Matrix(scale, scale), alpha=False)
                cover_fname = f"{book_id}.jpg"
                pix.save(os.path.join(COVERS_DIR, cover_fname), jpg_quality=80)
                cover_url = f"/covers/{cover_fname}"
            doc.close()
        except Exception as e:
            errors.append(f"COVER_ERR {book_id}: {e}")
    else:
        errors.append(f"MISSING {book_id}: {full_path}")

    tags = [t for t in [sites[0] if sites else "", author.split(" ")[0] if len(author) < 30 else "", "فهرس خزانة مصر"] if t]
    if btype == "thesis":
        tags.insert(0, "رسالة علمية")

    catalog_109.append({
        "id": book_id,
        "title": title,
        "author": author,
        "departmentId": dept_id,
        "eraId": era_id,
        "language": lang,
        "type": btype,
        "rights": rights,
        "year": year or "معاصر",
        "publisher": "بطاقة فهرسة — راجع بيانات الطبعة الرسمية",
        "sites": sites,
        "tags": list(dict.fromkeys(tags))[:4],
        "description": desc,
        "featured": False,
        "pages": row["pages"],
        "sizeMB": row["size_mb"],
        "coverUrl": cover_url,
        "fileName": row["filename"],
    })

combined_150 = safe_41 + catalog_109

with open(os.path.join(DATA_DIR, "books.json"), "w", encoding="utf-8") as f:
    json.dump(combined_150, f, ensure_ascii=False, indent=2)

# Keep server/book-paths.json STRICTLY for the 41 safe books!
print(f"Combined Hybrid Catalog: {len(combined_150)} total references!")
print(f"  - Downloadable & Readable (100% Safe): {len(safe_41)}")
print(f"  - Catalog & Citation Cards (No PDF):   {len(catalog_109)}")
from collections import Counter
depts = Counter(b["departmentId"] for b in combined_150)
print("\n=== DEPARTMENT BALANCE (150 TOTAL) ===")
for k, v in sorted(depts.items()):
    s_cnt = sum(1 for b in safe_41 if b["departmentId"] == k)
    print(f"  {k:12s}: {v:3d} total ({s_cnt:2d} downloadable + {v - s_cnt:2d} catalog cards)")

if errors:
    print(f"\nErrors ({len(errors)}):")
    for e in errors[:10]:
        print(" -", e)
