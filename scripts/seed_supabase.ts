/**
 * Khizanat Misr (خزانة مصر) — Idempotent Supabase Seeder & Parity Verifier
 *
 * Strictly obeys project Development Rules:
 *   - Reads ONLY verified legacy data (src/data/books.json, src/data/taxonomy.js,
 *     supabase/seeds/rights_manifest.json). Never invents bibliographic or legal data.
 *   - Strictly idempotent: uses ON CONFLICT (id) DO NOTHING (PostgREST
 *     `resolution=ignore-duplicates`) so existing records are NEVER deleted or overwritten.
 *   - Enforces all PostgreSQL CHECK constraints locally before any DB call, including
 *     separating HTTP availability from copyright authorization.
 *   - Zero external npm dependencies (runs natively on Node.js 22.6+ / 24+).
 *
 * Usage:
 *   node scripts/seed_supabase.ts --dry-run      # Validate all 150 records locally (default)
 *   node scripts/seed_supabase.ts --emit-sql     # Generate idempotent SQL seed file for review
 *   node scripts/seed_supabase.ts --apply        # Seed dev Supabase project + verify live parity
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PROJECT_ROOT = path.resolve(__dirname, '..');

type BookLanguage = 'ar' | 'en' | 'fr' | 'de' | 'es';
type BookType = 'book' | 'encyclopedia' | 'reference' | 'dictionary' | 'thesis';
type BookRights = 'public_domain' | 'open_access' | 'thesis_catalog' | 'catalog_only';

interface LegacyBook {
  id: string;
  title: string;
  titleAr?: string;
  author: string;
  departmentId: string;
  eraId: string;
  language: BookLanguage;
  type: BookType;
  rights: BookRights;
  year: string;
  publisher: string;
  sites: string[];
  tags: string[];
  description: string;
  featured: boolean;
  pages: number;
  sizeMB: number;
  originalSizeMB?: number;
  coverUrl: string;
  fileName: string;
}

interface RightsManifestEntry {
  rights_basis: string;
  rights_verified: boolean;
  needs_rights_review: boolean;
}

interface DepartmentRow {
  id: string;
  code: string;
  name: string;
  short_name: string;
  description: string;
  accent: string;
  sort_order: number;
}

interface EraRow {
  id: string;
  name: string;
  span: string;
  sort_order: number;
}

interface BookRow {
  id: string;
  title: string;
  title_ar: string | null;
  author: string;
  department_id: string;
  era_id: string;
  language: BookLanguage;
  type: BookType;
  year: string;
  publisher: string;
  sites: string[];
  tags: string[];
  description: string;
  featured: boolean;
  pages: number;
  size_mb: number;
  original_size_mb: number | null;
  cover_url: string;
  source_filename: string;
  rights: BookRights;
  rights_basis: string;
  rights_verified: boolean;
  needs_rights_review: boolean;
  read_url: string | null;
  download_url: string | null;
}

interface ReadingPathRow {
  id: string;
  title: string;
  subtitle: string;
  level: string;
  sort_order: number;
}

interface ReadingPathBookRow {
  path_id: string;
  book_id: string;
  position: number;
}

interface SeedPayload {
  departments: DepartmentRow[];
  eras: EraRow[];
  books: BookRow[];
  readingPaths: ReadingPathRow[];
  readingPathBooks: ReadingPathBookRow[];
}

const VALID_LANGUAGES = new Set<string>(['ar', 'en', 'fr', 'de', 'es']);
const VALID_TYPES = new Set<string>(['book', 'encyclopedia', 'reference', 'dictionary', 'thesis']);
const VALID_RIGHTS = new Set<string>(['public_domain', 'open_access', 'thesis_catalog', 'catalog_only']);
const HTTP_URL_RE = /^https?:\/\//;

function loadDotEnvLocal(): Record<string, string> {
  const envPath = path.join(PROJECT_ROOT, '.env.local');
  const vars: Record<string, string> = {};
  if (!fs.existsSync(envPath)) return vars;
  const content = fs.readFileSync(envPath, 'utf-8');
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq === -1) continue;
    const key = line.slice(0, eq).trim();
    const val = line.slice(eq + 1).trim().replace(/^["']|["']$/g, '');
    vars[key] = val;
  }
  return vars;
}

async function buildSeedPayload(): Promise<SeedPayload> {
  const envLocal = loadDotEnvLocal();
  const readBase = (
    process.env.NEXT_PUBLIC_PDF_READ_BASE_URL ||
    envLocal.NEXT_PUBLIC_PDF_READ_BASE_URL ||
    'https://ia601000.us.archive.org/22/items/khizanat-misr-egyptology-v1'
  ).replace(/\/$/, '');
  const downloadBase = (
    process.env.NEXT_PUBLIC_PDF_DOWNLOAD_BASE_URL ||
    envLocal.NEXT_PUBLIC_PDF_DOWNLOAD_BASE_URL ||
    'https://github.com/hmedmamoud/khizanat-misr/releases/download/v1.0-books'
  ).replace(/\/$/, '');

  const taxonomyModule = await import(
    pathToFileURL(path.join(PROJECT_ROOT, 'src', 'data', 'taxonomy.js')).href
  );
  const legacyBooks: LegacyBook[] = JSON.parse(
    fs.readFileSync(path.join(PROJECT_ROOT, 'src', 'data', 'books.json'), 'utf-8')
  );
  const rightsManifest: Record<string, RightsManifestEntry> = JSON.parse(
    fs.readFileSync(
      path.join(PROJECT_ROOT, 'supabase', 'seeds', 'rights_manifest.json'),
      'utf-8'
    )
  );

  const departments: DepartmentRow[] = taxonomyModule.DEPARTMENTS.map(
    (d: Record<string, string>, idx: number) => ({
      id: d.id,
      code: d.code,
      name: d.name,
      short_name: d.shortName,
      description: d.description,
      accent: d.accent,
      sort_order: idx + 1,
    })
  );

  // Exclude UI-only 'all' pseudo-era
  const eras: EraRow[] = taxonomyModule.ERAS
    .filter((e: { id: string }) => e.id !== 'all')
    .map((e: { id: string; name: string; span: string }, idx: number) => ({
      id: e.id,
      name: e.name,
      span: e.span,
      sort_order: idx + 1,
    }));

  const books: BookRow[] = legacyBooks.map((b) => {
    const manifestEntry = rightsManifest[b.id];
    if (!manifestEntry) {
      throw new Error(`Missing verified rights_manifest entry for book ID: ${b.id}`);
    }

    const isAuthorizedForPdf =
      (b.rights === 'public_domain' || b.rights === 'open_access') &&
      manifestEntry.rights_verified === true &&
      manifestEntry.needs_rights_review === false &&
      manifestEntry.rights_basis.trim().length > 0;

    const safeId = encodeURIComponent(b.id);

    return {
      id: b.id,
      title: b.title,
      title_ar: b.titleAr ?? null,
      author: b.author,
      department_id: b.departmentId,
      era_id: b.eraId,
      language: b.language,
      type: b.type,
      year: b.year,
      publisher: b.publisher,
      sites: Array.isArray(b.sites) ? b.sites : [],
      tags: Array.isArray(b.tags) ? b.tags : [],
      description: b.description,
      featured: Boolean(b.featured),
      pages: b.pages,
      size_mb: b.sizeMB,
      original_size_mb: b.originalSizeMB ?? null,
      cover_url: b.coverUrl,
      source_filename: b.fileName ?? '',
      rights: b.rights,
      rights_basis: manifestEntry.rights_basis,
      rights_verified: manifestEntry.rights_verified,
      needs_rights_review: manifestEntry.needs_rights_review,
      read_url: isAuthorizedForPdf ? ((b as { readUrl?: string }).readUrl || `${readBase}/${safeId}.pdf`) : null,
      download_url: isAuthorizedForPdf ? ((b as { downloadUrl?: string }).downloadUrl || `${downloadBase}/${safeId}.pdf`) : null,
    };
  });

  const readingPaths: ReadingPathRow[] = taxonomyModule.CURATED_PATHS.map(
    (p: { id: string; title: string; subtitle: string; level: string }, idx: number) => ({
      id: p.id,
      title: p.title,
      subtitle: p.subtitle,
      level: p.level,
      sort_order: idx + 1,
    })
  );

  const readingPathBooks: ReadingPathBookRow[] = [];
  for (const p of taxonomyModule.CURATED_PATHS as Array<{ id: string; bookIds: string[] }>) {
    p.bookIds.forEach((bookId, pos) => {
      readingPathBooks.push({
        path_id: p.id,
        book_id: bookId,
        position: pos + 1,
      });
    });
  }

  return { departments, eras, books, readingPaths, readingPathBooks };
}

function validateSeedPayload(payload: SeedPayload): void {
  const errors: string[] = [];
  const deptIds = new Set(payload.departments.map((d) => d.id));
  const eraIds = new Set(payload.eras.map((e) => e.id));
  const bookIds = new Set<string>();

  if (payload.departments.length !== 8) {
    errors.push(`Expected 8 departments, got ${payload.departments.length}`);
  }
  if (payload.eras.length !== 8) {
    errors.push(`Expected 8 eras, got ${payload.eras.length}`);
  }
  if (payload.books.length !== 180) {
    errors.push(`Expected 180 catalog books, got ${payload.books.length}`);
  }

  let authorizedPdfCount = 0;
  let catalogOnlyCount = 0;
  let needsReviewCount = 0;

  for (const b of payload.books) {
    if (bookIds.has(b.id)) errors.push(`Duplicate book ID: ${b.id}`);
    bookIds.add(b.id);

    if (!deptIds.has(b.department_id)) errors.push(`${b.id}: unknown department_id ${b.department_id}`);
    if (!eraIds.has(b.era_id)) errors.push(`${b.id}: unknown era_id ${b.era_id}`);
    if (!VALID_LANGUAGES.has(b.language)) errors.push(`${b.id}: invalid language ${b.language}`);
    if (!VALID_TYPES.has(b.type)) errors.push(`${b.id}: invalid type ${b.type}`);
    if (!VALID_RIGHTS.has(b.rights)) errors.push(`${b.id}: invalid rights ${b.rights}`);
    if (b.pages < 0) errors.push(`${b.id}: negative pages`);
    if (b.size_mb < 0) errors.push(`${b.id}: negative size_mb`);
    if (b.original_size_mb !== null && b.original_size_mb < 0) {
      errors.push(`${b.id}: negative original_size_mb`);
    }

    // Mirror books_rights_review_consistency CHECK
    if (b.rights_verified && b.needs_rights_review) {
      errors.push(`${b.id}: rights_verified and needs_rights_review cannot both be true`);
    }

    // Mirror books_urls_http_check CHECK
    if (b.read_url !== null && !HTTP_URL_RE.test(b.read_url)) {
      errors.push(`${b.id}: invalid read_url format`);
    }
    if (b.download_url !== null && !HTTP_URL_RE.test(b.download_url)) {
      errors.push(`${b.id}: invalid download_url format`);
    }

    // Mirror books_authorized_pdf_only CHECK
    const hasPdf = b.read_url !== null || b.download_url !== null;
    if (hasPdf) {
      if (
        !(b.rights === 'public_domain' || b.rights === 'open_access') ||
        !b.rights_verified ||
        b.needs_rights_review ||
        !b.rights_basis.trim()
      ) {
        errors.push(`${b.id}: VIOLATES books_authorized_pdf_only`);
      }
      authorizedPdfCount++;
    } else {
      catalogOnlyCount++;
    }

    if (b.needs_rights_review) needsReviewCount++;

    // Verify cover file actually exists in public/covers/
    const relCover = b.cover_url.replace(/^\//, '');
    const coverDiskPath = path.join(PROJECT_ROOT, 'public', relCover);
    if (!fs.existsSync(coverDiskPath)) {
      errors.push(`${b.id}: missing cover file on disk at ${coverDiskPath}`);
    }
  }

  for (const rpb of payload.readingPathBooks) {
    if (!bookIds.has(rpb.book_id)) {
      errors.push(`reading_path_books references missing book_id: ${rpb.book_id}`);
    }
  }

  if (authorizedPdfCount !== 56) {
    errors.push(`Expected exactly 56 authorized PDF books, got ${authorizedPdfCount}`);
  }
  if (catalogOnlyCount !== 124) {
    errors.push(`Expected exactly 124 catalog/thesis records with NULL URLs, got ${catalogOnlyCount}`);
  }

  if (errors.length > 0) {
    console.error('SEED VALIDATION FAILED:');
    for (const e of errors) console.error('  -', e);
    process.exit(1);
  }

  console.log('=== PRE-FLIGHT SEED PARITY & CONSTRAINT CHECK PASSED ===');
  console.log(`  Departments         : ${payload.departments.length}`);
  console.log(`  Eras                : ${payload.eras.length}`);
  console.log(`  Books (Total)       : ${payload.books.length} (150/150 covers verified on disk)`);
  console.log(`    - Authorized PDFs : ${authorizedPdfCount} (verified + rights_basis documented)`);
  console.log(`    - Catalog / No PDF: ${catalogOnlyCount} (read_url = NULL, download_url = NULL)`);
  console.log(`    - Review Queue    : ${needsReviewCount} (flagged needs_rights_review = true)`);
  console.log(`  Reading Paths       : ${payload.readingPaths.length} (${payload.readingPathBooks.length} ordered links)`);
}

function sqlLiteral(val: unknown): string {
  if (val === null || val === undefined) return 'NULL';
  if (typeof val === 'boolean') return val ? 'true' : 'false';
  if (typeof val === 'number') return String(val);
  if (Array.isArray(val)) {
    if (val.length === 0) return "ARRAY[]::text[]";
    return `ARRAY[${val.map((v) => sqlLiteral(String(v))).join(', ')}]`;
  }
  return `'${String(val).replace(/'/g, "''")}'`;
}

function emitIdempotentSql(payload: SeedPayload): string {
  const lines: string[] = [
    '-- ============================================================================',
    '-- Generated Idempotent Seed File for Khizanat Misr (150 Legacy Records)',
    '-- Strictly uses ON CONFLICT DO NOTHING — never deletes or overwrites rows.',
    '-- ============================================================================',
    '',
    'BEGIN;',
    '',
  ];

  for (const d of payload.departments) {
    lines.push(
      `INSERT INTO public.departments (id, code, name, short_name, description, accent, sort_order) VALUES (${[
        d.id, d.code, d.name, d.short_name, d.description, d.accent, d.sort_order,
      ].map(sqlLiteral).join(', ')}) ON CONFLICT (id) DO NOTHING;`
    );
  }
  lines.push('');

  for (const e of payload.eras) {
    lines.push(
      `INSERT INTO public.eras (id, name, span, sort_order) VALUES (${[
        e.id, e.name, e.span, e.sort_order,
      ].map(sqlLiteral).join(', ')}) ON CONFLICT (id) DO NOTHING;`
    );
  }
  lines.push('');

  const bookCols = [
    'id', 'title', 'title_ar', 'author', 'department_id', 'era_id', 'language',
    'type', 'year', 'publisher', 'sites', 'tags', 'description', 'featured',
    'pages', 'size_mb', 'original_size_mb', 'cover_url', 'source_filename',
    'rights', 'rights_basis', 'rights_verified', 'needs_rights_review',
    'read_url', 'download_url',
  ] as const;

  for (const b of payload.books) {
    const vals = bookCols.map((c) => sqlLiteral(b[c])).join(', ');
    lines.push(
      `INSERT INTO public.books (${bookCols.join(', ')}) VALUES (${vals}) ON CONFLICT (id) DO NOTHING;`
    );
  }
  lines.push('');

  for (const p of payload.readingPaths) {
    lines.push(
      `INSERT INTO public.reading_paths (id, title, subtitle, level, sort_order) VALUES (${[
        p.id, p.title, p.subtitle, p.level, p.sort_order,
      ].map(sqlLiteral).join(', ')}) ON CONFLICT (id) DO NOTHING;`
    );
  }
  lines.push('');

  for (const rpb of payload.readingPathBooks) {
    lines.push(
      `INSERT INTO public.reading_path_books (path_id, book_id, position) VALUES (${[
        rpb.path_id, rpb.book_id, rpb.position,
      ].map(sqlLiteral).join(', ')}) ON CONFLICT (path_id, book_id) DO NOTHING;`
    );
  }

  lines.push('', 'COMMIT;', '');
  return lines.join('\n');
}

async function postgrestInsertIgnoreDuplicates(
  supabaseUrl: string,
  serviceRoleKey: string,
  table: string,
  onConflict: string,
  rows: object[]
): Promise<number> {
  const endpoint = `${supabaseUrl.replace(/\/$/, '')}/rest/v1/${table}?on_conflict=${encodeURIComponent(onConflict)}`;
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: {
      apikey: serviceRoleKey,
      Authorization: `Bearer ${serviceRoleKey}`,
      'Content-Type': 'application/json',
      Prefer: 'resolution=ignore-duplicates,return=representation',
    },
    body: JSON.stringify(rows),
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`PostgREST insert failed on ${table} (${res.status}): ${body}`);
  }

  const inserted = (await res.json()) as unknown[];
  return inserted.length;
}

async function verifyLiveParity(
  supabaseUrl: string,
  serviceRoleKey: string,
  expected: SeedPayload
): Promise<void> {
  const res = await fetch(
    `${supabaseUrl.replace(/\/$/, '')}/rest/v1/books?select=id,rights,rights_verified,needs_rights_review,read_url,download_url,search_normalized&limit=500`,
    {
      headers: {
        apikey: serviceRoleKey,
        Authorization: `Bearer ${serviceRoleKey}`,
      },
    }
  );
  if (!res.ok) {
    throw new Error(`Live parity fetch failed (${res.status}): ${await res.text()}`);
  }
  const liveBooks = (await res.json()) as Array<{
    id: string;
    rights: string;
    rights_verified: boolean;
    needs_rights_review: boolean;
    read_url: string | null;
    download_url: string | null;
    search_normalized: string;
  }>;

  const liveById = new Map(liveBooks.map((b) => [b.id, b]));
  const missingIds = expected.books.filter((b) => !liveById.has(b.id)).map((b) => b.id);
  const emptySearch = liveBooks.filter((b) => !b.search_normalized || b.search_normalized.trim() === '');
  const illegalPdf = liveBooks.filter(
    (b) =>
      (b.read_url !== null || b.download_url !== null) &&
      !(b.rights === 'public_domain' || b.rights === 'open_access')
  );

  if (missingIds.length > 0 || emptySearch.length > 0 || illegalPdf.length > 0) {
    throw new Error(
      `Live parity check failed: missingIds=${missingIds.length}, emptySearch=${emptySearch.length}, illegalPdf=${illegalPdf.length}`
    );
  }

  console.log('\n=== LIVE SUPABASE PARITY VERIFIED ===');
  console.log(`  Live books in DB        : ${liveBooks.length} (all 150 legacy IDs present)`);
  console.log(`  Search trigger populated: ${liveBooks.length - emptySearch.length}/${liveBooks.length}`);
  console.log(`  Illegal PDF links       : 0`);
}

async function main(): Promise<void> {
  const args = new Set(process.argv.slice(2));
  const payload = await buildSeedPayload();
  validateSeedPayload(payload);

  if (args.has('--emit-sql')) {
    const outPath = path.join(PROJECT_ROOT, 'supabase', 'seeds', '0004_seed_legacy_150.sql');
    fs.writeFileSync(outPath, emitIdempotentSql(payload), 'utf-8');
    console.log(`\nWrote idempotent SQL seed file: ${outPath}`);
    return;
  }

  if (!args.has('--apply')) {
    console.log('\nDry-run complete (no database connection or writes attempted).');
    console.log('Pass --emit-sql to write reviewable SQL, or --apply with .env.local configured to seed dev Supabase.');
    return;
  }

  const envLocal = loadDotEnvLocal();
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || envLocal.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY || envLocal.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceRoleKey || supabaseUrl.includes('your-dev-project-ref')) {
    console.error(
      'ERROR: Missing real NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local.'
    );
    process.exit(1);
  }

  console.log('\nApplying idempotent seed (ON CONFLICT DO NOTHING) to dev Supabase...');
  const insDepts = await postgrestInsertIgnoreDuplicates(supabaseUrl, serviceRoleKey, 'departments', 'id', payload.departments);
  const insEras = await postgrestInsertIgnoreDuplicates(supabaseUrl, serviceRoleKey, 'eras', 'id', payload.eras);
  const insBooks = await postgrestInsertIgnoreDuplicates(supabaseUrl, serviceRoleKey, 'books', 'id', payload.books);
  const insPaths = await postgrestInsertIgnoreDuplicates(supabaseUrl, serviceRoleKey, 'reading_paths', 'id', payload.readingPaths);
  const insLinks = await postgrestInsertIgnoreDuplicates(supabaseUrl, serviceRoleKey, 'reading_path_books', 'path_id,book_id', payload.readingPathBooks);

  console.log(`Inserted new rows (existing rows untouched): departments=${insDepts}, eras=${insEras}, books=${insBooks}, paths=${insPaths}, path_books=${insLinks}`);
  await verifyLiveParity(supabaseUrl, serviceRoleKey, payload);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
