-- Migration 0004: Catalog bibliographic metadata cleanup
-- Replaces generic placeholder authors and filename-derived titles with
-- verified metadata read directly from original covers and title pages.

BEGIN;

UPDATE public.books SET title = 'زي أمراء المئين في عصر سلاطين المماليك في مصر والشام (648–923 هـ / 1250–1517 م)', author = 'إبراهيم ماضي عبد الرحمن', publisher = 'جامعة طنطا — كلية الآداب', type = 'thesis' WHERE id = 'cat-001';
UPDATE public.books SET title = 'الثالوث في مصر القديمة حتى نهاية الدولة الحديثة', author = 'هبة عبد المنصف ناصف' WHERE id = 'cat-002';
UPDATE public.books SET title = 'مناظر الأعياد في مقابر أفراد الدولة الحديثة', author = 'منصور النوبي منصور' WHERE id = 'cat-003';
UPDATE public.books SET title = 'مناظر الساعة الثانية عشرة في كتب العالم الآخر على جدران مقابر وادي الملوك (دراسة تحليلية مقارنة)', author = 'تامر محمد فوزي حسين شعفة', year = '2013', publisher = 'جامعة المنوفية — كلية الآداب', type = 'thesis' WHERE id = 'cat-004';
UPDATE public.books SET title = 'النقش والنحت الآتوني بين التأثير والتأثر', author = 'محمد جمال حسن أحمد المقدم', publisher = 'جامعة الإسكندرية — كلية الآداب', type = 'thesis' WHERE id = 'cat-005';
UPDATE public.books SET title = 'منف القديمة وجوانب شتى عنها في كتابات أحمد باشا كمال', author = 'د. باسم سمير الشرقاوي' WHERE id = 'cat-007';
UPDATE public.books SET title = 'The Cults of King Ahmose at Abydos', title_ar = 'عبادات الملك أحمس في أبيدوس', author = 'Stephen P. Harvey', year = '1998', publisher = 'University of Pennsylvania', language = 'en', type = 'thesis' WHERE id = 'cat-009';
UPDATE public.books SET title = 'حرس الحدود في مصر القديمة حتى نهاية الدولة الحديثة', author = 'مروة محمد كرم محمد أحمد', year = '2011', publisher = 'جامعة القاهرة — كلية الآثار', type = 'thesis' WHERE id = 'cat-012';
UPDATE public.books SET title = 'تأثير حملة نابليون بونابرت على مصر علمياً وثقافياً (1798–1801)', author = 'لمياء بن قسمية', year = '2019', publisher = 'جامعة محمد بوضياف المسيلة', type = 'thesis' WHERE id = 'cat-014';
UPDATE public.books SET title = 'كتاب الموتى الفرعوني (برت إم هرو — عن بردية آني بالمتحف البريطاني)', author = 'والس بدج (ترجمة د. فيليب عطية)' WHERE id = 'cat-017';
UPDATE public.books SET title = 'فتح مصر', author = 'د. جمال عبد الهادي', publisher = 'دار التوزيع والنشر الإسلامية' WHERE id = 'cat-021';
UPDATE public.books SET title = 'الآثار المصرية في وادي النيل — الجزء الخامس (من فيلة إلى الخرطوم)', author = 'جيمس بيكي (ترجمة نور الدين الزراري)', year = '1994' WHERE id = 'cat-024';
UPDATE public.books SET title = 'الآثار المصرية في وادي النيل — الجزء الثاني', author = 'جيمس بيكي (ترجمة لبيب حبشي وشفيق فريد)', year = '1999' WHERE id = 'cat-025';
UPDATE public.books SET title = 'المعالم الأثرية والسياحية في مصر', author = 'أنغام عبد المنعم ناجي وهدى عبد المنعم ناجي', publisher = 'دار نهضة الشرق' WHERE id = 'cat-032';
UPDATE public.books SET title = 'الخروج للنهار: كتاب الموتى والتراث الجنائزي لمصر القديمة', author = 'شريف الصيفي' WHERE id = 'cat-034';
UPDATE public.books SET title = 'العمارة في مصر القديمة', author = 'محمد شكري' WHERE id = 'cat-036';
UPDATE public.books SET title = 'متون الأهرام المصرية القديمة', author = 'ترجمة: حسن صابر', publisher = 'المجلس الأعلى للثقافة (المشروع القومي للترجمة)' WHERE id = 'cat-037';
UPDATE public.books SET title = 'مساجد مصر وأولياؤها الصالحون — الجزء الثالث' WHERE id = 'cat-038';
UPDATE public.books SET title = 'الديانة المصرية القديمة — الجزء الأول: المعبودات', author = 'أ.د. عبد الحليم نور الدين' WHERE id = 'cat-042';
UPDATE public.books SET title = 'رواية أخميم: بوابة المريخ', author = 'د. محمود خيري' WHERE id = 'cat-069';
UPDATE public.books SET title = 'موسوعة الحضارة المصرية القديمة', author = 'د. سمير أديب', publisher = 'العربي للنشر والتوزيع' WHERE id = 'cat-087';
UPDATE public.books SET title = 'اللغة المصرية القديمة' WHERE id = 'cat-093';
UPDATE public.books SET title = 'تاريخ مصر القديم — الجزء الثاني', publisher = 'دار نهضة الشرق' WHERE id = 'cat-097';
UPDATE public.books SET title = 'العصور الحجرية وما قبل الأسرات في مصر والشرق الأدنى القديم' WHERE id = 'cat-102';
UPDATE public.books SET title = 'أخناتون' WHERE id = 'cat-106';
UPDATE public.books SET title = 'دراسات علمية في ترميم وصيانة الآثار غير العضوية', author = 'أ.د. محمد عبد الهادي محمد', publisher = 'مكتبة زهراء الشرق' WHERE id = 'cat-109';

COMMIT;
