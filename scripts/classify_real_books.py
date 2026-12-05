import csv
import json
import os
import re
import sys
import pymupdf
from collections import Counter, defaultdict

sys.stdout.reconfigure(encoding="utf-8")

LIBRARY_ROOT = r"E:\ملفاتي\كتب"
RAW_JSON = r"E:\Antigravity_Projects\egyptology-library\audit\raw_scan.json"
OUT_DIR = r"E:\Antigravity_Projects\egyptology-library\audit"

with open(RAW_JSON, encoding="utf-8") as f:
    all_records = json.load(f)

def norm_ar(s):
    if not s:
        return ""
    s = s.lower()
    s = re.sub(r"[\u064b-\u065f\u0670\u0640]", "", s)
    s = re.sub(r"[أإآٱ]", "ا", s)
    s = s.replace("ة", "ه").replace("ى", "ي")
    return s

# Check extra books from 09 or landscape that are genuinely real books
RESCUE_FILENAMES = {
    "دراسات علمية فى ترميم وصيانة الآثار غير العضوية 3.pdf",
    "معجم المصطلحات الآثارية المصور.pdf",
    "يوميات مرشد سياحى.pdf",
    "السياحة والسياسة مدخل إلى التنمية السياحية الرشيدة ل كولن مايكل هول.pdf",
    "مقابر بني حسن الدكتور زاهي حواس 3.pdf",
    "The Myth of Horus at Edfu II. C. The Triumph of Horus over His Enemies, A Sacred Drama (all volumes) - A. M. Blackman and H. W. Fairman - The Journal of Egyptian Archaeology (1942-dec vol. 28 to 1944-dec vol. 30).pdf",
    "إخناتون.pdf",
    "ثورة هرقل 3.pdf",
}

keep_cats = {"full_book", "booklet_or_short_book", "academic_thesis"}
pool = [r for r in all_records if r["category"] in keep_cats or r["filename"] in RESCUE_FILENAMES]

# Also note Wb dictionary (grouped as 1 multi-volume reference!)
wb_files = [r for r in all_records if "wb dictionary" in r["rel_path"].lower() or r["filename"].lower().startswith("wb")]

# Deep forensic check on pool
national_id_re = re.compile(r"(?<!\d)[23]\d{13}(?!\d)")
phone_re = re.compile(r"(?<!\d)01[0125]\d{8}(?!\d)")

# Known Public Domain / Classical Authors (died >= 50 years ago under Egyptian law, i.e., <= 1975, or pre-1950 classical/public domain works)
PUBLIC_DOMAIN_PATTERNS = [
    ("سليم حسن", "د. سليم حسن (توفي 1961 — مر أكثر من 64 سنة على وفاته)"),
    ("موسوعة_مصر_القديمة", "د. سليم حسن (توفي 1961 — ملكية عامة؛ مع مراعاة استخدام طبعة غير مقيدة)"),
    ("1.فى عصر ما قبل التاريخ", "د. سليم حسن — موسوعة مصر القديمة ج1 (توفي 1961)"),
    ("3.فى تاريخ الدولة الوسطى", "د. سليم حسن — موسوعة مصر القديمة ج3 (توفي 1961)"),
    ("6.عصر رعمسيس الثانى", "د. سليم حسن — موسوعة مصر القديمة ج6 (توفي 1961)"),
    ("7.عصر مرنبتاح", "د. سليم حسن — موسوعة مصر القديمة ج7 (توفي 1961)"),
    ("8.نهاية عصر الرعامسة", "د. سليم حسن — موسوعة مصر القديمة ج8 (توفي 1961)"),
    ("9.نهاية الأسرة 21", "د. سليم حسن — موسوعة مصر القديمة ج9 (توفي 1961)"),
    ("12.عصر النهضة المصرية", "د. سليم حسن — موسوعة مصر القديمة ج12 (توفي 1961)"),
    ("14.الإسكندر الأكبر", "د. سليم حسن — موسوعة مصر القديمة ج14 (توفي 1961)"),
    ("15.من أواخر عهد بطليموس", "د. سليم حسن — موسوعة مصر القديمة ج15 (توفي 1961)"),
    ("16.من عهد بطليموس الخامس", "د. سليم حسن — موسوعة مصر القديمة ج16 (توفي 1961)"),
    ("17.الأدب المصرى القديم", "د. سليم حسن — الأدب المصري القديم ج1 (توفي 1961)"),
    ("18.الأدب المصرى القديم", "د. سليم حسن — الأدب المصري القديم ج2 (توفي 1961)"),
    ("185 (1)_250203_053751", "د. سليم حسن — موسوعة مصر القديمة ج2 (توفي 1961)"),
    ("gardiner", "سير آلان جاردنر (توفي 1963 — مر أكثر من 60 سنة على وفاته)"),
    ("جردنر", "سير آلان جاردنر (توفي 1963 — تحقق من حقوق المترجم للنسخة العربية)"),
    ("möller", "جورج مولر — Hieratische Paläographie (توفي 1921 — ملكية عامة 100%)"),
    ("dritoon asae 40", "إيتيان دريوتون — حوليات مصلحة الآثار ASAE 1940 (توفي 1961 — ملكية عامة)"),
    ("أحمد بدوي & هيرمن كيس", "أحمد بدوي (توفي 1980) وهيرمان كيس (توفي 1964) — طبعة المعهد الفرنسي 1958"),
    ("جورجي صبحي", "د. جورجي صبحي (توفي 1964 — مر أكثر من 60 سنة)"),
    ("مفتاح اللغة المصرية القديمة", "أنطون زكري (توفي 1950 — ملكية عامة)"),
    ("أنطون زكرى", "تعريب أنطون زكري (توفي 1950 — ملكية عامة)"),
    ("أحمد فخري", "د. أحمد فخري (توفي 1973 — مر أكثر من 50 سنة وفق القانون المصري)"),
    ("احمد فخري", "د. أحمد فخري (توفي 1973 — مر أكثر من 50 سنة وفق القانون المصري)"),
    ("إرمان", "أدولف إرمان (توفي 1937 — الأصل ملكية عامة؛ تحقق من حقوق المترجمين)"),
    ("أرمان", "أدولف إرمان (توفي 1937 — الأصل ملكية عامة؛ تحقق من حقوق المترجمين)"),
    ("بردية آنى", "كتاب الموتى (نص مصري قديم / واليس بدج توفي 1934 — تحقق من المترجم)"),
    ("blackman and h. w. fairman", "بلاكمان وفيرمان — JEA 1942-1944 (مرجع كلاسيكي قديم)"),
    ("حكاية الأخوين", "طبعة أرشيف الإنترنت الكلاسيكية القديمة (ملكية عامة)"),
    ("جيمس بيكي", "جيمس بيكي (توفي 1931 — الأصل ملكية عامة؛ تحقق من حقوق المترجم)"),
    ("أطلس الفنون الزخرفية", "د. زكي محمد حسن (توفي 1957 — مر أكثر من 68 سنة)"),
    ("كريزويل", "ك. أ. س. كريزويل (توفي 1974 — مر أكثر من 50 سنة وفق القانون المصري)"),
    ("السيرة النبوية لابن هشام", "ابن هشام (تراث إسلامي قديم — ملكية عامة)"),
    ("معاهدة تحالف بين مصر وبريطانيا", "وثيقة رسمية حكومية 1936 (ملكية عامة 100%)"),
    ("الكنائس_القبطية_القديمة", "ألفريد بتلر (توفي 1936 — ملكية عامة؛ تحقق من المترجم)"),
    ("تاريخ_الدولة_العلية_العثمانية", "محمد فريد بك (توفي 1919 — ملكية عامة 100%)"),
    ("شخصيات بيزنطية", "شارل ديل (توفي 1944 — نسخة أرشيف الإنترنت الكلاسيكية)"),
    ("تشرنى", "ياروسلاف تشرني (توفي 1970 — مر أكثر من 50 سنة؛ تحقق من المترجم)"),
    ("أبو الهول.pdf", "د. سليم حسن (توفي 1961 — ملكية عامة؛ مع التأكد من الطبعة)"),
    ("المواد والصناعات عند قدماء المصريين", "ألفريد لوكاس (توفي 1945 — الأصل ملكية عامة؛ تحقق من حقوق الترجمة العربية)"),
    ("تاريخ المماليك في مصر.pdf", "وليم موير (توفي 1905 — الأصل ملكية عامة؛ تحقق من الترجمة)"),
    ("فتح مصر.pdf", "طبعة كلاسيكية قديمة (ألفريد بتلر / ابن عبد الحكم — تحقق من الطبعة)"),
    ("westcar", "نصوص بردية وستكار الأكاديمية (نص قديم / تحليل لغوي)"),
    ("فاولكنر", "ريموند فولكنر (توفي 1982)"),
    ("faulkner", "ريموند فولكنر (توفي 1982 — لا يزال ضمن حماية 50/70 سنة دولياً)"),
]

# Known Open Access / Official Free Academic Sources
OPEN_ACCESS_PATTERNS = [
    ("ديموطيقي 3.pdf", "المعهد الشرقي بشيكاغو (ISAC / OI) — Janet Johnson SAOC 45 (منشور مجاناً ورسمياً Open Access!)"),
    ("gutbub bifao", "المعهد العلمي الفرنسي للآثار الشرقية (IFAO — BIFAO متاح مفتوحاً عبر IFAO)"),
    ("الأرض-والفلاح-فى-مصر", "الجمعية المصرية للدراسات التاريخية 1974 (إصدار علمي قديم — يُستحسن الاستئذان/الإسناد)"),
    ("51-منف القديمة", "دراسة أكاديمية — د. باسم سمير الشرقاوي (متاحة أكاديمياً مع حفظ حقوق المؤلف)"),
    ("مناظر_الأعياد_في_مقابر", "رسالة/دراسة أكاديمية — د. منصور النوبي منصور (تحتاج إذن المؤلف أو فهرسة)"),
    ("النقش والنحت الآتوني", "رسالة ماجستير أكاديمية (الاستخدام البحثي / تحتاج إذن الباحث للنشر الكامل)"),
    ("الرسالة+كاملة+الماجستير", "رسالة ماجستير أكاديمية (تحتاج إذن الباحث للنشر الكامل)"),
    ("رسالة حراس الحدود", "رسالة علمية أكاديمية (تحتاج إذن الباحث للنشر الكامل)"),
    ("7708-الثالوث", "رسالة علمية أكاديمية — هبة عبد المنصف ناصف (تحتاج إذن الباحثة أو فهرسة)"),
    ("زي_أمراء_المئين", "رسالة دكتوراه/ماجستير أكاديمية (تحتاج إذن الباحث أو فهرسة)"),
    ("حكم الملك احمس فى ابيدوس", "رسالة دكتوراه أكاديمية UMI (تحتاج إذن الباحث أو فهرسة)"),
    ("تأثير حملة نابليون بونابرت على مصر", "مذكرة ماجستير — جامعة المسيلة (تحتاج إذن الباحثة أو فهرسة)"),
]

# Known Contemporary / Protected Copyright Authors & Publishers (DO NOT PUBLISH FULL PDF WITHOUT LICENSE!)
COPYRIGHTED_PATTERNS = [
    ("عبد الحليم نور الدين", "أ.د. عبد الحليم نور الدين (توفي 2016 — حقوق محفوظة للورثة حتى 2066)"),
    ("عبدالعزيز صالح", "أ.د. عبد العزيز صالح (توفي 2006 — حقوق محفوظة للورثة/الأنجلو المصرية)"),
    ("عبد العزيز صالح", "أ.د. عبد العزيز صالح (توفي 2006 — حقوق محفوظة)"),
    ("سيد توفيق", "أ.د. سيد توفيق (مؤلف معاصر/حديث — حقوق محفوظة)"),
    ("تحفة أحمد حندوسة", "أ.د. تحفة حندوسة (مؤلفة معاصرة — حقوق محفوظة)"),
    ("زاهي حواس", "د. زاهي حواس (مؤلف معاصر — حقوق محفوظة)"),
    ("زاهى_حواس", "د. زاهي حواس (مؤلف معاصر — حقوق محفوظة)"),
    ("تاريخ الفن في العالم القديم.pdf", "د. ثروت عكاشة (توفي 2012 — حقوق محفوظة حتى 2062)"),
    ("الرمز والأسطورة فى مصر القديمة", "ر. ت. راندل كلارك / ترجمة أحمد صليحة (حقوق محفوظة للناشر والمترجم)"),
    ("كانت ملكة على مصر", "كريستيان جاك (مؤلف معاصر حي — حقوق محفوظة)"),
    ("موسوعه الحضارة المصريه 3", "موسوعة معاصرة (د. سمير أديب — حقوق محفوظة)"),
    ("الكلام الذي يسعد القلب", "حسن صابر — دار المروج للنشر (حقوق محفوظة)"),
    ("حمورابي ملك بابل", "أحمد خالد عبد المنعم — طبعة 2015 (حقوق محفوظة)"),
    ("موجز تاريخ مصر من العصر الفرعوني", "محمد عرموش — مؤلف معاصر (حقوق محفوظة)"),
    ("محافظة الشرقية - تاريخ مفصل", "أحمد شحاته — مؤلف معاصر (حقوق محفوظة)"),
    ("أخميم بوابة المريخ", "كتاب معاصر (حقوق محفوظة)"),
    ("المعابد المصرية (عبد الرحمن)", "د. عبد الرحمن — مؤلف معاصر (حقوق محفوظة)"),
    ("معجم المصطلحات الآثارية المصور", "معجم معاصر (حقوق محفوظة)"),
    ("يوميات مرشد سياحى", "كتاب معاصر (حقوق محفوظة)"),
    ("دراسات علمية فى ترميم وصيانة الآثار", "كتاب أكاديمي معاصر (حقوق محفوظة)"),
    ("متون الأهرام المصرية القديمة", "ترجمة حديثة (حقوق محفوظة للمترجم والناشر)"),
    ("الديانه_المصرية_القديمة_الجزء_الاول_المعبودات", "كتاب معاصر (حقوق محفوظة)"),
    ("المعالم الآثرية والسياحية فى مصر", "كتاب معاصر (حقوق محفوظة)"),
    ("أسرار التحنيط المصري", "كتاب معاصر (حقوق محفوظة)"),
    ("شخصيات مصرية 3", "كتاب معاصر (حقوق محفوظة)"),
    ("تاريخ مصر القديم.pdf", "أ.د. عبد العزيز صالح (نسخة أخرى — حقوق محفوظة)"),
    ("سعاد ماهر", "د. سعاد ماهر (توفيت 1996 — حقوق محفوظة حتى 2046)"),
    ("مساجد مصر واولياؤها", "د. سعاد ماهر (توفيت 1996 — حقوق محفوظة حتى 2046)"),
    ("عبد المعطي شعراوي", "د. عبد المعطي شعراوي (توفي 2004 — حقوق محفوظة)"),
    ("عبد المعطى شعراوى", "د. عبد المعطي شعراوي (توفي 2004 — حقوق محفوظة)"),
    ("رمضان عبده", "أ.د. رمضان عبده علي (مؤلف معاصر — حقوق محفوظة)"),
    ("بيومي مهران", "أ.د. محمد بيومي مهران (مؤلف حديث — حقوق محفوظة)"),
    ("جاب الله علي جاب الله", "أ.د. جاب الله علي جاب الله (توفي 2012 — حقوق محفوظة)"),
    ("عبد الغفار شديد", "د. عبد الغفار شديد (مؤلف معاصر — حقوق محفوظة)"),
    ("سمير اديب", "د. سمير أديب (مؤلف معاصر — حقوق محفوظة)"),
    ("تاريخ وحضارة مصر القديمة 3", "د. سمير أديب (مؤلف معاصر — حقوق محفوظة)"),
    ("شريف_الصيفي", "ترجمة حديثة — شريف الصيفي (حقوق محفوظة للناشر والمترجم)"),
    ("ناصر الأنصارى", "د. ناصر الأنصاري (توفي 2009 — حقوق محفوظة)"),
    ("طه باقر", "طه باقر (توفي 1984 — حقوق محفوظة للورثة حتى 2034)"),
    ("رءوف حبيب", "د. رؤوف حبيب (توفي 1979 — حقوق محفوظة حتى 2029)"),
    ("محمد عبدالقادر", "د. محمد عبد القادر محمد (مؤلف حديث — حقوق محفوظة)"),
    ("آثار_الأقصر", "د. محمد عبد القادر (مؤلف حديث — حقوق محفوظة)"),
    ("حميدة القماطى", "د. حميدة القماطي (مؤلفة معاصرة — حقوق محفوظة)"),
    ("عصمت نصار", "د. عصمت نصار (مؤلف معاصر — حقوق محفوظة)"),
    ("لطفي عبد الوهاب", "د. لطفي عبد الوهاب يحيى (مؤلف حديث — حقوق محفوظة)"),
    ("أحمد أمين سليم", "د. أحمد أمين سليم (مؤلف معاصر — حقوق محفوظة)"),
    ("عماد عبد العظيم", "د. عماد عبد العظيم أبو طالب (مؤلف معاصر — حقوق محفوظة)"),
    ("توفيق برو", "د. توفيق برو (توفي 1995 — حقوق محفوظة)"),
    ("هشام+همت", "هشام همت عبد المطلب — القاهرة 2021 (كتاب حديث جداً — حقوق محفوظة)"),
    ("عبد الرحمن أبو زيد", "د. عبد الرحمن أبو زيد (مؤلف معاصر — حقوق محفوظة)"),
    ("عبدالرحمن أبو زيد", "د. عبد الرحمن أبو زيد (مؤلف معاصر — حقوق محفوظة)"),
    ("سمات وأسس الخط الهيراطيقى", "د. عبد الرحمن أبو زيد (مؤلف معاصر — حقوق محفوظة)"),
    ("أبونا_أندرياس_المقاري", "طبعة دير الأنبا مقار المعاصرة (حقوق محفوظة)"),
    ("ايفان كونج", "إيفان كونيج — ترجمة حديثة (حقوق محفوظة)"),
    ("كلير لالويت", "كلير لالويت — ترجمة حديثة (حقوق محفوظة)"),
    ("دون_ناردو", "دون ناردو — ترجمة حديثة (حقوق محفوظة)"),
    ("سيريل الدريد", "سيريل ألدريد (توفي 1991 — حقوق محفوظة)"),
    ("كريستيانو داليو", "ترجمة حديثة — دار نشر معاصرة (حقوق محفوظة)"),
    ("برونو أليوا", "ترجمة حديثة — دار نشر معاصرة (حقوق محفوظة)"),
    ("ماسيميليانو فرانشى", "ترجمة حديثة — دار نشر معاصرة (حقوق محفوظة)"),
    ("allen._middle_egyptian", "James P. Allen — Cambridge University Press (2015 — حقوق محفوظة)"),
    ("lesko", "Leonard H. Lesko (1982 — حقوق محفوظة)"),
    ("illustrated guide to the egyptian museum", "AUC Press / White Star (2001 — حقوق محفوظة)"),
    ("mohamed saleh", "Mohamed Saleh & Hourig Sourouzian (1987 — حقوق محفوظة)"),
    ("egyptian museum cairo", "Mohamed Saleh (حقوق محفوظة)"),
    ("frandsen", "Paul John Frandsen (2009 — Museum Tusculanum Press — حقوق محفوظة)"),
    ("88-coptic etymological", "Jaroslav Černý — Cambridge University Press 1976 (حقوق محفوظة)"),
    ("faulkner", "Raymond Faulkner — Griffith Institute (توفي 1982 — حقوق محفوظة)"),
    ("كولن مايكل هول", "ترجمة حديثة — حقوق محفوظة"),
    ("زاهي حواس", "د. زاهي حواس (حقوق محفوظة)"),
    ("عبد المحسن بكير", "د. عبد المحسن بكير (توفي 1984 — حقوق محفوظة حتى 2034)"),
    ("قواعد اللغة المصرية فى عصرها الذهبى", "د. عبد المحسن بكير (توفي 1984 — حقوق محفوظة حتى 2034)"),
    ("أمينة عبد الفتاح", "د. أمينة عبد الفتاح السوداني (مؤلفة حديثة — حقوق محفوظة)"),
    ("سنيكا هرقل", "ترجمة حديثة (حقوق محفوظة)"),
    ("حركة الحشاشين", "فرهاد دفتري / برنارد لويس — طبعة حديثة (حقوق محفوظة)"),
    ("الأندلس من الفتح إلى السقوط", "طبعة حديثة (د. راغب السرجاني/معاصر — حقوق محفوظة)"),
    ("أصل الألفاظ العامية", "سامح مقار (مؤلف معاصر — حقوق محفوظة)"),
    ("محمد شكري", "طبعة معاصرة — حقوق محفوظة"),
]

# Explicit non-book exclusions caught in our review
EXPLICIT_NON_BOOKS = [
    ("powerpoint", "عرض شرائح PowerPoint وليس كتاباً مطبوعاً"),
    ("ويكيبيديا", "صفحة ويكيبيديا مطبوعة PDF وليس كتاباً"),
    ("wikipédia", "صفحة ويكيبيديا مطبوعة PDF وليس كتاباً"),
    ("canva", "عرض تقديمي طلابي (Canva) وليس كتاباً"),
    ("كتابي الهيرو", "مذكرة كورس خاص (محمود جاويش) وليس كتاباً منشوراً"),
    ("كتابي هيرو", "مذكرة كورس خاص (محمود جاويش) وليس كتاباً منشوراً"),
    ("قبطي بحيري", "مذكرة كورس خاص (محمود جاويش) وليس كتاباً منشوراً"),
    ("الهيرو3", "مذكرة طلابية (إعداد طالب)"),
    ("ترجمة 100 قطعة", "مذكرة تمارين جامعية"),
    ("مبادئ اللغة المصرية اولي ترميم", "مذكرة فرقة أولى ترميم"),
    ("أثار مصري سنة تالتة", "مذكرة فرقة ثالثة جامعية"),
    ("late egyptian zag-2024", "مذكرة/مقرر جامعة الزقازيق 2024"),
    ("reading و exercise", "ملف تمارين لغوية وليس كتاباً"),
    ("الديانة 2025", "مقرر/مذكرة جامعية 2025"),
    ("اثار يوناني روماني د علي", "مذكرة دكتور جامعي"),
    ("صور عماره اسلاميه", "ملف صور منهج جامعي (Word)"),
    ("صور_فسيفساء", "ملف صور منهج جامعي (Word)"),
    ("الفسيفساء الاسلاميه المبكره", "ملف منهج جامعي قصير (Word)"),
    ("شارع المعز لدين الله", "تقرير/ملف Word جامعي قصير"),
    ("العقوبات البدنية في مصر الفرعونية", "مقال مجلة علمية (دار المنظومة — 47 صفحة)"),
    ("eمتحف مصرى", "مقرر إرشاد سياحي جامعي — جامعة القاهرة 2024"),
    ("ael_1.pdf", "مقرر جامعي — جامعة جنوب الوادي 2021-2022"),
    ("المصرى سنوحى 3", "رواية تاريخية مترجمة (ميكا فالتاري) وليست مرجعاً أثرياً"),
    ("اللغة المصرية القديمة 2 د. بكر", "مذكرة جامعية قصيرة (71 صفحة)"),
    ("آثار إلمنيا 3", "تقرير/ملف جامعي قصير (46 صفحة)"),
    ("المنيا عروسه الصعيد", "كتيب/تقرير سياحي قصير (56 صفحة)"),
    ("تاريخ اوربا في العصور الوسطى.pdf", "محاضرات جامعية (م.د. بارق عباس عبيد — ليست كتاباً منشوراً)"),
    ("تاريخ الامبراطورية البيزنطية السياسى والحضاري.pdf", "محاضرات جامعية (د. ممدوح هلول — ليست كتاباً منشوراً)"),
    ("كتاب ما قبل التاريخ.pdf", "مقرر جامعي (جامعة حلوان — جغرافيا تاريخية)"),
]

# Near-duplicate group keys (exact duplicates with different scans/sizes)
DUP_GROUPS = [
    ("salim_hassan_v1", ["1.فى عصر ما قبل التاريخ", "موسوعة_مصر_القديمة_(الجزء_الأول)"]),
    ("salim_hassan_v2", ["سليم حسن موسوعة مصر القديمة 2 3", "185 (1)_250203_053751"]),
    ("salim_hassan_v6", ["6.عصر رعمسيس الثانى", "موسوعة_مصر_القديمة_(الجزء_السادس)"]),
    ("salim_hassan_v7", ["7.عصر مرنبتاح", "موسوعة_مصر_القديمة_(الجزء_السابع)"]),
    ("salim_hassan_v14", ["14.الإسكندر الأكبر", "موسوعة_مصر_القديمة_(الجزء_الرابع_عشر)"]),
    ("salim_hassan_v15", ["15.من أواخر عهد بطليموس", "موسوعة_مصر_القديمة_(الجزء_الخامس_عشر)"]),
    ("noureddine_lang", ["اللغة المصرية القديمة - عبد الحليم نور الدين", "اللغة المصرية القديمة تأليف أ.د عبد الحليم نور الدين"]),
    ("greek_lang_dup", ["اللغه اليونانيه القديمه.pdf", "كتاب اللغه اليونانية.pdf"]),
    ("bakir_grammar", ["قواعد اللغة المصرية فى عصرها الذهبى", "قواعد اللغه المصريه فى عهدها الذهبى عبد المحسن بكير"]),
    ("abuzaid_hieratic", ["سمات وأسس الخط الهيراطيقى", "هيراطيق د عبدالرحمن أبو زيد"]),
    ("moller_1", ["möller i-1.pdf", "möller i.pdf"]),
    ("gardiner_dup", ["gardiner. egyptian grammar.pdf", "null-3.pdf"]),
    ("mohamed_saleh_museum", ["the egyptian museum by mohamed saleh", "the egyptian museum cairo"]),
    ("luxor_abdelkader", ["آثار_الأقصر.pdf", "اثار الاقصر د.محمد عبدالقادر"]),
    ("arts_dyn14", ["الفنون_المصرية_حتي_نهاية_الأسرة_ال14-1", "الفنون_المصرية_حتي_نهاية_الأسرة_ال14.pdf"]),
    ("hadara_athar", ["حضارة مصر القديمة وآثارها-1", "حضارة_مصر_القديمة_وآثارها"]),
    ("abdelaziz_saleh_hist", ["تاريخ مصر القديم.pdf", "تاريخ مصر القديمة عبدالعزيز صالح"]),
    ("erman_religion", ["ديانة مصر القديمة أدولف أرمان", "ديانة مصر القديمة نشأتها وتطورها"]),
    ("book_of_dead", ["الموتى الفرعونى عن بردية آنى", "الموتى الفرعوني.pdf"]),
    ("gods_of_egypt_dup", ["آلهة مصر.pdf", "كتاب آلهة مصر.pdf", "الهة مصر القديمة واساطيرها.pdf"]),
    ("cerny_religion", ["الديانة المصرية القديمة 3.pdf", "الديانة المصرية القديمة.pdf", "الديانه المصريه القديمه تشرنى.pdf"]),
    ("shaarawy_myths", ["الاساطير الاغريقية 3 اجزاء", "أساطير إغريقية 1 أساطير البشر"]),
    ("architecture_cam", ["العمارة-1.pdf", "العمارة.pdf"]),
]

def get_dup_group(fname):
    fn = fname.lower()
    for gname, patterns in DUP_GROUPS:
        for p in patterns:
            if p.lower() in fn:
                return gname
    return None

final_rows = []
seen_dup_groups = set()
stats = Counter()

for r in pool:
    full_path = os.path.join(LIBRARY_ROOT, r["rel_path"])
    fname = r["filename"]
    fn_low = fname.lower()
    fn_norm = norm_ar(fname)
    cre_low = (r["creator"] + " " + r["producer"]).lower()
    snip = r.get("snippet", "")
    pdf_meta_text = (r.get("pdf_title", "") + " " + r.get("pdf_author", "") + " " + snip).lower()

    # Check if university portal watermarked e-book (Helwan / FPDF / National ID)
    has_nat_id = bool(national_id_re.search(snip))
    has_phone = bool(phone_re.search(pdf_meta_text))
    is_uni_portal = (
        has_nat_id
        or ("جهاز نشر" in snip)
        or ("جهاز نصر" in snip)
        or ("الكتاب الجامع" in snip)
        or ("مقرر دراس" in snip)
        or ("للفرقة" in snip)
        or ("جامعة حلوان" in pdf_meta_text)
        or ("جامعة حل" in snip)
        or ("جامعة حموان" in snip)
        or ("محاضرات فى" in snip)
        or ("مدرس املادة" in snip)
        or ("fpdf 1.86" in cre_low)
        or ("كلية الآداب" in snip and "قسم الآثار" in snip)
        or (fn_low.startswith("doc (") or fn_low == "doc-1.pdf" or fn_low.startswith("561b26") or fn_low.startswith("d_3030"))
    )

    # Check CamScanner author in metadata
    is_cam_author = ("camscanner" in r.get("pdf_author", "").lower()) or ("intsig.com" in cre_low) or ("microsoft lens" in cre_low)

    # 1. Explicit non-book check
    excluded_reason = None
    for pat, reason in EXPLICIT_NON_BOOKS:
        if pat.lower() in fn_low or pat.lower() in cre_low:
            excluded_reason = reason
            break

    if not excluded_reason and is_uni_portal:
        if has_nat_id:
            excluded_reason = "مقرر جامعي (جامعة حلوان/آداب) يحتوي على رقم قومي لطالب كعلامة مائية — خطر خصوصية وحقوق نشر!"
        else:
            excluded_reason = "مقرر كتاب جامعي إلكتروني (جهاز نشر الكتاب الجامعي) — غير مسموح بنشره"

    if not excluded_reason and has_phone:
        excluded_reason = "مذكرة/ملزمة كورس خاص تحتوي على رقم هاتف شخصي"

    if not excluded_reason and is_cam_author and r["pages"] < 110:
        excluded_reason = f"تصوير موبايل (CamScanner/Lens) لعدد محدود من الصفحات ({r['pages']} ص) — غالباً مذكرة/فصول مصورة"

    if excluded_reason:
        stats["excluded_non_book_or_uni"] += 1
        final_rows.append({
            **r,
            "verdict": "EXCLUDED",
            "legal_status": "EXCLUDED",
            "legal_reason": excluded_reason,
            "dup_group": "",
        })
        continue

    # 2. Check near-duplicate group (keep the cleanest/best version, mark extra copies as DUPLICATE)
    dg = get_dup_group(fname)
    if dg:
        if dg in seen_dup_groups:
            stats["excluded_near_duplicate"] += 1
            final_rows.append({
                **r,
                "verdict": "DUPLICATE_EDITION",
                "legal_status": "DUPLICATE",
                "legal_reason": f"نسخة مكررة لكتاب موجود بالفعل في المجموعة ({dg})",
                "dup_group": dg,
            })
            continue
        seen_dup_groups.add(dg)

    # 3. Determine Copyright / Publishing Status for UNIQUE REAL BOOKS
    legal_status = "NEEDS_REVIEW"
    legal_reason = "كتاب كامل ولكن مصور بدون بيانات مؤلف/سنة واضحة — يحتاج فحص صفحة الغلاف قبل النشر"

    # Check Copyrighted first (safer! e.g. Faulkner or modern translations of old authors)
    matched = False
    for pat, reason in COPYRIGHTED_PATTERNS:
        if norm_ar(pat) in fn_norm or pat.lower() in fn_low or norm_ar(pat) in norm_ar(r.get("pdf_author", "")):
            legal_status = "RESTRICTED_COPYRIGHT"
            legal_reason = reason
            matched = True
            break

    if not matched:
        for pat, reason in OPEN_ACCESS_PATTERNS:
            if norm_ar(pat) in fn_norm or pat.lower() in fn_low:
                legal_status = "OPEN_ACCESS_OR_THESIS"
                legal_reason = reason
                matched = True
                break

    if not matched:
        for pat, reason in PUBLIC_DOMAIN_PATTERNS:
            if norm_ar(pat) in fn_norm or pat.lower() in fn_low or norm_ar(pat) in norm_ar(r.get("pdf_author", "")):
                legal_status = "PUBLIC_DOMAIN_PUBLISHABLE"
                legal_reason = reason
                matched = True
                break

    # Extra note if phone-scanned large book (e.g. > 110p CamScanner)
    if is_cam_author and r["pages"] >= 110:
        legal_reason += " [ملاحظة: نسخة مصورة بـ CamScanner بجودة متوسطة]"

    stats[legal_status] += 1
    final_rows.append({
        **r,
        "verdict": "REAL_BOOK",
        "legal_status": legal_status,
        "legal_reason": legal_reason,
        "dup_group": dg or "",
    })

# Add Wb Dictionary as 1 consolidated multi-volume public domain reference
wb_total_pages = sum(x["pages"] for x in wb_files)
wb_total_mb = round(sum(x["size_mb"] for x in wb_files), 1)
if wb_files:
    stats["PUBLIC_DOMAIN_PUBLISHABLE"] += 1
    final_rows.append({
        "folder": "01 - اللغة المصرية القديمة والخطوط القديمة",
        "sub_folder": "هيراطيقي\\Dictionary\\Wb dictionary",
        "filename": f"قاموس برلين للغة المصرية القديمة — Wörterbuch der ägyptischen Sprache ({len(wb_files)} ملفاً مجمّعاً)",
        "rel_path": r"01 - اللغة المصرية القديمة والخطوط القديمة\هيراطيقي\Dictionary\Wb dictionary",
        "size_mb": wb_total_mb,
        "pages": wb_total_pages,
        "category": "dictionary",
        "verdict": "REAL_BOOK",
        "legal_status": "PUBLIC_DOMAIN_PUBLISHABLE",
        "legal_reason": "أدولف إرمان وهيرمان جرابو (1926-1963) — المجلدات الكلاسيكية لقاموس برلين (ملكية عامة/متاح أكاديمياً)",
        "dup_group": "",
    })

# Write UTF-8-BOM CSV for Excel!
csv_path = os.path.join(OUT_DIR, "full_books_audit.csv")
fieldnames = [
    "verdict", "legal_status", "folder", "filename", "pages", "size_mb", "legal_reason", "rel_path"
]
with open(csv_path, "w", encoding="utf-8-sig", newline="") as f:
    w = csv.DictWriter(f, fieldnames=fieldnames)
    w.writeheader()
    for row in sorted(final_rows, key=lambda x: (x["verdict"], x["legal_status"], x["folder"], x["filename"])):
        w.writerow({k: row.get(k, "") for k in fieldnames})

# Save clean JSON for report generation
json_out = os.path.join(OUT_DIR, "classified_books.json")
with open(json_out, "w", encoding="utf-8") as f:
    json.dump(final_rows, f, ensure_ascii=False, indent=2)

real_books = [r for r in final_rows if r["verdict"] == "REAL_BOOK"]
print(f"=== FINAL AUDIT SUMMARY ===")
print(f"Total Pool Audited: {len(pool)} (+ 1 grouped Wb Dictionary)")
print(f"Excluded (non-books / uni watermarked / notes / wiki / ppt): {stats['excluded_non_book_or_uni']}")
print(f"Excluded (near-duplicate editions of same book): {stats['excluded_near_duplicate']}")
print(f"TOTAL UNIQUE REAL COMPLETE BOOKS: {len(real_books)} ({round(sum(r['size_mb'] for r in real_books)/1024, 2)} GB)")
print(f"  [GREEN]  PUBLIC_DOMAIN_PUBLISHABLE : {stats['PUBLIC_DOMAIN_PUBLISHABLE']}")
print(f"  [BLUE]   OPEN_ACCESS_OR_THESIS     : {stats['OPEN_ACCESS_OR_THESIS']}")
print(f"  [RED]    RESTRICTED_COPYRIGHT      : {stats['RESTRICTED_COPYRIGHT']}")
print(f"  [YELLOW] NEEDS_REVIEW              : {stats['NEEDS_REVIEW']}")

print("\n=== BY FOLDER (UNIQUE REAL BOOKS) ===")
by_f = Counter(r["folder"] for r in real_books)
for fld, cnt in sorted(by_f.items()):
    print(f"  {fld}: {cnt}")
