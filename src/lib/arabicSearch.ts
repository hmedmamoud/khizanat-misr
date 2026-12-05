import type { Book } from '@/types/catalog';

export interface BookCitations {
  arabic: string;
  apa: string;
  chicago: string;
}

/**
 * Normalize Arabic and accented Latin text so variations in hamza, taa marbuta,
 * alif maqsura, tatweel, harakat, and Latin diacritics match seamlessly.
 * Mirrors PostgreSQL `public.normalize_search_text()` in Migration 0001.
 */
export function normalizeSearchText(text = ''): string {
  return String(text)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // strip Latin diacritics (Möller -> Moller)
    .normalize('NFC')
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '') // strip Arabic harakat & tatweel
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/\s+/g, ' ')
    .trim();
}

export function matchesBookQuery(
  book: Pick<
    Book,
    | 'title'
    | 'titleAr'
    | 'author'
    | 'translator'
    | 'publisher'
    | 'year'
    | 'description'
    | 'sites'
    | 'tags'
    | 'searchNormalized'
  >,
  rawQuery: string
): boolean {
  const q = normalizeSearchText(rawQuery);
  if (!q) return true;

  const haystack =
    book.searchNormalized && book.searchNormalized.length > 0
      ? book.searchNormalized
      : normalizeSearchText(
          [
            book.title,
            book.titleAr ?? '',
            book.author,
            book.translator ?? '',
            book.publisher ?? '',
            book.year ?? '',
            book.description ?? '',
            ...(book.sites ?? []),
            ...(book.tags ?? []),
          ].join(' ')
        );

  return q.split(' ').every((token) => haystack.includes(token));
}

export function generateCitations(
  book: Pick<Book, 'title' | 'author' | 'translator' | 'year' | 'publisher'>
): BookCitations {
  const author = book.author || 'غير محدد';
  const year = book.year || 'د.ت';
  const title = book.title;
  const publisher = book.publisher || 'غير محدد';
  const trAr = book.translator ? `، ترجمة ${book.translator}` : '';
  const trEn = book.translator ? ` (Trans. ${book.translator})` : '';

  return {
    arabic: `${author} (${year}). ${title}${trAr}. ${publisher}.`,
    apa: `${author} (${year}). ${title}${trEn}. ${publisher}.`,
    chicago: `${author}. ${title}${trAr}. ${publisher}, ${year}.`,
  };
}
