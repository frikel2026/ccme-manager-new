-- =============================================================================
-- CCME Manager — staff_profiles (back-office users)
-- Standalone : peut être exécuté sans 001 (trigger updated_at local).
-- Supabase Dashboard → SQL Editor → coller ce fichier ENTIER → Run
--
-- ✅ CONNEXION ADMIN : exécutez UNIQUEMENT ce fichier (pas 001).
--    001 crée document_templates (modèles DOCX) — fichier différent.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Table staff_profiles
-- -----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.staff_profiles (
  id uuid PRIMARY KEY REFERENCES auth.users (id) ON DELETE CASCADE,
  first_name text NOT NULL DEFAULT '',
  last_name text NOT NULL DEFAULT '',
  email text NOT NULL UNIQUE,
  role text NOT NULL
    CHECK (role IN (
      'super_admin',
      'admin',
      'manager',
      'accountant',
      'assistant',
      'viewer'
    )),
  is_active boolean NOT NULL DEFAULT true,
  organization_id uuid NOT NULL DEFAULT '00000000-0000-4000-8000-000000000001'::uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_staff_profiles_email ON public.staff_profiles (email);
CREATE INDEX IF NOT EXISTS idx_staff_profiles_role ON public.staff_profiles (role);
CREATE INDEX IF NOT EXISTS idx_staff_profiles_is_active ON public.staff_profiles (is_active);

CREATE OR REPLACE FUNCTION public.staff_profiles_touch_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_staff_profiles_updated_at ON public.staff_profiles;
CREATE TRIGGER trg_staff_profiles_updated_at
  BEFORE UPDATE ON public.staff_profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.staff_profiles_touch_updated_at();

-- -----------------------------------------------------------------------------
-- Helpers RLS (après création de la table)
-- -----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.is_back_office_user()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.staff_profiles sp
    WHERE sp.id = auth.uid()
      AND sp.is_active = true
      AND sp.role IN (
        'super_admin',
        'admin',
        'manager',
        'accountant',
        'assistant',
        'viewer'
      )
  );
$$;

CREATE OR REPLACE FUNCTION public.is_user_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.staff_profiles sp
    WHERE sp.id = auth.uid()
      AND sp.is_active = true
      AND sp.role IN ('super_admin', 'admin')
  );
$$;

CREATE OR REPLACE FUNCTION public.is_staff()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.is_back_office_user();
$$;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.is_user_admin();
$$;

-- Organisation par défaut pour le personnel back-office (templates, documents)
CREATE OR REPLACE FUNCTION public.current_profile_org_id()
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(
    (
      SELECT sp.organization_id
      FROM public.staff_profiles sp
      WHERE sp.id = auth.uid()
        AND sp.is_active = true
    ),
    '00000000-0000-4000-8000-000000000001'::uuid
  );
$$;

-- -----------------------------------------------------------------------------
-- RLS
-- -----------------------------------------------------------------------------

ALTER TABLE public.staff_profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS staff_profiles_select_own ON public.staff_profiles;
CREATE POLICY staff_profiles_select_own ON public.staff_profiles
  FOR SELECT
  TO authenticated
  USING (id = auth.uid());

DROP POLICY IF EXISTS staff_profiles_select_admin ON public.staff_profiles;
CREATE POLICY staff_profiles_select_admin ON public.staff_profiles
  FOR SELECT
  TO authenticated
  USING (public.is_user_admin());

DROP POLICY IF EXISTS staff_profiles_update_admin ON public.staff_profiles;
CREATE POLICY staff_profiles_update_admin ON public.staff_profiles
  FOR UPDATE
  TO authenticated
  USING (public.is_user_admin())
  WITH CHECK (public.is_user_admin());

GRANT SELECT ON public.staff_profiles TO authenticated;
GRANT ALL ON public.staff_profiles TO service_role;

-- -----------------------------------------------------------------------------
-- Lier le premier super admin (après création dans Auth)
-- -----------------------------------------------------------------------------
INSERT INTO public.staff_profiles (id, first_name, last_name, email, role, is_active, organization_id)
SELECT u.id, 'Admin', 'CCME', u.email, 'super_admin', true, '00000000-0000-4000-8000-000000000001'::uuid
FROM auth.users u
WHERE lower(u.email) = lower('frikele@gmail.com')
ON CONFLICT (id) DO UPDATE SET
  first_name = EXCLUDED.first_name,
  last_name = EXCLUDED.last_name,
  email = EXCLUDED.email,
  role = EXCLUDED.role,
  is_active = true,
  organization_id = '00000000-0000-4000-8000-000000000001'::uuid,
  updated_at = now();

NOTIFY pgrst, 'reload schema';
