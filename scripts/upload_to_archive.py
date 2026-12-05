import glob
import os
import sys

sys.stdout.reconfigure(encoding="utf-8")

PDF_DIR = r"E:\Antigravity_Projects\egyptology-library\public_pdfs"
DEFAULT_IDENTIFIER = "khizanat-misr-egyptology-v1"

def main():
    try:
        import internetarchive as ia
    except ImportError:
        print("ERROR: internetarchive library not installed. Run: pip install internetarchive")
        sys.exit(1)

    identifier = os.environ.get("IA_IDENTIFIER", DEFAULT_IDENTIFIER).strip()
    access_key = os.environ.get("IA_ACCESS_KEY", "").strip()
    secret_key = os.environ.get("IA_SECRET_KEY", "").strip()

    pdfs = sorted(glob.glob(os.path.join(PDF_DIR, "*.pdf")))
    if not pdfs:
        print(f"No PDFs found in {PDF_DIR}")
        sys.exit(1)

    print(f"Found {len(pdfs)} compressed PDFs to upload to Archive.org item: {identifier}")

    metadata = {
        "mediatype": "texts",
        "title": "خزانة مصر — المكتبة الرقمية للتاريخ والآثار المصرية (النواة الافتتاحية — ملكية عامة)",
        "description": (
            "مجموعة منتقاة من 41 كتاباً ومرجعاً كلاسيكياً في التاريخ والآثار المصرية واللغة المصرية القديمة "
            "من نطاق الملكية العامة والوصول المفتوح الرسمي، مخصصة لمنصة خزانة مصر."
        ),
        "creator": "خزانة مصر (Khizanat Misr)",
        "language": ["Arabic", "English", "French", "German"],
        "subject": [
            "Egyptology",
            "Ancient Egypt",
            "Egyptian Archaeology",
            "Egyptian History",
            "التاريخ المصري",
            "الآثار المصرية",
            "خزانة مصر",
        ],
        "licenseurl": "https://creativecommons.org/publicdomain/mark/1.0/",
    }

    kwargs = {
        "metadata": metadata,
        "verbose": True,
        "retries": 5,
        "retries_sleep": 10,
        "verify": True,
        "checksum": True,
    }
    if access_key and secret_key:
        kwargs["access_key"] = access_key
        kwargs["secret_key"] = secret_key

    responses = ia.upload(identifier, files=pdfs, **kwargs)
    ok_count = sum(1 for r in responses if getattr(r, "status_code", 0) in (200, 201))
    print(f"\nUpload finished: {ok_count}/{len(responses)} requests succeeded.")
    print(f"Item page : https://archive.org/details/{identifier}")
    print(f"PDF Base  : https://archive.org/download/{identifier}")

if __name__ == "__main__":
    main()
