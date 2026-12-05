/**
 * Normalize Arabic text so variations in hamza, taa marbuta, alif maqsura,
 * tatweel, and diacritics match seamlessly.
 */
export function normalizeArabic(text = '') {
  return String(text)
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '') // strip harakat & tatweel
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/\s+/g, ' ')
    .trim();
}

export function matchesBookQuery(book, rawQuery) {
  const q = normalizeArabic(rawQuery);
  if (!q) return true;

  const haystack = normalizeArabic([
    book.title,
    book.titleAr || '',
    book.author,
    book.publisher || '',
    book.year || '',
    book.description || '',
    ...(book.sites || []),
    ...(book.tags || []),
  ].join(' '));

  // Every space-separated token must match
  return q.split(' ').every((token) => haystack.includes(token));
}

export function generateCitations(book) {
  const author = book.author || 'غير محدد';
  const year = book.year || 'د.ت';
  const title = book.title;
  const publisher = book.publisher || 'غير محدد';

  return {
    arabic: `${author} (${year}). ${title}. ${publisher}.`,
    apa: `${author} (${year}). ${title}. ${publisher}.`,
    chicago: `${author}. ${title}. ${publisher}, ${year}.`,
  };
}
