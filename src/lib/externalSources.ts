import type { Book } from '@/types/catalog';

const HTTP_URL_RE = /^https?:\/\//i;

export interface LegalSourceLink {
  id: string;
  label: string;
  url: string;
  primary?: boolean;
  kind: 'official' | 'books' | 'library' | 'scholar' | 'store';
}

/**
 * Mirrors PostgreSQL constraint `books_external_url_http_check`:
 * accepts ONLY explicit `http://` or `https://` URLs.
 */
export function sanitizeExternalUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (!trimmed) return null;
  return HTTP_URL_RE.test(trimmed) ? trimmed : null;
}

/**
 * Builds legal, official discovery/purchase links for catalog-only books & theses:
 * - Layer 1 (if curator set `externalUrl`): highlighted primary button to the official source.
 * - Layer 2 (automatic for all 109 catalog/thesis records): tailored legal search links
 *   to EULC / Google Scholar / WorldCat / Google Books / Amazon / official publisher.
 */
export function getSmartLegalSources(
  book: Pick<
    Book,
    'title' | 'titleAr' | 'author' | 'publisher' | 'language' | 'type' | 'externalUrl' | 'externalSourceLabel'
  >
): LegalSourceLink[] {
  const links: LegalSourceLink[] = [];
  const safeOfficialUrl = sanitizeExternalUrl(book.externalUrl);

  if (safeOfficialUrl) {
    links.push({
      id: 'official',
      label: book.externalSourceLabel?.trim() || 'الوصول من المصدر الرسمي',
      url: safeOfficialUrl,
      primary: true,
      kind: 'official',
    });
  }

  const baseQuery = `${book.title} ${book.author}`.trim();
  const cleanPublisher =
    book.publisher && !book.publisher.includes('بطاقة فهرسة') ? book.publisher.trim() : '';

  if (book.type === 'thesis') {
    links.push(
      {
        id: 'eulc',
        label: 'اتحاد مكتبات الجامعات المصرية (EULC)',
        url: `https://www.google.com/search?q=${encodeURIComponent(`site:eulc.edu.eg ${book.title}`)}`,
        primary: !safeOfficialUrl,
        kind: 'library',
      },
      {
        id: 'scholar',
        label: 'الباحث العلمي (Google Scholar)',
        url: `https://scholar.google.com/scholar?q=${encodeURIComponent(baseQuery)}`,
        kind: 'scholar',
      },
      {
        id: 'worldcat',
        label: 'فهرس المكتبات العالمية (WorldCat)',
        url: `https://search.worldcat.org/search?q=${encodeURIComponent(baseQuery)}`,
        kind: 'library',
      }
    );
    return links;
  }

  if (book.language === 'ar') {
    links.push(
      {
        id: 'google-books',
        label: 'معاينة عبر Google Books',
        url: `https://www.google.com/search?tbm=bks&q=${encodeURIComponent(baseQuery)}`,
        primary: !safeOfficialUrl,
        kind: 'books',
      },
      {
        id: 'worldcat',
        label: 'المكتبات العالمية (WorldCat)',
        url: `https://search.worldcat.org/search?q=${encodeURIComponent(baseQuery)}`,
        kind: 'library',
      },
      {
        id: 'publisher-store',
        label: cleanPublisher ? `شراء / الناشر (${cleanPublisher})` : 'البحث عن النسخة الورقية / الناشر',
        url: `https://www.google.com/search?q=${encodeURIComponent(
          `كتاب ${book.title} ${book.author} ${cleanPublisher}`.trim()
        )}`,
        kind: 'store',
      }
    );
    return links;
  }

  // Foreign-language protected books (en, fr, de, es)
  links.push(
    {
      id: 'google-books',
      label: 'Google Books',
      url: `https://www.google.com/search?tbm=bks&q=${encodeURIComponent(baseQuery)}`,
      primary: !safeOfficialUrl,
      kind: 'books',
    },
    {
      id: 'worldcat',
      label: 'WorldCat (المكتبات الأكاديمية)',
      url: `https://search.worldcat.org/search?q=${encodeURIComponent(baseQuery)}`,
      kind: 'library',
    },
    {
      id: 'amazon',
      label: 'Amazon (النسخة الورقية / Kindle)',
      url: `https://www.amazon.com/s?k=${encodeURIComponent(baseQuery)}&i=stripbooks`,
      kind: 'store',
    }
  );

  return links;
}
