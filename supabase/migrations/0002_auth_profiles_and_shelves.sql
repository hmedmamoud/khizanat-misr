-- ============================================================================
-- Migration 0002: Auth Profiles, Anti-Self-Promotion Guard & User Shelves
-- Project: Khizanat Misr (خزانة مصر) — v2 Rebuild Foundation
--
-- Security guarantees:
--   1. Every newly registered Supabase Auth user automatically receives
--      role = 'reader' via handle_new_user().
--   2. Users can NEVER promote themselves to 'admin': enforced by a BEFORE
--      UPDATE trigger (prevent_profile_role_escalation) AND reinforced by
--      RLS policies in Migration 0003.
--   3. Initial admin promotion is performed strictly out-of-band by the
--      project owner via Supabase SQL Editor (documented in supabase/README.md).
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. User Profiles (1:1 with auth.users)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.profiles (
  id           uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role         text NOT NULL DEFAULT 'reader',
  display_name text,
  created_at   timestamptz NOT NULL DEFAULT now(),
  updated_at   timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT profiles_role_check CHECK (role IN ('reader', 'admin'))
);

-- Automatically provision a 'reader' profile when a new auth user signs up.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, role, display_name)
  VALUES (
    NEW.id,
    'reader',
    coalesce(
      nullif(btrim(NEW.raw_user_meta_data ->> 'display_name'), ''),
      split_part(NEW.email, '@', 1)
    )
  )
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW
EXECUTE FUNCTION public.handle_new_user();

-- Hard guard: block any attempt to alter profiles.role unless executed by a
-- superuser/admin DB role (e.g., Supabase SQL Editor as postgres) or service_role.
CREATE OR REPLACE FUNCTION public.prevent_profile_role_escalation()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  jwt_role_legacy text := coalesce(current_setting('request.jwt.claim.role', true), '');
  jwt_claims_raw  text := nullif(current_setting('request.jwt.claims', true), '');
  jwt_role_claims text := '';
  auth_role_val   text := '';
BEGIN
  IF NEW.role IS DISTINCT FROM OLD.role THEN
    IF jwt_claims_raw IS NOT NULL THEN
      jwt_role_claims := coalesce(jwt_claims_raw::jsonb ->> 'role', '');
    END IF;

    BEGIN
      auth_role_val := coalesce(auth.role(), '');
    EXCEPTION WHEN undefined_function THEN
      auth_role_val := '';
    END;

    IF current_user NOT IN ('postgres', 'supabase_admin')
       AND jwt_role_legacy <> 'service_role'
       AND jwt_role_claims <> 'service_role'
       AND auth_role_val <> 'service_role' THEN
      RAISE EXCEPTION 'Forbidden: profile role cannot be modified by end users.'
        USING ERRCODE = '42501';
    END IF;
  END IF;

  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_profiles_prevent_role_escalation ON public.profiles;
CREATE TRIGGER trg_profiles_prevent_role_escalation
BEFORE UPDATE ON public.profiles
FOR EACH ROW
EXECUTE FUNCTION public.prevent_profile_role_escalation();

-- ----------------------------------------------------------------------------
-- 2. Personal Reading Shelves (Synced 'رفي الخاص' for Authenticated Readers)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.user_shelves (
  user_id    uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  book_id    text NOT NULL REFERENCES public.books(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, book_id)
);

CREATE INDEX IF NOT EXISTS idx_user_shelves_user_id
  ON public.user_shelves (user_id, created_at DESC);
