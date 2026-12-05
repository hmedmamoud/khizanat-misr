-- Migration 0006: Add dedicated translator column and separate translator from author
BEGIN;

ALTER TABLE public.books
  ADD COLUMN IF NOT EXISTS translator text;

-- Update search normalization trigger to include translator
CREATE OR REPLACE FUNCTION public.books_sync_search_normalized()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.search_normalized := public.normalize_search_text(
    concat_ws(
      ' ',
      NEW.title,
      coalesce(NEW.title_ar, ''),
      NEW.author,
      coalesce(NEW.translator, ''),
      NEW.publisher,
      NEW.description,
      array_to_string(NEW.sites, ' '),
      array_to_string(NEW.tags, ' ')
    )
  );
  RETURN NEW;
END;
$$;

UPDATE public.books SET author = 'والس بدج', translator = 'د. فيليب عطية' WHERE id = 'cat-017';
UPDATE public.books SET author = 'جيمس بيكي', translator = 'نور الدين الزراري' WHERE id = 'cat-024';
UPDATE public.books SET author = 'جيمس بيكي', translator = 'لبيب حبشي وشفيق فريد' WHERE id = 'cat-025';
UPDATE public.books SET author = 'والس بدج', translator = 'محمد حسين يونس' WHERE id = 'cat-029';
UPDATE public.books SET author = 'يان أسمان', translator = 'محمود قاسم' WHERE id = 'cat-030';
UPDATE public.books SET author = 'نصوص مصرية قديمة (عصر الدولة القديمة)', translator = 'حسن صابر', year = '2002' WHERE id = 'cat-037';
UPDATE public.books SET author = 'نورمان بينز', translator = 'د. حسين مؤنس' WHERE id = 'cat-043';
UPDATE public.books SET author = 'محسن لطفي السيد', translator = NULL WHERE id = 'cat-045';
UPDATE public.books SET author = 'إيريك هورنونج', translator = 'محمود ماهر طه' WHERE id = 'cat-046';
UPDATE public.books SET author = 'ر. ت. راندل كلارك', translator = 'أحمد صليحة' WHERE id = 'cat-052';
UPDATE public.books SET author = 'جيمس بيكي', translator = 'نور الدين الزراري' WHERE id = 'cat-057';
UPDATE public.books SET author = 'ألان زيفي', translator = 'عماد عدلي' WHERE id = 'cat-058';
UPDATE public.books SET author = 'روبرت آرمور', translator = 'مروة الفقي' WHERE id = 'cat-065';
UPDATE public.books SET author = 'ماسيمو كامبانيني', translator = 'عماد البغدادي' WHERE id = 'cat-108';
UPDATE public.books SET author = 'جورج إشتيندورف', translator = 'د. سليم حسن' WHERE id = 'rel-steindorff-1923';

COMMIT;
