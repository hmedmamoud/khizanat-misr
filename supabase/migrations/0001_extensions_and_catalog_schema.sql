-- ============================================================================
-- Migration 0001: Extensions, Search Normalization, Catalog Schema & Indexes
-- Project: Khizanat Misr (خزانة مصر) — v2 Rebuild Foundation
--
-- Design guarantees:
--   1. Preserves all 150 legacy book IDs verbatim (books.id TEXT PRIMARY KEY).
--   2. Separates technical HTTP availability (read_url / download_url) from
--      copyright authorization via rights_basis, rights_verified,
--      needs_rights_review, and the hard CHECK constraint
--      books_authorized_pdf_only.
--   3. Keeps books.search_normalized automatically synchronized on every
--      INSERT or UPDATE via BEFORE trigger, indexed with pg_trgm GIN.
--   4. Keeps initial schema pragmatic (zero invented bibliographic fields);
--      future normalization for people/publishers/editions is additive.
-- ============================================================================

CREATE SCHEMA IF NOT EXISTS extensions;

CREATE EXTENSION IF NOT EXISTS pg_trgm WITH SCHEMA extensions;
CREATE EXTENSION IF NOT EXISTS unaccent WITH SCHEMA extensions;

-- ----------------------------------------------------------------------------
-- Search Normalization Function (Arabic + Latin diacritic parity with client)
-- Matches src/utils/arabicSearch.js normalizeArabic():
--   - Strips Arabic harakat (\u064B-\u065F, \u0670) and tatweel (\u0640)
--   - Unifies أ إ آ ٱ -> ا, ة -> ه, ى -> ي, ؤ -> و, ئ -> ي
--   - Strips Latin accents via extensions.unaccent (e.g., Möller -> moller)
--   - Lowercases and collapses whitespace
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.normalize_search_text(input text)
RETURNS text
LANGUAGE sql
STABLE
SET search_path = public, extensions
AS $$
  SELECT btrim(
    regexp_replace(
      lower(
        translate(
          regexp_replace(
            extensions.unaccent(coalesce(input, '')),
            U&'[\064B-\065F\0670\0640]',
            '',
            'g'
          ),
          U&'\0623\0625\0622\0671\0629\0649\0624\0626',
          U&'\0627\0627\0627\0627\0647\064A\0648\064A'
        )
      ),
      '\s+',
      ' ',
      'g'
    )
  );
$$;

-- ----------------------------------------------------------------------------
-- 1. Departments (8 Core Scientific Departments)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.departments (
  id          text PRIMARY KEY,
  code        text NOT NULL UNIQUE,
  name        text NOT NULL,
  short_name  text NOT NULL,
  description text NOT NULL,
  accent      text NOT NULL,
  sort_order  integer NOT NULL DEFAULT 0,
  created_at  timestamptz NOT NULL DEFAULT now()
);

-- ----------------------------------------------------------------------------
-- 2. Historical Eras (Interactive Egyptian History Timeline)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.eras (
  id         text PRIMARY KEY,
  name       text NOT NULL,
  span       text NOT NULL,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ----------------------------------------------------------------------------
-- 3. Books & Bibliographic Catalog
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.books (
  id                  text PRIMARY KEY,
  title               text NOT NULL,
  title_ar            text,
  author              text NOT NULL,
  department_id       text NOT NULL REFERENCES public.departments(id) ON UPDATE CASCADE,
  era_id              text NOT NULL REFERENCES public.eras(id) ON UPDATE CASCADE,
  language            text NOT NULL,
  type                text NOT NULL,
  year                text NOT NULL,
  publisher           text NOT NULL,
  sites               text[] NOT NULL DEFAULT '{}',
  tags                text[] NOT NULL DEFAULT '{}',
  description         text NOT NULL,
  featured            boolean NOT NULL DEFAULT false,
  pages               integer NOT NULL DEFAULT 0,
  size_mb             numeric(6,1) NOT NULL DEFAULT 0,
  original_size_mb    numeric(6,1),
  cover_url           text NOT NULL,
  source_filename     text NOT NULL,

  -- Explicit Copyright & Access Governance (separate from HTTP reachability)
  rights              text NOT NULL,
  rights_basis        text,
  rights_verified     boolean NOT NULL DEFAULT false,
  needs_rights_review boolean NOT NULL DEFAULT true,
  rights_reviewed_at  timestamptz,

  -- Authorized File Delivery URLs (ONLY permitted when legally verified)
  read_url            text,
  download_url        text,

  -- Always-synchronized normalized search text (maintained by BEFORE trigger)
  search_normalized   text NOT NULL DEFAULT '',

  created_at          timestamptz NOT NULL DEFAULT now(),
  updated_at          timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT books_language_check CHECK (
    language IN ('ar', 'en', 'fr', 'de', 'es')
  ),
  CONSTRAINT books_type_check CHECK (
    type IN ('book', 'encyclopedia', 'reference', 'dictionary', 'thesis')
  ),
  CONSTRAINT books_rights_check CHECK (
    rights IN ('public_domain', 'open_access', 'thesis_catalog', 'catalog_only')
  ),
  CONSTRAINT books_pages_non_negative CHECK (pages >= 0),
  CONSTRAINT books_size_non_negative CHECK (size_mb >= 0),
  CONSTRAINT books_original_size_non_negative CHECK (
    original_size_mb IS NULL OR original_size_mb >= 0
  ),
  CONSTRAINT books_rights_review_consistency CHECK (
    NOT (rights_verified = true AND needs_rights_review = true)
  ),
  CONSTRAINT books_urls_http_check CHECK (
    (read_url IS NULL OR read_url ~ '^https?://')
    AND (download_url IS NULL OR download_url ~ '^https?://')
  ),
  -- Hard Legal Guardrail: no PDF URL may exist unless rights are explicitly
  -- authorized, verified, documented with a non-empty basis, and not pending review.
  CONSTRAINT books_authorized_pdf_only CHECK (
    (read_url IS NULL AND download_url IS NULL)
    OR (
      rights IN ('public_domain', 'open_access')
      AND rights_verified = true
      AND needs_rights_review = false
      AND rights_basis IS NOT NULL
      AND length(btrim(rights_basis)) > 0
    )
  )
);

-- ----------------------------------------------------------------------------
-- Automatic Search Synchronization & Updated-At Trigger on public.books
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.sync_book_search_and_timestamp()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, extensions
AS $$
BEGIN
  NEW.search_normalized := public.normalize_search_text(
    concat_ws(
      ' ',
      NEW.title,
      NEW.title_ar,
      NEW.author,
      NEW.publisher,
      NEW.year,
      NEW.description,
      array_to_string(coalesce(NEW.sites, '{}'), ' '),
      array_to_string(coalesce(NEW.tags, '{}'), ' ')
    )
  );

  IF TG_OP = 'UPDATE' THEN
    NEW.updated_at := now();
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_books_sync_search ON public.books;
CREATE TRIGGER trg_books_sync_search
BEFORE INSERT OR UPDATE ON public.books
FOR EACH ROW
EXECUTE FUNCTION public.sync_book_search_and_timestamp();

-- ----------------------------------------------------------------------------
-- 4. Curated Reading Paths
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.reading_paths (
  id         text PRIMARY KEY,
  title      text NOT NULL,
  subtitle   text NOT NULL,
  level      text NOT NULL,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.reading_path_books (
  path_id  text NOT NULL REFERENCES public.reading_paths(id) ON UPDATE CASCADE ON DELETE CASCADE,
  book_id  text NOT NULL REFERENCES public.books(id) ON UPDATE CASCADE ON DELETE CASCADE,
  position integer NOT NULL DEFAULT 0,
  PRIMARY KEY (path_id, book_id)
);

-- ----------------------------------------------------------------------------
-- 5. Indexes (Search + Filter Performance)
-- ----------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_books_search_normalized_trgm
  ON public.books
  USING gin (search_normalized extensions.gin_trgm_ops);

CREATE INDEX IF NOT EXISTS idx_books_department_id
  ON public.books (department_id);

CREATE INDEX IF NOT EXISTS idx_books_era_id
  ON public.books (era_id);

CREATE INDEX IF NOT EXISTS idx_books_rights
  ON public.books (rights);

CREATE INDEX IF NOT EXISTS idx_books_needs_rights_review
  ON public.books (needs_rights_review)
  WHERE needs_rights_review = true;

CREATE INDEX IF NOT EXISTS idx_books_language
  ON public.books (language);

CREATE INDEX IF NOT EXISTS idx_books_type
  ON public.books (type);

CREATE INDEX IF NOT EXISTS idx_books_featured
  ON public.books (featured)
  WHERE featured = true;

CREATE INDEX IF NOT EXISTS idx_reading_path_books_order
  ON public.reading_path_books (path_id, position);
