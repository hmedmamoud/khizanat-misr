import { describe, expect, it } from 'vitest';
import {
  generateCitations,
  matchesBookQuery,
  normalizeSearchText,
} from '@/lib/arabicSearch';
import { canBookExposePdf } from '@/lib/rights';
import { getSmartLegalSources, sanitizeExternalUrl } from '@/lib/externalSources';
import { mapDbBookRow } from '@/lib/catalog';
import type { DbBookRow } from '@/types/catalog';

function makeDbBookRow(overrides: Partial<DbBookRow> = {}): DbBookRow {
  return {
    id: 'sh-05',
    title: 'موسوعة مصر القديمة (ج5): عصر أخناتون وتوت عنخ آمون ونهاية الأسرة 18',
    title_ar: null,
    author: 'د. سليم حسن',
    department_id: 'history',
    era_id: 'new-kingdom',
    language: 'ar',
    type: 'encyclopedia',
    year: '1946',
    publisher: 'الهيئة المصرية العامة للكتاب',
    sites: ['تل العمارنة', 'طيبة', 'وادي الملوك'],
    tags: ['سليم حسن', 'أخناتون', 'توت عنخ آمون'],
    description: 'توثيق موسوعي لثورة أخناتون الدينية في تل العمارنة.',
    featured: true,
    pages: 584,
    size_mb: 3.3,
    original_size_mb: 38.3,
    cover_url: '/covers/sh-05.jpg',
    source_filename: 'موسوعة_مصر_القديمة_(الجزء_الخامس).pdf',
    rights: 'public_domain',
    rights_basis: 'د. سليم حسن (توفي 1961 — مر أكثر من 64 سنة على وفاته)',
    rights_verified: true,
    needs_rights_review: false,
    read_url: 'https://ia601000.us.archive.org/22/items/khizanat-misr-egyptology-v1/sh-05.pdf',
    download_url:
      'https://github.com/hmedmamoud/khizanat-misr/releases/download/v1.0-books/sh-05.pdf',
    search_normalized: '',
    ...overrides,
  };
}

describe('normalizeSearchText', () => {
  it('normalizes Arabic hamza, taa marbuta, alif maqsura, harakat, and tatweel', () => {
    expect(normalizeSearchText('أَخْنَاتُون')).toBe('اخناتون');
    expect(normalizeSearchText('إخناتون')).toBe('اخناتون');
    expect(normalizeSearchText('سَقَّارَة')).toBe('سقاره');
    expect(normalizeSearchText('توت عنخ آمون — سقـارة')).toBe('توت عنخ امون — سقاره');
    expect(normalizeSearchText('مُوسى و رُؤية و رَئِيس')).toBe('موسي و رويه و رييس');
  });

  it('normalizes accented Latin text (parity with PostgreSQL unaccent)', () => {
    expect(normalizeSearchText('Georg Möller')).toBe('georg moller');
    expect(normalizeSearchText('Étienne Drioton')).toBe('etienne drioton');
  });
});

describe('matchesBookQuery', () => {
  it('matches multi-token Arabic queries regardless of hamza or taa marbuta', () => {
    const book = mapDbBookRow(makeDbBookRow());
    expect(matchesBookQuery(book, 'اخناتون العمارنه')).toBe(true);
    expect(matchesBookQuery(book, 'سليم حسن')).toBe(true);
    expect(matchesBookQuery(book, 'الاسكندريه')).toBe(false);
  });

  it('uses database searchNormalized when populated', () => {
    const book = mapDbBookRow(
      makeDbBookRow({
        title: 'Hieratische Paläographie',
        author: 'Georg Möller',
        search_normalized: 'hieratische palaographie georg moller',
      })
    );
    expect(matchesBookQuery(book, 'moller')).toBe(true);
    expect(matchesBookQuery(book, 'palaographie')).toBe(true);
  });
});

describe('generateCitations', () => {
  it('generates Arabic, APA, and Chicago citation strings', () => {
    const book = mapDbBookRow(makeDbBookRow());
    const cites = generateCitations(book);
    expect(cites.arabic).toContain('د. سليم حسن (1946).');
    expect(cites.apa).toContain('د. سليم حسن (1946).');
    expect(cites.chicago).toContain('د. سليم حسن.');
    expect(cites.chicago).toContain('1946.');
  });
});

describe('Copyright & PDF authorization guardrails', () => {
  it('allows PDF URLs only when authorized, verified, documented, and not pending review', () => {
    const valid = mapDbBookRow(makeDbBookRow());
    expect(canBookExposePdf(valid)).toBe(true);
    expect(valid.readUrl).toContain('sh-05.pdf');
    expect(valid.downloadUrl).toBe('/api/download/sh-05');
    expect(valid.downloadUrl).not.toContain('hmedmamoud');

    const withUpstream = mapDbBookRow(makeDbBookRow(), { exposeUpstreamDownloadUrl: true });
    expect(withUpstream.downloadUrl).toContain('sh-05.pdf');

    const openAccess = mapDbBookRow(
      makeDbBookRow({
        id: 'lang-demotic-isac',
        rights: 'open_access',
        rights_basis: 'Oriental Institute / ISAC Chicago official Open Access',
      })
    );
    expect(canBookExposePdf(openAccess)).toBe(true);
    expect(openAccess.readUrl).not.toBeNull();
  });

  it('strips PDF URLs for catalog_only and thesis_catalog even if DB row contains URLs', () => {
    const copyrighted = mapDbBookRow(
      makeDbBookRow({
        id: 'cat-001',
        rights: 'catalog_only',
        rights_verified: true,
        needs_rights_review: false,
        read_url: 'https://example.com/should-be-stripped.pdf',
        download_url: 'https://example.com/should-be-stripped.pdf',
      })
    );
    expect(canBookExposePdf(copyrighted)).toBe(false);
    expect(copyrighted.readUrl).toBeNull();
    expect(copyrighted.downloadUrl).toBeNull();

    const thesis = mapDbBookRow(
      makeDbBookRow({
        id: 'cat-002',
        rights: 'thesis_catalog',
        rights_verified: false,
        needs_rights_review: true,
        read_url: 'https://example.com/thesis.pdf',
        download_url: 'https://example.com/thesis.pdf',
      })
    );
    expect(canBookExposePdf(thesis)).toBe(false);
    expect(thesis.readUrl).toBeNull();
    expect(thesis.downloadUrl).toBeNull();
  });

  it('strips PDF URLs if rights are unverified, pending review, or missing rights_basis', () => {
    const unverified = mapDbBookRow(
      makeDbBookRow({
        rights: 'public_domain',
        rights_verified: false,
        needs_rights_review: true,
      })
    );
    expect(unverified.readUrl).toBeNull();
    expect(unverified.downloadUrl).toBeNull();

    const noBasis = mapDbBookRow(
      makeDbBookRow({
        rights: 'public_domain',
        rights_verified: true,
        needs_rights_review: false,
        rights_basis: '   ',
      })
    );
    expect(noBasis.readUrl).toBeNull();
    expect(noBasis.downloadUrl).toBeNull();
  });

  it('rejects non-HTTP URLs even on authorized books', () => {
    const jsUrl = mapDbBookRow(
      makeDbBookRow({
        read_url: 'javascript:alert(1)',
        download_url: 'file:///etc/passwd',
      })
    );
    expect(jsUrl.readUrl).toBeNull();
    expect(jsUrl.downloadUrl).toBeNull();
  });
});

describe('External legal source links', () => {
  it('validates external_url strictly to http(s) schemes', () => {
    expect(sanitizeExternalUrl('https://www.hindawi.org/books/123/')).toBe(
      'https://www.hindawi.org/books/123/'
    );
    expect(sanitizeExternalUrl('javascript:alert(1)')).toBeNull();
    expect(sanitizeExternalUrl('ftp://example.com/file.pdf')).toBeNull();
    expect(sanitizeExternalUrl('   ')).toBeNull();
  });

  it('builds tailored legal links for theses, Arabic books, and foreign books with official URL priority', () => {
    const thesis = mapDbBookRow(
      makeDbBookRow({
        id: 'cat-004',
        type: 'thesis',
        rights: 'thesis_catalog',
        rights_verified: false,
        needs_rights_review: true,
        external_url: 'https://eulc.edu.eg/thesis/123',
        external_source_label: 'مستودع جامعة المنوفية',
      })
    );
    const thesisLinks = getSmartLegalSources(thesis);
    expect(thesisLinks[0].id).toBe('official');
    expect(thesisLinks[0].primary).toBe(true);
    expect(thesisLinks[0].label).toBe('مستودع جامعة المنوفية');
    expect(thesisLinks.some((l) => l.id === 'eulc')).toBe(true);
    expect(thesisLinks.some((l) => l.id === 'scholar')).toBe(true);

    const foreignBook = mapDbBookRow(
      makeDbBookRow({
        id: 'cat-098',
        language: 'en',
        type: 'book',
        rights: 'catalog_only',
        rights_verified: false,
        needs_rights_review: false,
      })
    );
    const foreignLinks = getSmartLegalSources(foreignBook);
    expect(foreignLinks.some((l) => l.id === 'google-books')).toBe(true);
    expect(foreignLinks.some((l) => l.id === 'worldcat')).toBe(true);
    expect(foreignLinks.some((l) => l.id === 'amazon')).toBe(true);
  });
});
