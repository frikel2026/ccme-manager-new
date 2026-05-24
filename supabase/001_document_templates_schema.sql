-- =============================================================================
-- CCME Manager — Schéma Supabase : templates DOCX, variables, documents générés
-- Exécuter dans : Supabase Dashboard → SQL Editor (fichier ENTIER, du début à la fin)
-- Prérequis : projet Supabase avec Auth activé
--
-- ⚠️  Connexion admin / back-office : utilisez 002_staff_profiles.sql (pas ce fichier).
--     Ce fichier crée document_templates (modèles DOCX), pas staff_profiles.
--     Données de test : exécuter ensuite 001_document_templates_seed.sql (optionnel)
-- =============================================================================

-- Extensions
CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS citext;

-- Constante taille max (5 Mo)
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_namespace WHERE nspname = 'ccme') THEN
    CREATE SCHEMA ccme;
  END IF;
END $$;

GRANT USAGE ON SCHEMA ccme TO postgres, authenticated, service_role;

-- -----------------------------------------------------------------------------
-- 1. TYPES & FONCTIONS UTILITAIRES
-- -----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION ccme.max_file_bytes()
RETURNS integer
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT 5242880; -- 5 * 1024 * 1024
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

-- Rôles applicatifs (profiles.role)
CREATE OR REPLACE FUNCTION public.is_staff()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles p
    WHERE p.id = auth.uid()
      AND p.role IN ('admin', 'staff')
      AND p.is_active = true
  );
$$;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles p
    WHERE p.id = auth.uid()
      AND p.role = 'admin'
      AND p.is_active = true
  );
$$;

CREATE OR REPLACE FUNCTION public.current_profile_org_id()
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT p.organization_id FROM public.profiles p WHERE p.id = auth.uid();
$$;

-- -----------------------------------------------------------------------------
-- 2. PROFILS CLIENTS (lien auth.users) — back-office : voir 002_staff_profiles.sql
-- -----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users (id) ON DELETE CASCADE,
  organization_id uuid NOT NULL DEFAULT gen_random_uuid(),
  email citext,
  full_name text,
  role text NOT NULL DEFAULT 'client'
    CHECK (role IN ('admin', 'staff', 'client')),
  is_active boolean NOT NULL DEFAULT true,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_profiles_organization_id ON public.profiles (organization_id);
CREATE INDEX IF NOT EXISTS idx_profiles_role ON public.profiles (role);
CREATE INDEX IF NOT EXISTS idx_profiles_metadata_gin ON public.profiles USING gin (metadata jsonb_path_ops);

DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;
CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION ccme.touch_updated_at();

-- Auto-création profil client à l'inscription
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, role)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data ->> 'full_name', split_part(NEW.email, '@', 1)),
    COALESCE(NEW.raw_user_meta_data ->> 'role', 'client')
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- -----------------------------------------------------------------------------
-- 3. TEMPLATES DE DOCUMENTS (.docx en BYTEA)
-- -----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.document_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL,
  slug text NOT NULL,
  file_name text NOT NULL,
  title text NOT NULL,
  mime_type text NOT NULL DEFAULT 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  file_extension text NOT NULL DEFAULT 'docx'
    CHECK (file_extension IN ('doc', 'docx')),
  file_data bytea,
  file_size_bytes integer GENERATED ALWAYS AS (
    CASE WHEN file_data IS NULL THEN 0 ELSE octet_length(file_data) END
  ) STORED,
  file_sha256 text,
  operation_type text NOT NULL,
  document_type text NOT NULL,
  document_sub_type text,
  requirement_status text,
  legal_forms text[] NOT NULL DEFAULT '{}',
  status text NOT NULL DEFAULT 'active'
    CHECK (status IN ('active', 'to_review', 'archived')),
  version integer NOT NULL DEFAULT 1,
  notes text,
  condition_text text,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  is_deleted boolean NOT NULL DEFAULT false,
  created_by uuid REFERENCES public.profiles (id) ON DELETE SET NULL,
  updated_by uuid REFERENCES public.profiles (id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_document_templates_org_slug UNIQUE (organization_id, slug),
  CONSTRAINT chk_document_templates_file_size CHECK (
    file_data IS NULL OR octet_length(file_data) <= ccme.max_file_bytes()
  )
);

CREATE INDEX IF NOT EXISTS idx_document_templates_org ON public.document_templates (organization_id);
CREATE INDEX IF NOT EXISTS idx_document_templates_status ON public.document_templates (status) WHERE NOT is_deleted;
CREATE INDEX IF NOT EXISTS idx_document_templates_document_type ON public.document_templates (document_type);
CREATE INDEX IF NOT EXISTS idx_document_templates_operation_type ON public.document_templates (operation_type);
CREATE INDEX IF NOT EXISTS idx_document_templates_legal_forms_gin ON public.document_templates USING gin (legal_forms);
CREATE INDEX IF NOT EXISTS idx_document_templates_metadata_gin ON public.document_templates USING gin (metadata jsonb_path_ops);
CREATE INDEX IF NOT EXISTS idx_document_templates_active_list ON public.document_templates (organization_id, updated_at DESC)
  WHERE NOT is_deleted AND status = 'active';

DROP TRIGGER IF EXISTS trg_document_templates_updated_at ON public.document_templates;
CREATE TRIGGER trg_document_templates_updated_at
  BEFORE UPDATE ON public.document_templates
  FOR EACH ROW EXECUTE FUNCTION ccme.touch_updated_at();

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

DROP TRIGGER IF EXISTS trg_document_templates_file_check ON public.document_templates;
CREATE TRIGGER trg_document_templates_file_check
  BEFORE INSERT OR UPDATE OF file_data ON public.document_templates
  FOR EACH ROW EXECUTE FUNCTION ccme.validate_template_file_data();

-- -----------------------------------------------------------------------------
-- 4. DÉFINITIONS DE VARIABLES (par template)
-- -----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.template_variable_definitions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  template_id uuid NOT NULL REFERENCES public.document_templates (id) ON DELETE CASCADE,
  variable_key text NOT NULL,
  label text NOT NULL,
  description text,
  data_type text NOT NULL DEFAULT 'string'
    CHECK (data_type IN ('string', 'number', 'date', 'boolean', 'text')),
  is_required boolean NOT NULL DEFAULT false,
  example_value text,
  default_value jsonb,
  validation_rules jsonb NOT NULL DEFAULT '{}'::jsonb,
  sort_order integer NOT NULL DEFAULT 0,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_template_variable_key UNIQUE (template_id, variable_key),
  CONSTRAINT chk_variable_key_format CHECK (variable_key ~ '^[a-z][a-z0-9_]{1,63}$')
);

CREATE INDEX IF NOT EXISTS idx_template_variables_template_id ON public.template_variable_definitions (template_id);
CREATE INDEX IF NOT EXISTS idx_template_variables_key ON public.template_variable_definitions (variable_key);
CREATE INDEX IF NOT EXISTS idx_template_variables_validation_gin ON public.template_variable_definitions USING gin (validation_rules jsonb_path_ops);

DROP TRIGGER IF EXISTS trg_template_variables_updated_at ON public.template_variable_definitions;
CREATE TRIGGER trg_template_variables_updated_at
  BEFORE UPDATE ON public.template_variable_definitions
  FOR EACH ROW EXECUTE FUNCTION ccme.touch_updated_at();

-- Catalogue global optionnel (réutilisable entre templates)
CREATE TABLE IF NOT EXISTS public.variable_catalog (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL,
  variable_key text NOT NULL,
  label text NOT NULL,
  description text,
  data_type text NOT NULL DEFAULT 'string',
  example_value text,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_variable_catalog_org_key UNIQUE (organization_id, variable_key)
);

CREATE INDEX IF NOT EXISTS idx_variable_catalog_org ON public.variable_catalog (organization_id);

-- -----------------------------------------------------------------------------
-- 5. HISTORIQUE DES DOCUMENTS GÉNÉRÉS + SNAPSHOT VARIABLES (JSONB)
-- -----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.generated_documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL,
  template_id uuid NOT NULL REFERENCES public.document_templates (id) ON DELETE RESTRICT,
  template_version integer NOT NULL,
  dossier_ref text,
  legal_form text,
  output_file_name text NOT NULL,
  output_mime_type text NOT NULL DEFAULT 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  output_data bytea,
  output_size_bytes integer GENERATED ALWAYS AS (
    CASE WHEN output_data IS NULL THEN 0 ELSE octet_length(output_data) END
  ) STORED,
  output_sha256 text,
  variables_snapshot jsonb NOT NULL DEFAULT '{}'::jsonb,
  variables_hash text,
  generation_status text NOT NULL DEFAULT 'success'
    CHECK (generation_status IN ('pending', 'success', 'failed')),
  error_message text,
  generation_duration_ms integer,
  requested_by uuid REFERENCES public.profiles (id) ON DELETE SET NULL,
  client_profile_id uuid REFERENCES public.profiles (id) ON DELETE SET NULL,
  source_context jsonb NOT NULL DEFAULT '{}'::jsonb,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT chk_generated_documents_output_size CHECK (
    output_data IS NULL OR octet_length(output_data) <= ccme.max_file_bytes()
  )
);

CREATE INDEX IF NOT EXISTS idx_generated_documents_org_created ON public.generated_documents (organization_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_generated_documents_template_id ON public.generated_documents (template_id);
CREATE INDEX IF NOT EXISTS idx_generated_documents_dossier_ref ON public.generated_documents (dossier_ref);
CREATE INDEX IF NOT EXISTS idx_generated_documents_status ON public.generated_documents (generation_status);
CREATE INDEX IF NOT EXISTS idx_generated_documents_requested_by ON public.generated_documents (requested_by);
CREATE INDEX IF NOT EXISTS idx_generated_documents_variables_gin ON public.generated_documents USING gin (variables_snapshot jsonb_path_ops);
CREATE INDEX IF NOT EXISTS idx_generated_documents_variables_hash ON public.generated_documents (variables_hash);
CREATE INDEX IF NOT EXISTS idx_generated_documents_metadata_gin ON public.generated_documents USING gin (metadata jsonb_path_ops);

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
-- 6. AUDIT TRAIL COMPLET
-- -----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.audit_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid,
  schema_name text NOT NULL DEFAULT 'public',
  table_name text NOT NULL,
  record_id uuid,
  action text NOT NULL CHECK (action IN ('INSERT', 'UPDATE', 'DELETE')),
  actor_id uuid,
  old_data jsonb,
  new_data jsonb,
  changed_fields text[],
  request_id text,
  ip_address inet,
  user_agent text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_audit_log_org_created ON public.audit_log (organization_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_log_table_record ON public.audit_log (table_name, record_id);
CREATE INDEX IF NOT EXISTS idx_audit_log_actor ON public.audit_log (actor_id);
CREATE INDEX IF NOT EXISTS idx_audit_log_action ON public.audit_log (action);
CREATE INDEX IF NOT EXISTS idx_audit_log_new_data_gin ON public.audit_log USING gin (new_data jsonb_path_ops);
CREATE INDEX IF NOT EXISTS idx_audit_log_old_data_gin ON public.audit_log USING gin (old_data jsonb_path_ops);

CREATE OR REPLACE FUNCTION ccme.audit_trigger_fn()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_org_id uuid;
  v_old jsonb;
  v_new jsonb;
  v_changed text[];
  v_record_id uuid;
BEGIN
  IF TG_OP = 'DELETE' THEN
    v_old := to_jsonb(OLD);
    v_new := NULL;
    v_record_id := (v_old ->> 'id')::uuid;
    v_org_id := NULLIF(v_old ->> 'organization_id', '')::uuid;
  ELSIF TG_OP = 'UPDATE' THEN
    v_old := to_jsonb(OLD);
    v_new := to_jsonb(NEW);
    v_record_id := NEW.id;
    v_org_id := COALESCE(NEW.organization_id, OLD.organization_id);
    SELECT COALESCE(array_agg(key), '{}')
    INTO v_changed
    FROM jsonb_each(v_new) AS n(key, value)
    WHERE v_old -> key IS DISTINCT FROM n.value
      AND key NOT IN ('updated_at', 'file_data', 'output_data');
  ELSE
    v_old := NULL;
    v_new := to_jsonb(NEW);
    v_record_id := NEW.id;
    v_org_id := NEW.organization_id;
  END IF;

  INSERT INTO public.audit_log (
    organization_id,
    table_name,
    record_id,
    action,
    actor_id,
    old_data,
    new_data,
    changed_fields
  ) VALUES (
    v_org_id,
    TG_TABLE_NAME,
    v_record_id,
    TG_OP,
    auth.uid(),
    v_old,
    v_new,
    v_changed
  );

  IF TG_OP = 'DELETE' THEN
    RETURN OLD;
  END IF;
  RETURN NEW;
END;
$$;

-- Triggers audit (exclut file_data/output_data du diff pour limiter la taille des logs)
DO $$
DECLARE
  t text;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'profiles',
    'document_templates',
    'template_variable_definitions',
    'variable_catalog',
    'generated_documents'
  ]
  LOOP
    IF EXISTS (
      SELECT 1
      FROM pg_class c
      JOIN pg_namespace n ON n.oid = c.relnamespace
      WHERE n.nspname = 'public'
        AND c.relname = t
        AND c.relkind = 'r'
    ) THEN
      EXECUTE format('DROP TRIGGER IF EXISTS trg_audit_%I ON public.%I', t, t);
      EXECUTE format(
        'CREATE TRIGGER trg_audit_%I
         AFTER INSERT OR UPDATE OR DELETE ON public.%I
         FOR EACH ROW EXECUTE FUNCTION ccme.audit_trigger_fn()',
        t, t
      );
    END IF;
  END LOOP;
END $$;

-- -----------------------------------------------------------------------------
-- 7. ROW LEVEL SECURITY
-- -----------------------------------------------------------------------------

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.document_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.template_variable_definitions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.variable_catalog ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.generated_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_log ENABLE ROW LEVEL SECURITY;

-- profiles (clients)
DROP POLICY IF EXISTS profiles_select_own ON public.profiles;
CREATE POLICY profiles_select_own ON public.profiles
  FOR SELECT TO authenticated
  USING (id = auth.uid() OR public.is_staff());

DROP POLICY IF EXISTS profiles_update_own ON public.profiles;
CREATE POLICY profiles_update_own ON public.profiles
  FOR UPDATE TO authenticated
  USING (id = auth.uid() OR public.is_admin())
  WITH CHECK (id = auth.uid() OR public.is_admin());

-- document_templates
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

-- template_variable_definitions (via template org)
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

-- variable_catalog
DROP POLICY IF EXISTS variable_catalog_select ON public.variable_catalog;
CREATE POLICY variable_catalog_select ON public.variable_catalog
  FOR SELECT TO authenticated
  USING (organization_id = public.current_profile_org_id());

DROP POLICY IF EXISTS variable_catalog_write_staff ON public.variable_catalog;
CREATE POLICY variable_catalog_write_staff ON public.variable_catalog
  FOR ALL TO authenticated
  USING (public.is_staff() AND organization_id = public.current_profile_org_id())
  WITH CHECK (public.is_staff() AND organization_id = public.current_profile_org_id());

-- generated_documents
DROP POLICY IF EXISTS generated_docs_select ON public.generated_documents;
CREATE POLICY generated_docs_select ON public.generated_documents
  FOR SELECT TO authenticated
  USING (
    organization_id = public.current_profile_org_id()
    AND (
      public.is_staff()
      OR client_profile_id = auth.uid()
      OR requested_by = auth.uid()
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

-- audit_log : lecture staff/admin uniquement
DROP POLICY IF EXISTS audit_log_select_staff ON public.audit_log;
CREATE POLICY audit_log_select_staff ON public.audit_log
  FOR SELECT TO authenticated
  USING (
    public.is_staff()
    AND (organization_id IS NULL OR organization_id = public.current_profile_org_id())
  );

-- Pas de policy INSERT/UPDATE/DELETE sur audit_log (rempli par trigger SECURITY DEFINER)

-- -----------------------------------------------------------------------------
-- 8. VUES UTILES (sans BYTEA — listes légères)
-- -----------------------------------------------------------------------------

CREATE OR REPLACE VIEW public.document_templates_list AS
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

CREATE OR REPLACE VIEW public.generated_documents_list AS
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

GRANT SELECT ON public.document_templates_list TO authenticated;
GRANT SELECT ON public.generated_documents_list TO authenticated;

NOTIFY pgrst, 'reload schema';

-- Données de test : exécuter séparément supabase/001_document_templates_seed.sql

-- =============================================================================
-- FIN — Vérifications rapides
-- =============================================================================
-- SELECT tablename, rowsecurity FROM pg_tables WHERE schemaname = 'public' AND tablename LIKE '%document%' OR tablename = 'audit_log';
-- SELECT slug, file_size_bytes, status FROM document_templates_list;
-- SELECT dossier_ref, generation_status, variables_snapshot->>'denomination_sociale' FROM generated_documents_list;
