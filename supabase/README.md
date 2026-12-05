# Khizanat Misr — Supabase Database Architecture & Governance

This directory contains versioned SQL migrations for the **Khizanat Misr (خزانة مصر)** v2 PostgreSQL schema on Supabase.

---

## 1. Migration Order

Run migrations strictly in numeric order against a **development/staging** Supabase project first (never directly against production without explicit owner approval):

1. `migrations/0001_extensions_and_catalog_schema.sql` — Extensions, Arabic/Latin search normalizer, catalog tables, rights guardrails, search-sync trigger, and indexes.
2. `migrations/0002_auth_profiles_and_shelves.sql` — `profiles`, automatic `'reader'` signup trigger, anti-self-promotion trigger, and `user_shelves`.
3. `migrations/0003_rls_policies.sql` — Row Level Security (RLS) policies on all 7 public tables.

---

## 2. Required Extensions & Indexes

### Extensions (installed into schema `extensions`)
- `pg_trgm`: Enables fast substring and fuzzy trigram matching on Arabic and Latin text via GIN index.
- `unaccent`: Strips Latin diacritics (e.g., `Möller` → `moller`, `Étienne` → `etienne`) inside `normalize_search_text()`.

### Automatic Search Synchronization
- `public.books.search_normalized` is maintained automatically by trigger `trg_books_sync_search` (`BEFORE INSERT OR UPDATE ON public.books`).
- Any insert or update to `title`, `title_ar`, `author`, `publisher`, `year`, `description`, `sites`, or `tags` immediately recomputes `search_normalized` using `public.normalize_search_text(...)` — keeping database search parity with client `normalizeArabic()`.

### Indexes
- `idx_books_search_normalized_trgm` — `GIN (search_normalized extensions.gin_trgm_ops)`
- `idx_books_department_id`, `idx_books_era_id`, `idx_books_rights`, `idx_books_language`, `idx_books_type` — B-tree filter indexes
- `idx_books_needs_rights_review` — Partial B-tree index (`WHERE needs_rights_review = true`) for the Admin Rights Review Queue
- `idx_books_featured` — Partial B-tree index (`WHERE featured = true`)
- `idx_reading_path_books_order` — Composite B-tree `(path_id, position)`
- `idx_user_shelves_user_id` — Composite B-tree `(user_id, created_at DESC)`

---

## 3. Copyright Authorization vs. HTTP Availability

HTTP reachability of a file on Archive.org or GitHub Releases is **never** treated as copyright authorization.

Constraint `books_authorized_pdf_only` enforces at the PostgreSQL level that `read_url` and `download_url` **must both be `NULL`** unless ALL of the following hold simultaneously:
- `rights IN ('public_domain', 'open_access')`
- `rights_verified = true`
- `needs_rights_review = false`
- `rights_basis` is non-empty (documenting author death date under Egyptian Law 82/2002 or official Open Access institution)

Any book whose legal status is unverified must have `needs_rights_review = true`, `rights_verified = false`, `read_url = NULL`, and `download_url = NULL`.

---

## 4. Initial-Admin Bootstrap Procedure (Out-of-Band Only)

End users can **never** self-promote to `admin`:
- New accounts always receive `role = 'reader'` via `on_auth_user_created`.
- Both RLS (`profiles_update_self_no_role_change`) and the `BEFORE UPDATE` trigger (`trg_profiles_prevent_role_escalation`) reject any role change from `anon` or `authenticated` JWT sessions.

### Steps for the Project Owner (One-Time Setup)
1. Sign up normally through the application or Supabase Auth with your owner email address (this creates a `profiles` row with `role = 'reader'`).
2. Open **Supabase Dashboard → Authentication → Users** and copy your exact User UUID.
3. Open **Supabase Dashboard → SQL Editor** (runs as `postgres`) and execute:
   ```sql
   UPDATE public.profiles
   SET role = 'admin', updated_at = now()
   WHERE id = '<OWNER_AUTH_USER_UUID>';
   ```
4. Verify:
   ```sql
   SELECT id, role, display_name FROM public.profiles WHERE role = 'admin';
   ```

---

## 5. Future Bibliographic Normalization Strategy (Additive, Post-v2)

To preserve all 150 legacy records without inventing unverified fields, v2 keeps `author`, `publisher`, and `year` directly on `public.books`. Future migrations can normalize without breaking `books.id` or existing URLs:
1. **`people` + `book_contributors`:** Store canonical Arabic/English names, `birth_year`, `death_year` (enabling automated Public Domain verification), and contributor roles (`author`, `translator`, `editor`, `reviewer`, `supervisor`).
2. **`publishers`:** Add normalized publisher entities linked via nullable `books.publisher_id`, keeping `books.publisher` as fallback.
3. **`works` + `editions`:** Link multi-volume sets (e.g., Salim Hassan's 18-volume encyclopedia) and multiple editions while keeping existing `books.id` routes permanent.

---

## 6. Verification SQL Checks (Run on Dev/Staging After Applying Migrations)

```sql
-- 1. Confirm extensions installed
SELECT extname, nspname FROM pg_extension e JOIN pg_namespace n ON n.oid = e.extnamespace
WHERE extname IN ('pg_trgm', 'unaccent');

-- 2. Confirm Arabic + Latin search normalization parity
SELECT
  public.normalize_search_text('أخناتون وتوت عنخ آمون — سقارة') AS ar_norm,
  public.normalize_search_text('Möller & Étienne Drioton') AS latin_norm;

-- 3. Confirm RLS is enabled on all 7 tables
SELECT tablename, rowsecurity FROM pg_tables
WHERE schemaname = 'public'
ORDER BY tablename;

-- 4. Negative legal test (MUST FAIL with books_authorized_pdf_only violation):
-- INSERT INTO public.books (id, title, author, department_id, era_id, language, type, year,
--   publisher, description, cover_url, source_filename, rights, rights_verified,
--   needs_rights_review, read_url)
-- VALUES ('test-illegal', 'Test', 'Test', 'history', 'old-kingdom', 'ar', 'book', '2024',
--   'Test', 'Test', '/covers/sh-01.jpg', 'test.pdf', 'catalog_only', false, true,
--   'https://example.com/forbidden.pdf');
```
