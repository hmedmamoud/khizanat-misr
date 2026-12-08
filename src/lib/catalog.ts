import { createPublicSupabaseClient } from '@/lib/supabase/server';
import { canBookExposePdf, sanitizeAuthorizedUrl } from '@/lib/rights';
import { sanitizeExternalUrl, VERIFIED_EXTERNAL_SOURCES } from '@/lib/externalSources';
import type {
  Book,
  CatalogSnapshot,
  DbBookRow,
  DbDepartmentRow,
  DbEraRow,
  DbReadingPathBookRow,
  DbReadingPathRow,
  Department,
  Era,
  ReadingPath,
} from '@/types/catalog';

export function mapDbDepartmentRow(row: DbDepartmentRow): Department {
  return {
    id: row.id,
    code: row.code,
    name: row.name,
    shortName: row.short_name,
    description: row.description,
    accent: row.accent,
    sortOrder: row.sort_order,
  };
}

export function mapDbEraRow(row: DbEraRow): Era {
  return {
    id: row.id,
    name: row.name,
    span: row.span,
    sortOrder: row.sort_order,
  };
}

const INLINE_TRANSLATOR_RE = /^(.*?)\s*\(ترجمة:\s*(.+?)\)\s*$/;

function splitAuthorAndTranslator(
  rawAuthor: string,
  rawTranslator?: string | null
): { author: string; translator: string | null } {
  const explicit = rawTranslator?.trim() || null;
  if (explicit) {
    return { author: rawAuthor.trim(), translator: explicit };
  }
  const match = rawAuthor.match(INLINE_TRANSLATOR_RE);
  if (match && match[1].trim() && match[2].trim()) {
    return { author: match[1].trim(), translator: match[2].trim() };
  }
  return { author: rawAuthor.trim(), translator: null };
}

export function mapDbBookRow(
  row: DbBookRow,
  options?: { exposeUpstreamDownloadUrl?: boolean }
): Book {
  const base = {
    rights: row.rights,
    rightsVerified: Boolean(row.rights_verified),
    needsRightsReview: Boolean(row.needs_rights_review),
    rightsBasis: row.rights_basis,
  };
  const authorized = canBookExposePdf(base);
  const upstreamDownloadUrl = sanitizeAuthorizedUrl(row.download_url, authorized);
  const publicDownloadUrl = upstreamDownloadUrl
    ? `/api/download/${encodeURIComponent(row.id)}`
    : null;
  const { author, translator } = splitAuthorAndTranslator(row.author, row.translator);

  return {
    id: row.id,
    title: row.title,
    titleAr: row.title_ar,
    author,
    translator,
    departmentId: row.department_id,
    eraId: row.era_id,
    language: row.language,
    type: row.type,
    year: row.year,
    publisher: row.publisher,
    sites: Array.isArray(row.sites) ? row.sites : [],
    tags: Array.isArray(row.tags) ? row.tags : [],
    description: row.description,
    featured: Boolean(row.featured),
    pages: Number(row.pages) || 0,
    sizeMB: Number(row.size_mb) || 0,
    originalSizeMB:
      row.original_size_mb === null || row.original_size_mb === undefined
        ? null
        : Number(row.original_size_mb),
    coverUrl: row.cover_url,
    sourceFilename: row.source_filename,
    rights: row.rights,
    rightsBasis: row.rights_basis,
    rightsVerified: base.rightsVerified,
    needsRightsReview: base.needsRightsReview,
    readUrl: sanitizeAuthorizedUrl(row.read_url, authorized),
    downloadUrl: options?.exposeUpstreamDownloadUrl ? upstreamDownloadUrl : publicDownloadUrl,
    externalUrl: sanitizeExternalUrl(row.external_url) ?? VERIFIED_EXTERNAL_SOURCES[row.id]?.url ?? null,
    externalSourceLabel:
      row.external_source_label?.trim() || VERIFIED_EXTERNAL_SOURCES[row.id]?.label || null,
    searchNormalized: row.search_normalized || '',
  };
}

export async function getCatalogSnapshot(
  options?: { exposeUpstreamDownloadUrl?: boolean }
): Promise<CatalogSnapshot> {
  const supabase = createPublicSupabaseClient();

  const [deptRes, eraRes, bookRes, pathRes, pathBooksRes] = await Promise.all([
    supabase.from('departments').select('*').order('sort_order', { ascending: true }),
    supabase.from('eras').select('*').order('sort_order', { ascending: true }),
    supabase.from('books').select('*').order('id', { ascending: true }),
    supabase.from('reading_paths').select('*').order('sort_order', { ascending: true }),
    supabase.from('reading_path_books').select('*').order('position', { ascending: true }),
  ]);

  if (deptRes.error) throw new Error(`Failed to fetch departments: ${deptRes.error.message}`);
  if (eraRes.error) throw new Error(`Failed to fetch eras: ${eraRes.error.message}`);
  if (bookRes.error) throw new Error(`Failed to fetch books: ${bookRes.error.message}`);
  if (pathRes.error) throw new Error(`Failed to fetch reading_paths: ${pathRes.error.message}`);
  if (pathBooksRes.error) {
    throw new Error(`Failed to fetch reading_path_books: ${pathBooksRes.error.message}`);
  }

  const departments = ((deptRes.data ?? []) as DbDepartmentRow[]).map(mapDbDepartmentRow);
  const eras = ((eraRes.data ?? []) as DbEraRow[]).map(mapDbEraRow);
  const books = ((bookRes.data ?? []) as DbBookRow[]).map((row) => mapDbBookRow(row, options));

  const pathBooksByPath = new Map<string, string[]>();
  for (const link of (pathBooksRes.data ?? []) as DbReadingPathBookRow[]) {
    const arr = pathBooksByPath.get(link.path_id) ?? [];
    arr.push(link.book_id);
    pathBooksByPath.set(link.path_id, arr);
  }

  const readingPaths: ReadingPath[] = ((pathRes.data ?? []) as DbReadingPathRow[]).map((p) => ({
    id: p.id,
    title: p.title,
    subtitle: p.subtitle,
    level: p.level,
    sortOrder: p.sort_order,
    bookIds: pathBooksByPath.get(p.id) ?? [],
  }));

  return { departments, eras, books, readingPaths };
}

export async function getBookById(
  id: string,
  options?: { exposeUpstreamDownloadUrl?: boolean }
): Promise<Book | null> {
  const supabase = createPublicSupabaseClient();
  const { data, error } = await supabase
    .from('books')
    .select('*')
    .eq('id', id)
    .maybeSingle();

  if (error) {
    throw new Error(`Failed to fetch book ${id}: ${error.message}`);
  }
  return data ? mapDbBookRow(data as DbBookRow, options) : null;
}

export async function getAuthorizedDownloadTarget(
  id: string
): Promise<{ book: Book; upstreamUrl: string } | null> {
  const book = await getBookById(id, { exposeUpstreamDownloadUrl: true });
  if (!book || !canBookExposePdf(book) || !book.downloadUrl) {
    return null;
  }
  return { book, upstreamUrl: book.downloadUrl };
}

export async function getAllBookIds(): Promise<string[]> {
  const supabase = createPublicSupabaseClient();
  const { data, error } = await supabase
    .from('books')
    .select('id')
    .order('id', { ascending: true });

  if (error) {
    throw new Error(`Failed to fetch book IDs: ${error.message}`);
  }
  return (data ?? []).map((row: { id: string }) => row.id);
}

export async function getRelatedBooks(
  book: Pick<Book, 'id' | 'departmentId' | 'eraId'>,
  limit = 4
): Promise<Book[]> {
  const supabase = createPublicSupabaseClient();
  const { data, error } = await supabase
    .from('books')
    .select('*')
    .neq('id', book.id)
    .or(`department_id.eq.${book.departmentId},era_id.eq.${book.eraId}`)
    .limit(limit);

  if (error) {
    throw new Error(`Failed to fetch related books: ${error.message}`);
  }
  return ((data ?? []) as DbBookRow[]).map((row) => mapDbBookRow(row));
}
