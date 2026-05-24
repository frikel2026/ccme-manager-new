-- =============================================================================
-- CCME Manager — FIX SIMPLE : document_templates uniquement (sans vues)
-- Idempotent — safe to re-run.
-- Supabase SQL Editor → coller tout le fichier → Run
-- ou : npm run db:simple-templates-fix
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- staff_profiles (back-office)
CREATE TABLE IF NOT EXISTS public.staff_profiles (
  id uuid PRIMARY KEY REFERENCES auth.users (id) ON DELETE CASCADE,
  first_name text NOT NULL DEFAULT '',
  last_name text NOT NULL DEFAULT '',
  email text NOT NULL,
  role text NOT NULL DEFAULT 'viewer',
  is_active boolean NOT NULL DEFAULT true,
  organization_id uuid NOT NULL DEFAULT '00000000-0000-4000-8000-000000000001'::uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.staff_profiles ADD COLUMN IF NOT EXISTS organization_id uuid;
UPDATE public.staff_profiles
SET organization_id = '00000000-0000-4000-8000-000000000001'::uuid
WHERE organization_id IS NULL;

CREATE OR REPLACE FUNCTION public.is_back_office_user()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.staff_profiles sp
    WHERE sp.id = auth.uid() AND sp.is_active = true
  );
$$;

CREATE OR REPLACE FUNCTION public.is_user_admin()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.staff_profiles sp
    WHERE sp.id = auth.uid() AND sp.is_active = true
      AND sp.role IN ('super_admin', 'admin')
  );
$$;

-- document_templates (table unique pour /admin/templates et parcours création)
CREATE TABLE IF NOT EXISTS public.document_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL DEFAULT '00000000-0000-4000-8000-000000000001'::uuid,
  slug text NOT NULL,
  file_name text NOT NULL,
  title text NOT NULL,
  mime_type text NOT NULL DEFAULT 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  file_extension text NOT NULL DEFAULT 'docx',
  file_data bytea,
  file_sha256 text,
  operation_type text NOT NULL DEFAULT 'constitution',
  document_type text NOT NULL DEFAULT 'autre',
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.document_templates ADD COLUMN IF NOT EXISTS organization_id uuid;
ALTER TABLE public.document_templates ADD COLUMN IF NOT EXISTS slug text;
ALTER TABLE public.document_templates ADD COLUMN IF NOT EXISTS file_name text;
ALTER TABLE public.document_templates ADD COLUMN IF NOT EXISTS title text;
ALTER TABLE public.document_templates ADD COLUMN IF NOT EXISTS mime_type text;
ALTER TABLE public.document_templates ADD COLUMN IF NOT EXISTS file_extension text;
ALTER TABLE public.document_templates ADD COLUMN IF NOT EXISTS file_data bytea;
ALTER TABLE public.document_templates ADD COLUMN IF NOT EXISTS file_sha256 text;
ALTER TABLE public.document_templates ADD COLUMN IF NOT EXISTS operation_type text;
ALTER TABLE public.document_templates ADD COLUMN IF NOT EXISTS document_type text;
ALTER TABLE public.document_templates ADD COLUMN IF NOT EXISTS metadata jsonb;
ALTER TABLE public.document_templates ADD COLUMN IF NOT EXISTS created_at timestamptz;
ALTER TABLE public.document_templates ADD COLUMN IF NOT EXISTS updated_at timestamptz;

UPDATE public.document_templates SET metadata = '{}'::jsonb WHERE metadata IS NULL;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'document_templates'
      AND column_name = 'file_size_bytes'
  ) THEN
    ALTER TABLE public.document_templates
      ADD COLUMN file_size_bytes integer GENERATED ALWAYS AS (
        CASE WHEN file_data IS NULL THEN 0 ELSE octet_length(file_data) END
      ) STORED;
  END IF;
END $$;

ALTER TABLE public.document_templates DROP CONSTRAINT IF EXISTS uq_document_templates_org_slug;
ALTER TABLE public.document_templates
  ADD CONSTRAINT uq_document_templates_org_slug UNIQUE (organization_id, slug);

CREATE OR REPLACE FUNCTION public.document_templates_touch_updated_at()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at := now(); RETURN NEW; END; $$;

DROP TRIGGER IF EXISTS trg_document_templates_updated_at ON public.document_templates;
CREATE TRIGGER trg_document_templates_updated_at
  BEFORE UPDATE ON public.document_templates
  FOR EACH ROW EXECUTE FUNCTION public.document_templates_touch_updated_at();

-- RLS
ALTER TABLE public.staff_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.document_templates ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS staff_profiles_select_own ON public.staff_profiles;
CREATE POLICY staff_profiles_select_own ON public.staff_profiles
  FOR SELECT TO authenticated USING (id = auth.uid());

DROP POLICY IF EXISTS document_templates_select_staff ON public.document_templates;
CREATE POLICY document_templates_select_staff ON public.document_templates
  FOR SELECT TO authenticated USING (public.is_back_office_user());

DROP POLICY IF EXISTS document_templates_write_admin ON public.document_templates;
CREATE POLICY document_templates_write_admin ON public.document_templates
  FOR ALL TO authenticated
  USING (public.is_user_admin()) WITH CHECK (public.is_user_admin());

GRANT SELECT ON public.staff_profiles TO authenticated;
GRANT ALL ON public.staff_profiles TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.document_templates TO authenticated;
GRANT ALL ON public.document_templates TO service_role;

-- Supprimer les vues obsolètes (plus utilisées par l'app)
DROP VIEW IF EXISTS public.document_templates_list;
DROP VIEW IF EXISTS public.generated_documents_list;
DROP VIEW IF EXISTS public.template_variables;

NOTIFY pgrst, 'reload schema';
