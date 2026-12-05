import csv
import hashlib
import json
import os
import re
import sys
import pymupdf

sys.stdout.reconfigure(encoding="utf-8")

LIBRARY_ROOT = r"E:\ملفاتي\كتب"
OUT_DIR = r"E:\Antigravity_Projects\egyptology-library\audit"
os.makedirs(OUT_DIR, exist_ok=True)

CORE_FOLDERS = [
    "01 - اللغة المصرية القديمة والخطوط القديمة",
    "02 - آثار وعمارة وفنون مصر القديمة",
    "03 - تاريخ وحضارة مصر القديمة",
    "04 - الديانة والأساطير المصرية القديمة",
    "05 - الآثار والتاريخ اليوناني والروماني والبطلمي وبحر إيجة",
    "06 - الآثار والفنون والتاريخ الإسلامي",
    "07 - الآثار والتاريخ القبطي والبيزنطي",
    "08 - تاريخ الشرق الأدنى القديم وأوروبا ومصر الحديثة",
    "09 - دراسة جامعية وامتحانات وإرشاد سياحي",
]

# Keywords that strongly indicate handwritten notes, student summaries, exams, slides, or journal articles
NOTE_KEYWORDS = [
    "camscanner", "ملازم", "ملزمة", "ملزمه", "تلخيص", "ملخص", "شرح درس", "الدرس ",
    "محاضرة", "محاضره", "محاضرات", "امتحان", "امتحانات", "اسئلة", "اسئله", "أسئلة",
    "الفرقة", "الفرقه", "الترم", "سكشن", "مراجعة", "مراجعه", "شيت", "كويز",
    "منهج", "جدول", "واجب", "تطبيقات", "تمارين", "نموذج اجابة", "اجابات",
    "د صبحي", "د-يسر", "دكتور يسر", "د - هناء", "د.زينب", "قبطي موده",
    "guidance diploma", "lesson ", "lecture", "quiz", "exam", "summary", "sheet",
    "notes", "ppt", "slides",
]

ARTICLE_KEYWORDS = [
    "article_", "jartf_", "jguaa_", "asae", "journal", "issue ", "vol.", "pages ",
    "بحث عن", "تقرير", "مقال", "ورقة بحثية",
]

THESIS_KEYWORDS = [
    "رسالة", "رساله", "ماجستير", "دكتوراه", "اطروحة", "أطروحة", "thesis", "dissertation",
]

def normalize_ar(s):
    if not s:
        return ""
    s = s.lower()
    s = re.sub(r"[\u064b-\u065f\u0670\u0640]", "", s)
    s = re.sub(r"[أإآٱ]", "ا", s)
    s = s.replace("ة", "ه").replace("ى", "ي")
    return s

def quick_hash(filepath):
    h = hashlib.md5()
    size = os.path.getsize(filepath)
    h.update(str(size).encode())
    with open(filepath, "rb") as f:
        h.update(f.read(65536))
    return h.hexdigest()

def extract_snippet(doc, max_pages=3):
    texts = []
    for i in range(min(max_pages, len(doc))):
        try:
            t = doc[i].get_text("text").strip()
            if t:
                texts.append(t[:500])
        except Exception:
            pass
    joined = " | ".join(texts)
    joined = re.sub(r"\s+", " ", joined).strip()
    return joined[:700]

records = []
seen_hashes = {}

for folder in CORE_FOLDERS:
    folder_path = os.path.join(LIBRARY_ROOT, folder)
    if not os.path.exists(folder_path):
        continue
    for root, _dirs, files in os.walk(folder_path):
        for fname in files:
            if not fname.lower().endswith(".pdf"):
                continue
            full_path = os.path.join(root, fname)
            rel_path = os.path.relpath(full_path, LIBRARY_ROOT)
            sub_folder = os.path.relpath(root, folder_path)
            if sub_folder == ".":
                sub_folder = ""

            size_bytes = os.path.getsize(full_path)
            size_mb = round(size_bytes / (1024 * 1024), 2)
            fhash = quick_hash(full_path)
            is_dup = fhash in seen_hashes
            dup_of = seen_hashes.get(fhash, "")
            if not is_dup:
                seen_hashes[fhash] = rel_path

            pages = 0
            creator = ""
            producer = ""
            pdf_title = ""
            pdf_author = ""
            landscape_ratio = 0.0
            avg_chars = 0.0
            snippet = ""
            err = ""

            try:
                doc = pymupdf.open(full_path)
                pages = len(doc)
                meta = doc.metadata or {}
                creator = (meta.get("creator") or "").strip()
                producer = (meta.get("producer") or "").strip()
                pdf_title = (meta.get("title") or "").strip()
                pdf_author = (meta.get("author") or "").strip()

                sample_indices = list(range(min(5, pages)))
                if pages > 10:
                    sample_indices.append(pages // 2)
                land_cnt = 0
                char_sum = 0
                for idx in sample_indices:
                    p = doc[idx]
                    r = p.rect
                    if r.width > r.height * 1.08:
                        land_cnt += 1
                    char_sum += len(p.get_text("text").strip())
                if sample_indices:
                    landscape_ratio = round(land_cnt / len(sample_indices), 2)
                    avg_chars = round(char_sum / len(sample_indices), 1)

                snippet = extract_snippet(doc, 3)
                doc.close()
            except Exception as e:
                err = str(e)

            # Classify content type heuristically
            name_norm = normalize_ar(fname + " " + sub_folder)
            meta_norm = (creator + " " + producer).lower()

            reasons = []
            category = "unknown"

            is_camscanner = ("camscanner" in name_norm) or ("camscanner" in meta_norm) or ("adobe scan" in meta_norm) or ("tiny scanner" in meta_norm) or ("tapscanner" in meta_norm)
            is_slides = ("powerpoint" in meta_norm) or ("impress" in meta_norm) or ("keynote" in meta_norm) or (landscape_ratio >= 0.7 and pages < 120)
            has_note_kw = any(normalize_ar(k) in name_norm for k in NOTE_KEYWORDS)
            has_article_kw = any(normalize_ar(k) in name_norm for k in ARTICLE_KEYWORDS)
            has_thesis_kw = any(normalize_ar(k) in name_norm for k in THESIS_KEYWORDS) or ("ماجستير" in snippet) or ("دكتوراه" in snippet) or ("رسالة مقدمة" in snippet)
            in_uni_folder = folder.startswith("09 -") or ("امتحانات" in name_norm) or ("اسئله" in name_norm)

            if err:
                category = "corrupted"
                reasons.append(f"PDF error: {err}")
            elif is_dup:
                category = "duplicate"
                reasons.append(f"Duplicate of {dup_of}")
            elif in_uni_folder:
                category = "university_notes_or_exams"
                reasons.append("In university/exams folder")
            elif is_slides and pages < 150:
                category = "slides_or_lecture"
                reasons.append(f"Slides/Landscape ({landscape_ratio}, {creator})")
            elif has_note_kw:
                category = "handwritten_or_notes"
                reasons.append("Note/lecture/CamScanner keyword in name")
            elif is_camscanner and pages < 120:
                category = "handwritten_or_notes"
                reasons.append(f"Phone scan ({creator or producer}) with {pages} pages")
            elif has_article_kw and pages < 60:
                category = "journal_article_or_report"
                reasons.append("Journal article/report pattern")
            elif pages < 45:
                category = "short_report_or_excerpt"
                reasons.append(f"Short PDF ({pages} pages < 45)")
            elif has_thesis_kw and pages >= 45:
                category = "academic_thesis"
                reasons.append(f"Academic thesis ({pages} pages)")
            elif is_camscanner and pages >= 120:
                category = "book_phone_scanned"
                reasons.append(f"Large phone-scanned book/notes ({pages} pages)")
            elif pages >= 70:
                category = "full_book"
                reasons.append(f"Full book ({pages} pages)")
            else:
                # 45 to 69 pages
                if has_article_kw:
                    category = "journal_article_or_report"
                    reasons.append(f"Long article ({pages} pages)")
                else:
                    category = "booklet_or_short_book"
                    reasons.append(f"Short book/booklet ({pages} pages)")

            records.append({
                "folder": folder,
                "sub_folder": sub_folder,
                "filename": fname,
                "rel_path": rel_path,
                "size_mb": size_mb,
                "pages": pages,
                "category": category,
                "reasons": "; ".join(reasons),
                "creator": creator,
                "producer": producer,
                "pdf_title": pdf_title,
                "pdf_author": pdf_author,
                "landscape_ratio": landscape_ratio,
                "avg_chars_per_page": avg_chars,
                "is_camscanner": is_camscanner,
                "snippet": snippet[:300],
            })

# Save raw JSON
raw_json = os.path.join(OUT_DIR, "raw_scan.json")
with open(raw_json, "w", encoding="utf-8") as f:
    json.dump(records, f, ensure_ascii=False, indent=2)

# Print summary statistics
from collections import Counter
cats = Counter(r["category"] for r in records)
print(f"Total PDFs scanned (Folders 01-09): {len(records)}")
print("\n=== CATEGORY BREAKDOWN ===")
for cat, cnt in cats.most_common():
    mb = round(sum(r["size_mb"] for r in records if r["category"] == cat), 1)
    print(f"  {cat:28s}: {cnt:4d} files ({mb} MB)")

# Also separate 01-08 only
core08 = [r for r in records if not r["folder"].startswith("09 -")]
cats08 = Counter(r["category"] for r in core08)
print(f"\n=== FOLDERS 01-08 ONLY ({len(core08)} PDFs) ===")
for cat, cnt in cats08.most_common():
    mb = round(sum(r["size_mb"] for r in core08 if r["category"] == cat), 1)
    print(f"  {cat:28s}: {cnt:4d} files ({mb} MB)")
