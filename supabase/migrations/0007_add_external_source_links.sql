-- Migration 0007: Add optional official external source URL and label for catalog-only books & theses
-- Allows curators to link directly to official publishers, legal bookstores, libraries, or university repositories.
-- Strictly enforces HTTP(S) scheme validation at the database layer.

BEGIN;

ALTER TABLE public.books
  ADD COLUMN IF NOT EXISTS external_url text,
  ADD COLUMN IF NOT EXISTS external_source_label text;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'books_external_url_http_check'
      AND conrelid = 'public.books'::regclass
  ) THEN
    ALTER TABLE public.books
      ADD CONSTRAINT books_external_url_http_check
      CHECK (external_url IS NULL OR external_url ~ '^https?://');
  END IF;
END;
$$;

COMMIT;
