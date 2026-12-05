-- Migration 0005: Fix cat-098 (Faulkner) & cat-056 titles, unify translator formatting
BEGIN;

UPDATE public.books SET title = 'A Concise Dictionary of Middle Egyptian', title_ar = 'معجم اللغة المصرية الوسطى المختصر', author = 'Raymond O. Faulkner (Modernized by Boris Jegorović)', year = '2017' WHERE id = 'cat-098';
UPDATE public.books SET title = 'المعابد المصرية في العصرين البطلمي والروماني (الجزءان الأول والثاني)', author = 'د. عبد الرحمن علي عبد الرحمن', year = '2012' WHERE id = 'cat-056';
UPDATE public.books SET author = 'والس بدج (ترجمة: د. فيليب عطية)' WHERE id = 'cat-017';
UPDATE public.books SET author = 'جيمس بيكي (ترجمة: نور الدين الزراري)' WHERE id = 'cat-024';
UPDATE public.books SET author = 'جيمس بيكي (ترجمة: لبيب حبشي وشفيق فريد)' WHERE id = 'cat-025';
UPDATE public.books SET author = 'والس بدج (ترجمة: محمد حسين يونس)' WHERE id = 'cat-029';
UPDATE public.books SET author = 'يان أسمان (ترجمة: محمود قاسم)' WHERE id = 'cat-030';
UPDATE public.books SET author = 'نورمان بينز (ترجمة: د. حسين مؤنس)' WHERE id = 'cat-043';
UPDATE public.books SET author = 'ترجمة: محسن لطفي السيد (مراجعة: د. محمد صالح)' WHERE id = 'cat-045';
UPDATE public.books SET author = 'إيريك هورنونج (ترجمة: محمود ماهر طه)' WHERE id = 'cat-046';
UPDATE public.books SET author = 'ر. ت. راندل كلارك (ترجمة: أحمد صليحة)' WHERE id = 'cat-052';
UPDATE public.books SET author = 'جيمس بيكي (ترجمة: نور الدين الزراري)' WHERE id = 'cat-057';
UPDATE public.books SET author = 'ألان زيفي (ترجمة: عماد عدلي)' WHERE id = 'cat-058';
UPDATE public.books SET author = 'روبرت آرمور (ترجمة: مروة الفقي)' WHERE id = 'cat-065';
UPDATE public.books SET author = 'ماسيمو كامبانيني (ترجمة: عماد البغدادي)' WHERE id = 'cat-108';
UPDATE public.books SET author = 'جورج إشتيندورف (ترجمة: د. سليم حسن)' WHERE id = 'rel-steindorff-1923';

COMMIT;
