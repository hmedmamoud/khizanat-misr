-- ============================================================================
-- Migration 0003: Row Level Security (RLS) Policies
-- Project: Khizanat Misr (خزانة مصر) — v2 Rebuild Foundation
--
-- Access Matrix:
--   - Catalog tables (departments, eras, books, reading_paths, reading_path_books):
--       * SELECT: public (anon + authenticated)
--       * INSERT / UPDATE / DELETE: admin only (public.is_admin())
--   - user_shelves:
--       * SELECT / INSERT / DELETE: authenticated owner only (auth.uid() = user_id)
--   - profiles:
--       * SELECT: self or admin
--       * UPDATE: self only, and role must remain unchanged (defense-in-depth
--         alongside trg_profiles_prevent_role_escalation)
--       * INSERT / DELETE: denied to anon & authenticated (managed by trigger)
-- ============================================================================

-- ----------------------------------------------------------------------------
-- Admin Role Helper (SECURITY DEFINER with locked search_path)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = auth.uid()
      AND role = 'admin'
  );
$$;

REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_admin() TO anon, authenticated;

-- ----------------------------------------------------------------------------
-- Enable RLS on ALL Public Tables
-- ----------------------------------------------------------------------------
ALTER TABLE public.departments        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.eras               ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.books              ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reading_paths      ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reading_path_books ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles           ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_shelves       ENABLE ROW LEVEL SECURITY;

-- ----------------------------------------------------------------------------
-- 1. departments Policies
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "departments_public_select" ON public.departments;
CREATE POLICY "departments_public_select"
  ON public.departments FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "departments_admin_insert" ON public.departments;
CREATE POLICY "departments_admin_insert"
  ON public.departments FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "departments_admin_update" ON public.departments;
CREATE POLICY "departments_admin_update"
  ON public.departments FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "departments_admin_delete" ON public.departments;
CREATE POLICY "departments_admin_delete"
  ON public.departments FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- ----------------------------------------------------------------------------
-- 2. eras Policies
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "eras_public_select" ON public.eras;
CREATE POLICY "eras_public_select"
  ON public.eras FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "eras_admin_insert" ON public.eras;
CREATE POLICY "eras_admin_insert"
  ON public.eras FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "eras_admin_update" ON public.eras;
CREATE POLICY "eras_admin_update"
  ON public.eras FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "eras_admin_delete" ON public.eras;
CREATE POLICY "eras_admin_delete"
  ON public.eras FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- ----------------------------------------------------------------------------
-- 3. books Policies
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "books_public_select" ON public.books;
CREATE POLICY "books_public_select"
  ON public.books FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "books_admin_insert" ON public.books;
CREATE POLICY "books_admin_insert"
  ON public.books FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "books_admin_update" ON public.books;
CREATE POLICY "books_admin_update"
  ON public.books FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "books_admin_delete" ON public.books;
CREATE POLICY "books_admin_delete"
  ON public.books FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- ----------------------------------------------------------------------------
-- 4. reading_paths & reading_path_books Policies
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "reading_paths_public_select" ON public.reading_paths;
CREATE POLICY "reading_paths_public_select"
  ON public.reading_paths FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "reading_paths_admin_insert" ON public.reading_paths;
CREATE POLICY "reading_paths_admin_insert"
  ON public.reading_paths FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "reading_paths_admin_update" ON public.reading_paths;
CREATE POLICY "reading_paths_admin_update"
  ON public.reading_paths FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "reading_paths_admin_delete" ON public.reading_paths;
CREATE POLICY "reading_paths_admin_delete"
  ON public.reading_paths FOR DELETE
  TO authenticated
  USING (public.is_admin());

DROP POLICY IF EXISTS "reading_path_books_public_select" ON public.reading_path_books;
CREATE POLICY "reading_path_books_public_select"
  ON public.reading_path_books FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "reading_path_books_admin_insert" ON public.reading_path_books;
CREATE POLICY "reading_path_books_admin_insert"
  ON public.reading_path_books FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "reading_path_books_admin_update" ON public.reading_path_books;
CREATE POLICY "reading_path_books_admin_update"
  ON public.reading_path_books FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "reading_path_books_admin_delete" ON public.reading_path_books;
CREATE POLICY "reading_path_books_admin_delete"
  ON public.reading_path_books FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- ----------------------------------------------------------------------------
-- 5. profiles Policies (Zero Self-Promotion Defense-in-Depth)
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "profiles_select_self_or_admin" ON public.profiles;
CREATE POLICY "profiles_select_self_or_admin"
  ON public.profiles FOR SELECT
  TO authenticated
  USING (auth.uid() = id OR public.is_admin());

DROP POLICY IF EXISTS "profiles_update_self_no_role_change" ON public.profiles;
CREATE POLICY "profiles_update_self_no_role_change"
  ON public.profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (
    auth.uid() = id
    AND role = (SELECT p.role FROM public.profiles p WHERE p.id = auth.uid())
  );

-- ----------------------------------------------------------------------------
-- 6. user_shelves Policies (Owner-Only CRUD)
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "user_shelves_owner_select" ON public.user_shelves;
CREATE POLICY "user_shelves_owner_select"
  ON public.user_shelves FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "user_shelves_owner_insert" ON public.user_shelves;
CREATE POLICY "user_shelves_owner_insert"
  ON public.user_shelves FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "user_shelves_owner_delete" ON public.user_shelves;
CREATE POLICY "user_shelves_owner_delete"
  ON public.user_shelves FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);
