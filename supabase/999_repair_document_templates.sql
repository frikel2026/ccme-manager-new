-- =============================================================================
-- CCME Manager — RÉPARATION IDEMPOTENTE : staff_profiles + modèles documentaires
-- Exécuter dans Supabase SQL Editor (fichier ENTIER) ou : npm run db:repair-templates
-- Safe to re-run multiple times.
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS citext;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_namespace WHERE nspname = 'ccme') THEN
    CREATE SCHEMA ccme;
  END IF;
END $$;

GRANT USAGE ON SCHEMA ccme TO postgres, authenticated, service_role;

-- -----------------------------------------------------------------------------
-- Helpers ccme
-- -----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION ccme.max_file_bytes()
RETURNS integer
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT 5242880;
$$;

CREATE OR REPLACE FUNCTION ccme.enforce_bytea_max(p_data bytea, p_label text DEFAULT 'file')
RETURNS void
LANGUAGE plpgsql
IMMUTABLE
AS $$
BEGIN
  IF p_data IS NOT NULL AND octet_length(p_data) > ccme.max_file_bytes() THEN
    RAISE EXCEPTION '% exceeds maximum size of 5 MB (got % bytes)', p_label, octet_length(p_data)
      USING ERRCODE = '22000';
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION ccme.touch_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

-- -----------------------------------------------------------------------------
-- staff_profiles (back-office) + organization_id
-- -----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.staff_profiles (
  id uuid PRIMARY KEY REFERENCES auth.users (id) ON DELETE CASCADE,
  first_name text NOT NULL DEFAULT '',
  last_name text NOT NULL DEFAULT '',
  email text NOT NULL,
  role text NOT NULL DEFAULT 'viewer',
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.staff_profiles ADD COLUMN IF NOT EXISTS organization_id uuid;

UPDATE public.staff_profiles
SET organization_id = '00000000-0000-4000-8000-000000000001'::uuid
WHERE organization_id IS NULL;

ALTER TABLE public.staff_profiles
  ALTER COLUMN organization_id SET DEFAULT '00000000-0000-4000-8000-000000000001'::uuid;

ALTER TABLE public.staff_profiles
  ALTER COLUMN organization_id SET NOT NULL;

-- Normalize role constraint (drop/recreate if needed)
ALTER TABLE public.staff_profiles DROP CONSTRAINT IF EXISTS staff_profiles_role_check;
ALTER TABLE public.staff_profiles
  ADD CONSTRAINT staff_profiles_role_check
  CHECK (role IN (
    'super_admin', 'admin', 'manager', 'accountant', 'assistant', 'viewer'
  ));

CREATE UNIQUE INDEX IF NOT EXISTS idx_staff_profiles_email_lower
  ON public.staff_profiles (lower(email));

CREATE INDEX IF NOT EXISTS idx_staff_profiles_org
  ON public.staff_profiles (organization_id);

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

-- Auth helpers (staff_profiles only)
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
        'super_admin', 'admin', 'manager', 'accountant', 'assistant', 'viewer'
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

-- Super admin seed
INSERT INTO public.staff_profiles (
  id, first_name, last_name, email, role, is_active, organization_id
)
SELECT
  u.id,
  'Admin',
  'CCME',
  lower(u.email),
  'super_admin',
  true,
  '00000000-0000-4000-8000-000000000001'::uuid
FROM auth.users u
WHERE lower(u.email) = lower('frikele@gmail.com')
ON CONFLICT (id) DO UPDATE SET
  first_name = EXCLUDED.first_name,
  last_name = EXCLUDED.last_name,
  email = EXCLUDED.email,
  role = 'super_admin',
  is_active = true,
  organization_id = '00000000-0000-4000-8000-000000000001'::uuid,
  updated_at = now();

-- -----------------------------------------------------------------------------
-- document_templates (BYTEA upload — not Storage)
-- -----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.document_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL,
  slug text NOT NULL,
  file_name text NOT NULL,
  title text NOT NULL,
  mime_type text NOT NULL DEFAULT 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  file_extension text NOT NULL DEFAULT 'docx',
  file_data bytea,
  file_sha256 text,
  operation_type text NOT NULL DEFAULT 'constitution',
  document_type text NOT NULL DEFAULT 'autre',
  document_sub_type text,
  requirement_status text,
  legal_forms text[] NOT NULL DEFAULT '{}',
  status text NOT NULL DEFAULT 'active',
  version integer NOT NULL DEFAULT 1,
  notes text,
  condition_text text,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  is_deleted boolean NOT NULL DEFAULT false,
  created_by uuid,
  updated_by uuid,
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
ALTER TABLE public.document_templates ADD COLUMN IF NOT EXISTS document_sub_type text;
ALTER TABLE public.document_templates ADD COLUMN IF NOT EXISTS requirement_status text;
ALTER TABLE public.document_templates ADD COLUMN IF NOT EXISTS legal_forms text[];
ALTER TABLE public.document_templates ADD COLUMN IF NOT EXISTS status text;
ALTER TABLE public.document_templates ADD COLUMN IF NOT EXISTS version integer;
ALTER TABLE public.document_templates ADD COLUMN IF NOT EXISTS notes text;
ALTER TABLE public.document_templates ADD COLUMN IF NOT EXISTS condition_text text;
ALTER TABLE public.document_templates ADD COLUMN IF NOT EXISTS metadata jsonb;
ALTER TABLE public.document_templates ADD COLUMN IF NOT EXISTS is_deleted boolean;
ALTER TABLE public.document_templates ADD COLUMN IF NOT EXISTS created_by uuid;
ALTER TABLE public.document_templates ADD COLUMN IF NOT EXISTS updated_by uuid;
ALTER TABLE public.document_templates ADD COLUMN IF NOT EXISTS created_at timestamptz;
ALTER TABLE public.document_templates ADD COLUMN IF NOT EXISTS updated_at timestamptz;

-- Generated column file_size_bytes (idempotent)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'document_templates'
      AND column_name = 'file_size_bytes'
  ) THEN
    ALTER TABLE public.document_templates
      ADD COLUMN file_size_bytes integer GENERATED ALWAYS AS (
        CASE WHEN file_data IS NULL THEN 0 ELSE octet_length(file_data) END
      ) STORED;
  END IF;
END $$;

ALTER TABLE public.document_templates DROP CONSTRAINT IF EXISTS document_templates_file_extension_check;
ALTER TABLE public.document_templates
  ADD CONSTRAINT document_templates_file_extension_check
  CHECK (file_extension IN ('doc', 'docx'));

ALTER TABLE public.document_templates DROP CONSTRAINT IF EXISTS document_templates_status_check;
ALTER TABLE public.document_templates
  ADD CONSTRAINT document_templates_status_check
  CHECK (status IN ('active', 'to_review', 'archived'));

ALTER TABLE public.document_templates DROP CONSTRAINT IF EXISTS uq_document_templates_org_slug;
ALTER TABLE public.document_templates
  ADD CONSTRAINT uq_document_templates_org_slug UNIQUE (organization_id, slug);

ALTER TABLE public.document_templates DROP CONSTRAINT IF EXISTS chk_document_templates_file_size;
ALTER TABLE public.document_templates
  ADD CONSTRAINT chk_document_templates_file_size CHECK (
    file_data IS NULL OR octet_length(file_data) <= ccme.max_file_bytes()
  );

-- Nettoyer références orphelines avant FK staff_profiles
UPDATE public.document_templates SET created_by = NULL
WHERE created_by IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM public.staff_profiles sp WHERE sp.id = document_templates.created_by);

UPDATE public.document_templates SET updated_by = NULL
WHERE updated_by IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM public.staff_profiles sp WHERE sp.id = document_templates.updated_by);

-- Repoint FKs from profiles -> staff_profiles
ALTER TABLE public.document_templates DROP CONSTRAINT IF EXISTS document_templates_created_by_fkey;
ALTER TABLE public.document_templates DROP CONSTRAINT IF EXISTS document_templates_updated_by_fkey;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'document_templates_created_by_fkey'
  ) THEN
    ALTER TABLE public.document_templates
      ADD CONSTRAINT document_templates_created_by_fkey
      FOREIGN KEY (created_by) REFERENCES public.staff_profiles (id) ON DELETE SET NULL;
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'document_templates_updated_by_fkey'
  ) THEN
    ALTER TABLE public.document_templates
      ADD CONSTRAINT document_templates_updated_by_fkey
      FOREIGN KEY (updated_by) REFERENCES public.staff_profiles (id) ON DELETE SET NULL;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_document_templates_org ON public.document_templates (organization_id);
CREATE INDEX IF NOT EXISTS idx_document_templates_status ON public.document_templates (status) WHERE NOT is_deleted;
CREATE INDEX IF NOT EXISTS idx_document_templates_document_type ON public.document_templates (document_type);
CREATE INDEX IF NOT EXISTS idx_document_templates_operation_type ON public.document_templates (operation_type);

CREATE OR REPLACE FUNCTION ccme.validate_template_file_data()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  PERFORM ccme.enforce_bytea_max(NEW.file_data, 'document_templates.file_data');
  IF NEW.file_data IS NOT NULL THEN
    NEW.file_sha256 := encode(digest(NEW.file_data, 'sha256'), 'hex');
  ELSE
    NEW.file_sha256 := NULL;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_document_templates_updated_at ON public.document_templates;
CREATE TRIGGER trg_document_templates_updated_at
  BEFORE UPDATE ON public.document_templates
  FOR EACH ROW EXECUTE FUNCTION ccme.touch_updated_at();

DROP TRIGGER IF EXISTS trg_document_templates_file_check ON public.document_templates;
CREATE TRIGGER trg_document_templates_file_check
  BEFORE INSERT OR UPDATE OF file_data ON public.document_templates
  FOR EACH ROW EXECUTE FUNCTION ccme.validate_template_file_data();

-- -----------------------------------------------------------------------------
-- template_variable_definitions (+ alias view template_variables)
-- -----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.template_variable_definitions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  template_id uuid NOT NULL,
  variable_key text NOT NULL,
  label text NOT NULL,
  description text,
  data_type text NOT NULL DEFAULT 'string',
  is_required boolean NOT NULL DEFAULT false,
  example_value text,
  default_value jsonb,
  validation_rules jsonb NOT NULL DEFAULT '{}'::jsonb,
  sort_order integer NOT NULL DEFAULT 0,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.template_variable_definitions ADD COLUMN IF NOT EXISTS template_id uuid;
ALTER TABLE public.template_variable_definitions ADD COLUMN IF NOT EXISTS variable_key text;
ALTER TABLE public.template_variable_definitions ADD COLUMN IF NOT EXISTS label text;
ALTER TABLE public.template_variable_definitions ADD COLUMN IF NOT EXISTS description text;
ALTER TABLE public.template_variable_definitions ADD COLUMN IF NOT EXISTS data_type text;
ALTER TABLE public.template_variable_definitions ADD COLUMN IF NOT EXISTS is_required boolean;
ALTER TABLE public.template_variable_definitions ADD COLUMN IF NOT EXISTS example_value text;
ALTER TABLE public.template_variable_definitions ADD COLUMN IF NOT EXISTS default_value jsonb;
ALTER TABLE public.template_variable_definitions ADD COLUMN IF NOT EXISTS validation_rules jsonb;
ALTER TABLE public.template_variable_definitions ADD COLUMN IF NOT EXISTS sort_order integer;
ALTER TABLE public.template_variable_definitions ADD COLUMN IF NOT EXISTS metadata jsonb;
ALTER TABLE public.template_variable_definitions ADD COLUMN IF NOT EXISTS created_at timestamptz;
ALTER TABLE public.template_variable_definitions ADD COLUMN IF NOT EXISTS updated_at timestamptz;

ALTER TABLE public.template_variable_definitions DROP CONSTRAINT IF EXISTS template_variable_definitions_template_id_fkey;
ALTER TABLE public.template_variable_definitions
  ADD CONSTRAINT template_variable_definitions_template_id_fkey
  FOREIGN KEY (template_id) REFERENCES public.document_templates (id) ON DELETE CASCADE;

ALTER TABLE public.template_variable_definitions DROP CONSTRAINT IF EXISTS uq_template_variable_key;
ALTER TABLE public.template_variable_definitions
  ADD CONSTRAINT uq_template_variable_key UNIQUE (template_id, variable_key);

CREATE INDEX IF NOT EXISTS idx_template_variables_template_id
  ON public.template_variable_definitions (template_id);

DROP TRIGGER IF EXISTS trg_template_variables_updated_at ON public.template_variable_definitions;
CREATE TRIGGER trg_template_variables_updated_at
  BEFORE UPDATE ON public.template_variable_definitions
  FOR EACH ROW EXECUTE FUNCTION ccme.touch_updated_at();

-- -----------------------------------------------------------------------------
-- variable_catalog
-- -----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.variable_catalog (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL,
  variable_key text NOT NULL,
  label text NOT NULL,
  description text,
  data_type text NOT NULL DEFAULT 'string',
  example_value text,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.variable_catalog ADD COLUMN IF NOT EXISTS organization_id uuid;
ALTER TABLE public.variable_catalog ADD COLUMN IF NOT EXISTS variable_key text;
ALTER TABLE public.variable_catalog ADD COLUMN IF NOT EXISTS label text;
ALTER TABLE public.variable_catalog ADD COLUMN IF NOT EXISTS description text;
ALTER TABLE public.variable_catalog ADD COLUMN IF NOT EXISTS data_type text;
ALTER TABLE public.variable_catalog ADD COLUMN IF NOT EXISTS example_value text;
ALTER TABLE public.variable_catalog ADD COLUMN IF NOT EXISTS metadata jsonb;
ALTER TABLE public.variable_catalog ADD COLUMN IF NOT EXISTS created_at timestamptz;

ALTER TABLE public.variable_catalog DROP CONSTRAINT IF EXISTS uq_variable_catalog_org_key;
ALTER TABLE public.variable_catalog
  ADD CONSTRAINT uq_variable_catalog_org_key UNIQUE (organization_id, variable_key);

CREATE INDEX IF NOT EXISTS idx_variable_catalog_org ON public.variable_catalog (organization_id);

-- -----------------------------------------------------------------------------
-- generated_documents
-- -----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.generated_documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL,
  template_id uuid NOT NULL,
  template_version integer NOT NULL DEFAULT 1,
  dossier_ref text,
  legal_form text,
  output_file_name text NOT NULL,
  output_mime_type text NOT NULL DEFAULT 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  output_data bytea,
  output_sha256 text,
  variables_snapshot jsonb NOT NULL DEFAULT '{}'::jsonb,
  variables_hash text,
  generation_status text NOT NULL DEFAULT 'success',
  error_message text,
  generation_duration_ms integer,
  requested_by uuid,
  client_profile_id uuid,
  source_context jsonb NOT NULL DEFAULT '{}'::jsonb,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.generated_documents ADD COLUMN IF NOT EXISTS organization_id uuid;
ALTER TABLE public.generated_documents ADD COLUMN IF NOT EXISTS template_id uuid;
ALTER TABLE public.generated_documents ADD COLUMN IF NOT EXISTS template_version integer;
ALTER TABLE public.generated_documents ADD COLUMN IF NOT EXISTS dossier_ref text;
ALTER TABLE public.generated_documents ADD COLUMN IF NOT EXISTS legal_form text;
ALTER TABLE public.generated_documents ADD COLUMN IF NOT EXISTS output_file_name text;
ALTER TABLE public.generated_documents ADD COLUMN IF NOT EXISTS output_mime_type text;
ALTER TABLE public.generated_documents ADD COLUMN IF NOT EXISTS output_data bytea;
ALTER TABLE public.generated_documents ADD COLUMN IF NOT EXISTS output_sha256 text;
ALTER TABLE public.generated_documents ADD COLUMN IF NOT EXISTS variables_snapshot jsonb;
ALTER TABLE public.generated_documents ADD COLUMN IF NOT EXISTS variables_hash text;
ALTER TABLE public.generated_documents ADD COLUMN IF NOT EXISTS generation_status text;
ALTER TABLE public.generated_documents ADD COLUMN IF NOT EXISTS error_message text;
ALTER TABLE public.generated_documents ADD COLUMN IF NOT EXISTS generation_duration_ms integer;
ALTER TABLE public.generated_documents ADD COLUMN IF NOT EXISTS requested_by uuid;
ALTER TABLE public.generated_documents ADD COLUMN IF NOT EXISTS client_profile_id uuid;
ALTER TABLE public.generated_documents ADD COLUMN IF NOT EXISTS source_context jsonb;
ALTER TABLE public.generated_documents ADD COLUMN IF NOT EXISTS metadata jsonb;
ALTER TABLE public.generated_documents ADD COLUMN IF NOT EXISTS created_at timestamptz;

ALTER TABLE public.generated_documents
  ALTER COLUMN metadata SET DEFAULT '{}'::jsonb;

UPDATE public.generated_documents
SET metadata = '{}'::jsonb
WHERE metadata IS NULL;

ALTER TABLE public.generated_documents
  ALTER COLUMN metadata SET NOT NULL;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'generated_documents'
      AND column_name = 'output_size_bytes'
  ) THEN
    ALTER TABLE public.generated_documents
      ADD COLUMN output_size_bytes integer GENERATED ALWAYS AS (
        CASE WHEN output_data IS NULL THEN 0 ELSE octet_length(output_data) END
      ) STORED;
  END IF;
END $$;

ALTER TABLE public.generated_documents DROP CONSTRAINT IF EXISTS generated_documents_template_id_fkey;
ALTER TABLE public.generated_documents
  ADD CONSTRAINT generated_documents_template_id_fkey
  FOREIGN KEY (template_id) REFERENCES public.document_templates (id) ON DELETE RESTRICT;

ALTER TABLE public.generated_documents DROP CONSTRAINT IF EXISTS generated_documents_generation_status_check;
ALTER TABLE public.generated_documents
  ADD CONSTRAINT generated_documents_generation_status_check
  CHECK (generation_status IN ('pending', 'success', 'failed'));

ALTER TABLE public.generated_documents DROP CONSTRAINT IF EXISTS chk_generated_documents_output_size;
ALTER TABLE public.generated_documents
  ADD CONSTRAINT chk_generated_documents_output_size CHECK (
    output_data IS NULL OR octet_length(output_data) <= ccme.max_file_bytes()
  );

UPDATE public.generated_documents SET requested_by = NULL
WHERE requested_by IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM public.staff_profiles sp WHERE sp.id = generated_documents.requested_by);

UPDATE public.generated_documents SET client_profile_id = NULL
WHERE client_profile_id IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM public.staff_profiles sp WHERE sp.id = generated_documents.client_profile_id);

ALTER TABLE public.generated_documents DROP CONSTRAINT IF EXISTS generated_documents_requested_by_fkey;
ALTER TABLE public.generated_documents DROP CONSTRAINT IF EXISTS generated_documents_client_profile_id_fkey;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'generated_documents_requested_by_fkey') THEN
    ALTER TABLE public.generated_documents
      ADD CONSTRAINT generated_documents_requested_by_fkey
      FOREIGN KEY (requested_by) REFERENCES public.staff_profiles (id) ON DELETE SET NULL;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'generated_documents_client_profile_id_fkey') THEN
    ALTER TABLE public.generated_documents
      ADD CONSTRAINT generated_documents_client_profile_id_fkey
      FOREIGN KEY (client_profile_id) REFERENCES public.staff_profiles (id) ON DELETE SET NULL;
  END IF;
END $$;

CREATE OR REPLACE FUNCTION ccme.validate_generated_output()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  PERFORM ccme.enforce_bytea_max(NEW.output_data, 'generated_documents.output_data');
  IF NEW.output_data IS NOT NULL THEN
    NEW.output_sha256 := encode(digest(NEW.output_data, 'sha256'), 'hex');
  END IF;
  NEW.variables_hash := encode(
    digest(convert_to(COALESCE(NEW.variables_snapshot::text, '{}'), 'UTF8'), 'sha256'),
    'hex'
  );
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_generated_documents_validate ON public.generated_documents;
CREATE TRIGGER trg_generated_documents_validate
  BEFORE INSERT OR UPDATE ON public.generated_documents
  FOR EACH ROW EXECUTE FUNCTION ccme.validate_generated_output();

-- -----------------------------------------------------------------------------
-- RLS
-- -----------------------------------------------------------------------------

ALTER TABLE public.staff_profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS staff_profiles_select_own ON public.staff_profiles;
CREATE POLICY staff_profiles_select_own ON public.staff_profiles
  FOR SELECT TO authenticated
  USING (id = auth.uid());

DROP POLICY IF EXISTS staff_profiles_select_admin ON public.staff_profiles;
CREATE POLICY staff_profiles_select_admin ON public.staff_profiles
  FOR SELECT TO authenticated
  USING (public.is_user_admin());

DROP POLICY IF EXISTS staff_profiles_update_admin ON public.staff_profiles;
CREATE POLICY staff_profiles_update_admin ON public.staff_profiles
  FOR UPDATE TO authenticated
  USING (public.is_user_admin())
  WITH CHECK (public.is_user_admin());

ALTER TABLE public.document_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.template_variable_definitions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.variable_catalog ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.generated_documents ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS templates_select_org ON public.document_templates;
CREATE POLICY templates_select_org ON public.document_templates
  FOR SELECT TO authenticated
  USING (
    NOT is_deleted
    AND organization_id = public.current_profile_org_id()
  );

DROP POLICY IF EXISTS templates_insert_staff ON public.document_templates;
CREATE POLICY templates_insert_staff ON public.document_templates
  FOR INSERT TO authenticated
  WITH CHECK (
    public.is_staff()
    AND organization_id = public.current_profile_org_id()
  );

DROP POLICY IF EXISTS templates_update_staff ON public.document_templates;
CREATE POLICY templates_update_staff ON public.document_templates
  FOR UPDATE TO authenticated
  USING (
    public.is_staff()
    AND organization_id = public.current_profile_org_id()
  )
  WITH CHECK (
    public.is_staff()
    AND organization_id = public.current_profile_org_id()
  );

DROP POLICY IF EXISTS templates_delete_admin ON public.document_templates;
CREATE POLICY templates_delete_admin ON public.document_templates
  FOR DELETE TO authenticated
  USING (
    public.is_admin()
    AND organization_id = public.current_profile_org_id()
  );

DROP POLICY IF EXISTS template_vars_select ON public.template_variable_definitions;
CREATE POLICY template_vars_select ON public.template_variable_definitions
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.document_templates dt
      WHERE dt.id = template_id
        AND dt.organization_id = public.current_profile_org_id()
        AND NOT dt.is_deleted
    )
  );

DROP POLICY IF EXISTS template_vars_write_staff ON public.template_variable_definitions;
CREATE POLICY template_vars_write_staff ON public.template_variable_definitions
  FOR ALL TO authenticated
  USING (
    public.is_staff()
    AND EXISTS (
      SELECT 1 FROM public.document_templates dt
      WHERE dt.id = template_id
        AND dt.organization_id = public.current_profile_org_id()
    )
  )
  WITH CHECK (
    public.is_staff()
    AND EXISTS (
      SELECT 1 FROM public.document_templates dt
      WHERE dt.id = template_id
        AND dt.organization_id = public.current_profile_org_id()
    )
  );

DROP POLICY IF EXISTS variable_catalog_select ON public.variable_catalog;
CREATE POLICY variable_catalog_select ON public.variable_catalog
  FOR SELECT TO authenticated
  USING (organization_id = public.current_profile_org_id());

DROP POLICY IF EXISTS variable_catalog_write_staff ON public.variable_catalog;
CREATE POLICY variable_catalog_write_staff ON public.variable_catalog
  FOR ALL TO authenticated
  USING (public.is_staff() AND organization_id = public.current_profile_org_id())
  WITH CHECK (public.is_staff() AND organization_id = public.current_profile_org_id());

DROP POLICY IF EXISTS generated_docs_select ON public.generated_documents;
CREATE POLICY generated_docs_select ON public.generated_documents
  FOR SELECT TO authenticated
  USING (
    organization_id = public.current_profile_org_id()
    AND (
      public.is_staff()
      OR requested_by = auth.uid()
      OR client_profile_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS generated_docs_insert_staff ON public.generated_documents;
CREATE POLICY generated_docs_insert_staff ON public.generated_documents
  FOR INSERT TO authenticated
  WITH CHECK (
    public.is_staff()
    AND organization_id = public.current_profile_org_id()
  );

DROP POLICY IF EXISTS generated_docs_update_staff ON public.generated_documents;
CREATE POLICY generated_docs_update_staff ON public.generated_documents
  FOR UPDATE TO authenticated
  USING (public.is_staff() AND organization_id = public.current_profile_org_id())
  WITH CHECK (public.is_staff() AND organization_id = public.current_profile_org_id());

-- -----------------------------------------------------------------------------
-- Views (no BYTEA)
-- -----------------------------------------------------------------------------

DROP VIEW IF EXISTS public.template_variables;
DROP VIEW IF EXISTS public.document_templates_list;
DROP VIEW IF EXISTS public.generated_documents_list;

CREATE VIEW public.document_templates_list AS
SELECT
  id,
  organization_id,
  slug,
  file_name,
  title,
  mime_type,
  file_extension,
  file_size_bytes,
  file_sha256,
  operation_type,
  document_type,
  document_sub_type,
  requirement_status,
  legal_forms,
  status,
  version,
  notes,
  condition_text,
  metadata,
  created_at,
  updated_at
FROM public.document_templates
WHERE NOT is_deleted;

CREATE VIEW public.generated_documents_list AS
SELECT
  id,
  organization_id,
  template_id,
  template_version,
  dossier_ref,
  legal_form,
  output_file_name,
  output_mime_type,
  output_size_bytes,
  output_sha256,
  variables_snapshot,
  variables_hash,
  generation_status,
  error_message,
  generation_duration_ms,
  requested_by,
  client_profile_id,
  source_context,
  metadata,
  created_at
FROM public.generated_documents;

CREATE VIEW public.template_variables AS
SELECT * FROM public.template_variable_definitions;

-- -----------------------------------------------------------------------------
-- Grants
-- -----------------------------------------------------------------------------

GRANT SELECT ON public.staff_profiles TO authenticated;
GRANT ALL ON public.staff_profiles TO service_role;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.document_templates TO authenticated;
GRANT ALL ON public.document_templates TO service_role;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.template_variable_definitions TO authenticated;
GRANT ALL ON public.template_variable_definitions TO service_role;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.variable_catalog TO authenticated;
GRANT ALL ON public.variable_catalog TO service_role;

GRANT SELECT, INSERT, UPDATE ON public.generated_documents TO authenticated;
GRANT ALL ON public.generated_documents TO service_role;

GRANT SELECT ON public.document_templates_list TO authenticated, service_role;
GRANT SELECT ON public.generated_documents_list TO authenticated, service_role;
GRANT SELECT ON public.template_variables TO authenticated, service_role;

-- Supprimer trigger Auth obsolète pointant vers public.profiles (si présent)
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

NOTIFY pgrst, 'reload schema';
