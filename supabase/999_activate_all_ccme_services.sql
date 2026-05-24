-- =============================================================================
-- CCME Manager — Activation complète des services
-- Migration idempotente : peut être ré-exécutée sans risque.
--
-- Couvre :
--   - staff_profiles + helpers RLS (back-office)
--   - document_templates + taxonomie juridique
--   - clients, dossiers, dossier_legal_acts, dossier_assignments
--   - obligations_catalog, obligations
--   - documents_repository, coffre_fort_items
--   - invoices, invoice_lines
--   - timesheets, productivity_snapshots
--
-- Mode d'emploi :
--   npm run db:activate-all
--   ou : Supabase Dashboard → SQL Editor → coller ce fichier → Run
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Extensions
-- -----------------------------------------------------------------------------

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- -----------------------------------------------------------------------------
-- staff_profiles (back-office)
-- -----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.staff_profiles (
  id uuid PRIMARY KEY REFERENCES auth.users (id) ON DELETE CASCADE,
  first_name text NOT NULL DEFAULT '',
  last_name text NOT NULL DEFAULT '',
  email text NOT NULL UNIQUE,
  role text NOT NULL DEFAULT 'viewer',
  is_active boolean NOT NULL DEFAULT true,
  organization_id uuid NOT NULL DEFAULT '00000000-0000-4000-8000-000000000001'::uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Idempotent role constraint
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'staff_profiles_role_check'
  ) THEN
    ALTER TABLE public.staff_profiles
      ADD CONSTRAINT staff_profiles_role_check
      CHECK (role IN ('super_admin','admin','manager','accountant','assistant','viewer'));
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_staff_profiles_email ON public.staff_profiles (lower(email));
CREATE INDEX IF NOT EXISTS idx_staff_profiles_role ON public.staff_profiles (role);
CREATE INDEX IF NOT EXISTS idx_staff_profiles_is_active ON public.staff_profiles (is_active);
CREATE INDEX IF NOT EXISTS idx_staff_profiles_organization ON public.staff_profiles (organization_id);

CREATE OR REPLACE FUNCTION public.touch_updated_at()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_staff_profiles_updated_at ON public.staff_profiles;
CREATE TRIGGER trg_staff_profiles_updated_at
  BEFORE UPDATE ON public.staff_profiles
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- -----------------------------------------------------------------------------
-- Helpers RLS (back-office)
-- -----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.is_back_office_user()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.staff_profiles sp
    WHERE sp.id = auth.uid()
      AND sp.is_active = true
      AND sp.role IN ('super_admin','admin','manager','accountant','assistant','viewer')
  );
$$;

CREATE OR REPLACE FUNCTION public.is_user_admin()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.staff_profiles sp
    WHERE sp.id = auth.uid()
      AND sp.is_active = true
      AND sp.role IN ('super_admin','admin')
  );
$$;

CREATE OR REPLACE FUNCTION public.is_staff() RETURNS boolean LANGUAGE sql STABLE AS $$
  SELECT public.is_back_office_user();
$$;

CREATE OR REPLACE FUNCTION public.is_admin() RETURNS boolean LANGUAGE sql STABLE AS $$
  SELECT public.is_user_admin();
$$;

CREATE OR REPLACE FUNCTION public.current_profile_org_id()
RETURNS uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT COALESCE(
    (SELECT sp.organization_id FROM public.staff_profiles sp
       WHERE sp.id = auth.uid() AND sp.is_active = true),
    '00000000-0000-4000-8000-000000000001'::uuid
  );
$$;

ALTER TABLE public.staff_profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS staff_profiles_select_own ON public.staff_profiles;
CREATE POLICY staff_profiles_select_own ON public.staff_profiles
  FOR SELECT TO authenticated USING (id = auth.uid());

DROP POLICY IF EXISTS staff_profiles_select_admin ON public.staff_profiles;
CREATE POLICY staff_profiles_select_admin ON public.staff_profiles
  FOR SELECT TO authenticated USING (public.is_user_admin());

DROP POLICY IF EXISTS staff_profiles_update_admin ON public.staff_profiles;
CREATE POLICY staff_profiles_update_admin ON public.staff_profiles
  FOR UPDATE TO authenticated
  USING (public.is_user_admin())
  WITH CHECK (public.is_user_admin());

GRANT SELECT ON public.staff_profiles TO authenticated;
GRANT ALL ON public.staff_profiles TO service_role;

-- Lien automatique du premier super_admin
INSERT INTO public.staff_profiles (id, first_name, last_name, email, role, is_active, organization_id)
SELECT u.id, 'Admin', 'CCME', u.email, 'super_admin', true,
       '00000000-0000-4000-8000-000000000001'::uuid
FROM auth.users u
WHERE lower(u.email) = lower('frikele@gmail.com')
ON CONFLICT (id) DO UPDATE SET
  role = 'super_admin',
  is_active = true,
  organization_id = '00000000-0000-4000-8000-000000000001'::uuid,
  updated_at = now();

-- -----------------------------------------------------------------------------
-- document_templates (modèles DOCX juridiques)
-- -----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.document_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL DEFAULT '00000000-0000-4000-8000-000000000001'::uuid,
  slug text NOT NULL,
  file_name text NOT NULL,
  title text NOT NULL,
  mime_type text NOT NULL DEFAULT 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  file_extension text NOT NULL DEFAULT 'docx',
  file_size_bytes integer,
  file_sha256 text,
  operation_type text DEFAULT 'constitution',
  operation_subtype_code text,
  legal_form_code text,
  document_type text DEFAULT 'autre',
  file_data bytea,
  version integer NOT NULL DEFAULT 1,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  is_active boolean NOT NULL DEFAULT true,
  is_deleted boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Colonnes (rétro-compatibilité avec 001 / 010)
ALTER TABLE public.document_templates ADD COLUMN IF NOT EXISTS legal_form_code text;
ALTER TABLE public.document_templates ADD COLUMN IF NOT EXISTS operation_code text;
ALTER TABLE public.document_templates ADD COLUMN IF NOT EXISTS operation_subtype_code text;
ALTER TABLE public.document_templates ADD COLUMN IF NOT EXISTS is_active boolean NOT NULL DEFAULT true;
ALTER TABLE public.document_templates ADD COLUMN IF NOT EXISTS version integer NOT NULL DEFAULT 1;
ALTER TABLE public.document_templates ADD COLUMN IF NOT EXISTS metadata jsonb NOT NULL DEFAULT '{}'::jsonb;
ALTER TABLE public.document_templates ADD COLUMN IF NOT EXISTS is_deleted boolean NOT NULL DEFAULT false;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_indexes
    WHERE schemaname = 'public'
      AND indexname = 'document_templates_org_slug_unique'
  ) THEN
    CREATE UNIQUE INDEX document_templates_org_slug_unique
      ON public.document_templates (organization_id, slug);
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_document_templates_taxonomy
  ON public.document_templates (organization_id, legal_form_code, operation_code,
                                 operation_subtype_code, document_type, is_active);

DROP TRIGGER IF EXISTS trg_document_templates_updated_at ON public.document_templates;
CREATE TRIGGER trg_document_templates_updated_at
  BEFORE UPDATE ON public.document_templates
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

ALTER TABLE public.document_templates ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS document_templates_read_staff ON public.document_templates;
CREATE POLICY document_templates_read_staff ON public.document_templates
  FOR SELECT TO authenticated USING (public.is_back_office_user());

DROP POLICY IF EXISTS document_templates_write_admin ON public.document_templates;
CREATE POLICY document_templates_write_admin ON public.document_templates
  FOR ALL TO authenticated
  USING (public.is_user_admin())
  WITH CHECK (public.is_user_admin());

GRANT SELECT ON public.document_templates TO authenticated;
GRANT ALL ON public.document_templates TO service_role;

-- Vue sans BYTEA (sécurité + perf)
CREATE OR REPLACE VIEW public.document_templates_list AS
SELECT id, organization_id, slug, file_name, title, mime_type,
       file_extension, file_size_bytes, file_sha256,
       operation_type, operation_code, operation_subtype_code,
       legal_form_code, document_type, version, metadata,
       is_active, is_deleted, created_at, updated_at
FROM public.document_templates;

GRANT SELECT ON public.document_templates_list TO authenticated;

-- -----------------------------------------------------------------------------
-- Taxonomie juridique (legal_forms, legal_operations, sous-types, mappings)
-- -----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.legal_forms (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  label text NOT NULL,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.legal_operations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  label text NOT NULL,
  family text NOT NULL,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.legal_operation_subtypes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  operation_id uuid NOT NULL REFERENCES public.legal_operations (id) ON DELETE CASCADE,
  code text NOT NULL,
  label text NOT NULL,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (operation_id, code)
);

CREATE TABLE IF NOT EXISTS public.document_template_mappings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL DEFAULT '00000000-0000-4000-8000-000000000001'::uuid,
  template_id uuid NOT NULL REFERENCES public.document_templates (id) ON DELETE CASCADE,
  legal_form_code text NOT NULL,
  operation_code text NOT NULL,
  operation_subtype_code text,
  document_type text NOT NULL,
  is_required boolean NOT NULL DEFAULT true,
  generation_order integer NOT NULL DEFAULT 100,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_template_mappings_lookup
  ON public.document_template_mappings (organization_id, legal_form_code, operation_code,
                                         operation_subtype_code, is_active);

CREATE INDEX IF NOT EXISTS idx_template_mappings_template
  ON public.document_template_mappings (template_id);

DROP TRIGGER IF EXISTS trg_template_mappings_updated_at ON public.document_template_mappings;
CREATE TRIGGER trg_template_mappings_updated_at
  BEFORE UPDATE ON public.document_template_mappings
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

CREATE TABLE IF NOT EXISTS public.dynamic_clause_catalog (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  clause_code text NOT NULL UNIQUE,
  clause_label text NOT NULL,
  operation_code text NOT NULL,
  operation_subtype_code text,
  legal_form_code text,
  clause_text text NOT NULL,
  variables jsonb NOT NULL DEFAULT '[]'::jsonb,
  conditions jsonb NOT NULL DEFAULT '{}'::jsonb,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.template_clause_rules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  template_id uuid NOT NULL REFERENCES public.document_templates (id) ON DELETE CASCADE,
  clause_code text NOT NULL,
  placeholder text NOT NULL,
  condition_key text,
  condition_value text,
  is_required boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_template_clause_rules_template
  ON public.template_clause_rules (template_id);

ALTER TABLE public.legal_forms ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.legal_operations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.legal_operation_subtypes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.document_template_mappings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.dynamic_clause_catalog ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.template_clause_rules ENABLE ROW LEVEL SECURITY;

DO $$
DECLARE r record;
BEGIN
  FOR r IN
    SELECT t FROM unnest(ARRAY[
      'legal_forms','legal_operations','legal_operation_subtypes',
      'document_template_mappings','dynamic_clause_catalog','template_clause_rules'
    ]) AS t
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I_read_staff ON public.%I', r.t, r.t);
    EXECUTE format(
      'CREATE POLICY %I_read_staff ON public.%I FOR SELECT TO authenticated USING (public.is_back_office_user())',
      r.t, r.t
    );
    EXECUTE format('DROP POLICY IF EXISTS %I_write_admin ON public.%I', r.t, r.t);
    EXECUTE format(
      'CREATE POLICY %I_write_admin ON public.%I FOR ALL TO authenticated USING (public.is_user_admin()) WITH CHECK (public.is_user_admin())',
      r.t, r.t
    );
    EXECUTE format('GRANT SELECT ON public.%I TO authenticated', r.t);
    EXECUTE format('GRANT ALL ON public.%I TO service_role', r.t);
  END LOOP;
END $$;

-- Seed taxonomie (idempotent)
INSERT INTO public.legal_forms (code, label) VALUES
  ('sarl','SARL'), ('sarl_au','SARL AU'), ('sas','SAS'),
  ('sa_ca','SA — Conseil d''administration'),
  ('sa_diretoire','SA — Directoire et conseil de surveillance'),
  ('snc','SNC'), ('scs','SCS'), ('societe_civile','Société civile'),
  ('filiale','Filiale'), ('succursale','Succursale'), ('autre','Autre')
ON CONFLICT (code) DO UPDATE SET label = EXCLUDED.label, is_active = true;

INSERT INTO public.legal_operations (code, label, family) VALUES
  ('constitution','Constitution','constitution'),
  ('modification','Modification générale','modification'),
  ('dissolution','Dissolution','dissolution'),
  ('liquidation','Liquidation','dissolution'),
  ('cession_parts','Cession de parts','modification'),
  ('augmentation_capital','Augmentation de capital','modification'),
  ('reduction_capital','Réduction de capital','modification'),
  ('transfert_siege','Transfert de siège','modification'),
  ('changement_gerant','Changement de gérant','modification'),
  ('changement_denomination','Changement de dénomination','modification'),
  ('extension_objet_social','Extension d''objet social','modification'),
  ('mise_a_jour_statuts','Mise à jour des statuts','modification'),
  ('pouvoirs_signature','Pouvoirs de signature','modification'),
  ('transformation_forme_juridique','Transformation de forme juridique','modification')
ON CONFLICT (code) DO UPDATE SET label = EXCLUDED.label, family = EXCLUDED.family, is_active = true;

-- -----------------------------------------------------------------------------
-- Clients & dossiers
-- -----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.clients (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL DEFAULT '00000000-0000-4000-8000-000000000001'::uuid,
  reference text,
  name text NOT NULL,
  legal_form_code text,
  ice text,
  rc_number text,
  if_number text,
  cnss_number text,
  patente text,
  city text,
  address text,
  contact_name text,
  contact_email text,
  contact_phone text,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('prospect','active','archived','suspended')),
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_by uuid REFERENCES public.staff_profiles (id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_clients_org ON public.clients (organization_id);
CREATE INDEX IF NOT EXISTS idx_clients_status ON public.clients (status);
CREATE INDEX IF NOT EXISTS idx_clients_name ON public.clients USING gin (to_tsvector('simple', name));

DROP TRIGGER IF EXISTS trg_clients_updated_at ON public.clients;
CREATE TRIGGER trg_clients_updated_at BEFORE UPDATE ON public.clients
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

CREATE TABLE IF NOT EXISTS public.dossiers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL DEFAULT '00000000-0000-4000-8000-000000000001'::uuid,
  reference text,
  client_id uuid REFERENCES public.clients (id) ON DELETE SET NULL,
  title text NOT NULL,
  operation_code text,
  operation_subtype_code text,
  legal_form_code text,
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open','in_progress','blocked','closed','archived')),
  priority text DEFAULT 'normal' CHECK (priority IN ('low','normal','high','urgent')),
  start_date date,
  due_date date,
  closed_at timestamptz,
  assigned_to uuid REFERENCES public.staff_profiles (id) ON DELETE SET NULL,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_by uuid REFERENCES public.staff_profiles (id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_dossiers_org ON public.dossiers (organization_id);
CREATE INDEX IF NOT EXISTS idx_dossiers_client ON public.dossiers (client_id);
CREATE INDEX IF NOT EXISTS idx_dossiers_status ON public.dossiers (status);
CREATE INDEX IF NOT EXISTS idx_dossiers_assigned ON public.dossiers (assigned_to);

DROP TRIGGER IF EXISTS trg_dossiers_updated_at ON public.dossiers;
CREATE TRIGGER trg_dossiers_updated_at BEFORE UPDATE ON public.dossiers
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

CREATE TABLE IF NOT EXISTS public.dossier_assignments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  dossier_id uuid NOT NULL REFERENCES public.dossiers (id) ON DELETE CASCADE,
  staff_id uuid NOT NULL REFERENCES public.staff_profiles (id) ON DELETE CASCADE,
  role text DEFAULT 'collaborateur',
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (dossier_id, staff_id, role)
);

CREATE TABLE IF NOT EXISTS public.dossier_legal_acts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  dossier_id uuid NOT NULL REFERENCES public.dossiers (id) ON DELETE CASCADE,
  template_id uuid REFERENCES public.document_templates (id) ON DELETE SET NULL,
  document_type text,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','generated','validated','filed')),
  generated_at timestamptz,
  generated_by uuid REFERENCES public.staff_profiles (id) ON DELETE SET NULL,
  output_data bytea,
  output_file_name text,
  variables_snapshot jsonb,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS trg_dossier_legal_acts_updated_at ON public.dossier_legal_acts;
CREATE TRIGGER trg_dossier_legal_acts_updated_at BEFORE UPDATE ON public.dossier_legal_acts
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- -----------------------------------------------------------------------------
-- Obligations fiscales & sociales
-- -----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.obligations_catalog (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  label text NOT NULL,
  category text NOT NULL CHECK (category IN ('fiscale','sociale','cabinet','autre')),
  periodicity text DEFAULT 'monthly' CHECK (periodicity IN ('monthly','quarterly','annual','one_off')),
  due_day integer,
  default_amount numeric(14,2),
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO public.obligations_catalog (code, label, category, periodicity, due_day) VALUES
  ('tva_mensuelle','TVA mensuelle','fiscale','monthly',20),
  ('tva_trimestrielle','TVA trimestrielle','fiscale','quarterly',20),
  ('is_acompte','IS — acompte','fiscale','quarterly',31),
  ('is_solde','IS — solde','fiscale','annual',31),
  ('ir_salaires','IR salaires','fiscale','monthly',30),
  ('retenue_source','Retenue à la source','fiscale','monthly',30),
  ('cotisation_minimale','Cotisation minimale','fiscale','annual',31),
  ('etat_9421','État 9421','fiscale','annual',28),
  ('taxe_professionnelle','Taxe professionnelle','fiscale','annual',30),
  ('cnss_mensuelle','CNSS mensuelle','sociale','monthly',10),
  ('amo','AMO','sociale','monthly',10),
  ('cnops','CNOPS','sociale','monthly',10),
  ('honoraires_cabinet','Honoraires cabinet','cabinet','monthly',5),
  ('delai_paiement','Délai de paiement','autre','one_off',null)
ON CONFLICT (code) DO UPDATE SET label = EXCLUDED.label, category = EXCLUDED.category,
                                 periodicity = EXCLUDED.periodicity, due_day = EXCLUDED.due_day,
                                 is_active = true;

CREATE TABLE IF NOT EXISTS public.obligations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL DEFAULT '00000000-0000-4000-8000-000000000001'::uuid,
  client_id uuid REFERENCES public.clients (id) ON DELETE CASCADE,
  obligation_code text NOT NULL REFERENCES public.obligations_catalog (code),
  period_start date,
  period_end date,
  due_date date NOT NULL,
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending','in_progress','submitted','paid','late','cancelled')),
  amount numeric(14,2),
  reference text,
  assigned_to uuid REFERENCES public.staff_profiles (id) ON DELETE SET NULL,
  paid_at timestamptz,
  proof_document_id uuid,
  notes text,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_obligations_org ON public.obligations (organization_id);
CREATE INDEX IF NOT EXISTS idx_obligations_client ON public.obligations (client_id);
CREATE INDEX IF NOT EXISTS idx_obligations_status ON public.obligations (status);
CREATE INDEX IF NOT EXISTS idx_obligations_due_date ON public.obligations (due_date);
CREATE INDEX IF NOT EXISTS idx_obligations_assigned ON public.obligations (assigned_to);

DROP TRIGGER IF EXISTS trg_obligations_updated_at ON public.obligations;
CREATE TRIGGER trg_obligations_updated_at BEFORE UPDATE ON public.obligations
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- -----------------------------------------------------------------------------
-- Coffre-fort documentaire
-- -----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.documents_repository (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL DEFAULT '00000000-0000-4000-8000-000000000001'::uuid,
  client_id uuid REFERENCES public.clients (id) ON DELETE SET NULL,
  dossier_id uuid REFERENCES public.dossiers (id) ON DELETE SET NULL,
  obligation_id uuid REFERENCES public.obligations (id) ON DELETE SET NULL,
  category text DEFAULT 'autre',
  file_name text NOT NULL,
  mime_type text DEFAULT 'application/octet-stream',
  file_extension text,
  file_size_bytes integer,
  file_sha256 text,
  file_data bytea,
  storage_path text,
  uploaded_by uuid REFERENCES public.staff_profiles (id) ON DELETE SET NULL,
  is_confidential boolean NOT NULL DEFAULT false,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_docrepo_client ON public.documents_repository (client_id);
CREATE INDEX IF NOT EXISTS idx_docrepo_dossier ON public.documents_repository (dossier_id);
CREATE INDEX IF NOT EXISTS idx_docrepo_category ON public.documents_repository (category);

DROP TRIGGER IF EXISTS trg_documents_repo_updated_at ON public.documents_repository;
CREATE TRIGGER trg_documents_repo_updated_at BEFORE UPDATE ON public.documents_repository
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- Vue sans BYTEA
CREATE OR REPLACE VIEW public.documents_repository_list AS
SELECT id, organization_id, client_id, dossier_id, obligation_id, category,
       file_name, mime_type, file_extension, file_size_bytes, file_sha256,
       storage_path, uploaded_by, is_confidential, metadata, created_at, updated_at
FROM public.documents_repository;

GRANT SELECT ON public.documents_repository_list TO authenticated;

-- -----------------------------------------------------------------------------
-- generated_documents (historique des DOCX générés)
-- -----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.generated_documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL DEFAULT '00000000-0000-4000-8000-000000000001'::uuid,
  template_id uuid REFERENCES public.document_templates (id) ON DELETE SET NULL,
  template_version integer,
  dossier_id uuid REFERENCES public.dossiers (id) ON DELETE SET NULL,
  dossier_ref text,
  legal_form text,
  output_file_name text,
  output_mime_type text DEFAULT 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  output_data bytea,
  variables_snapshot jsonb,
  variables_hash text,
  generation_status text DEFAULT 'success',
  generation_duration_ms integer,
  requested_by uuid REFERENCES public.staff_profiles (id) ON DELETE SET NULL,
  source_context jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_generated_docs_template ON public.generated_documents (template_id);
CREATE INDEX IF NOT EXISTS idx_generated_docs_dossier ON public.generated_documents (dossier_id);

-- -----------------------------------------------------------------------------
-- Facturation
-- -----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.invoices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL DEFAULT '00000000-0000-4000-8000-000000000001'::uuid,
  client_id uuid REFERENCES public.clients (id) ON DELETE SET NULL,
  dossier_id uuid REFERENCES public.dossiers (id) ON DELETE SET NULL,
  number text,
  issue_date date NOT NULL DEFAULT current_date,
  due_date date,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','sent','paid','overdue','cancelled')),
  currency text NOT NULL DEFAULT 'MAD',
  subtotal numeric(14,2) NOT NULL DEFAULT 0,
  vat_amount numeric(14,2) NOT NULL DEFAULT 0,
  total numeric(14,2) NOT NULL DEFAULT 0,
  paid_amount numeric(14,2) NOT NULL DEFAULT 0,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_by uuid REFERENCES public.staff_profiles (id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_invoices_client ON public.invoices (client_id);
CREATE INDEX IF NOT EXISTS idx_invoices_status ON public.invoices (status);

DROP TRIGGER IF EXISTS trg_invoices_updated_at ON public.invoices;
CREATE TRIGGER trg_invoices_updated_at BEFORE UPDATE ON public.invoices
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

CREATE TABLE IF NOT EXISTS public.invoice_lines (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_id uuid NOT NULL REFERENCES public.invoices (id) ON DELETE CASCADE,
  description text NOT NULL,
  quantity numeric(12,3) NOT NULL DEFAULT 1,
  unit_price numeric(14,2) NOT NULL DEFAULT 0,
  vat_rate numeric(5,2) NOT NULL DEFAULT 20,
  amount numeric(14,2) NOT NULL DEFAULT 0,
  position integer NOT NULL DEFAULT 1
);

-- -----------------------------------------------------------------------------
-- Timesheet & productivité
-- -----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.timesheets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL DEFAULT '00000000-0000-4000-8000-000000000001'::uuid,
  staff_id uuid NOT NULL REFERENCES public.staff_profiles (id) ON DELETE CASCADE,
  client_id uuid REFERENCES public.clients (id) ON DELETE SET NULL,
  dossier_id uuid REFERENCES public.dossiers (id) ON DELETE SET NULL,
  obligation_id uuid REFERENCES public.obligations (id) ON DELETE SET NULL,
  worked_on date NOT NULL DEFAULT current_date,
  hours numeric(5,2) NOT NULL CHECK (hours >= 0 AND hours <= 24),
  task_type text DEFAULT 'general',
  description text,
  billable boolean NOT NULL DEFAULT true,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_timesheets_staff_date ON public.timesheets (staff_id, worked_on);
CREATE INDEX IF NOT EXISTS idx_timesheets_client ON public.timesheets (client_id);
CREATE INDEX IF NOT EXISTS idx_timesheets_dossier ON public.timesheets (dossier_id);

DROP TRIGGER IF EXISTS trg_timesheets_updated_at ON public.timesheets;
CREATE TRIGGER trg_timesheets_updated_at BEFORE UPDATE ON public.timesheets
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- Vue agrégée pour productivité (basique — peut être enrichie)
CREATE OR REPLACE VIEW public.timesheet_summary AS
SELECT
  ts.organization_id,
  ts.staff_id,
  sp.first_name || ' ' || sp.last_name AS staff_name,
  date_trunc('month', ts.worked_on)::date AS period,
  COUNT(*)::int AS entries_count,
  COALESCE(SUM(ts.hours), 0)::numeric(12,2) AS total_hours,
  COALESCE(SUM(CASE WHEN ts.billable THEN ts.hours ELSE 0 END), 0)::numeric(12,2) AS billable_hours
FROM public.timesheets ts
LEFT JOIN public.staff_profiles sp ON sp.id = ts.staff_id
GROUP BY ts.organization_id, ts.staff_id, sp.first_name, sp.last_name,
         date_trunc('month', ts.worked_on);

GRANT SELECT ON public.timesheet_summary TO authenticated;

CREATE OR REPLACE VIEW public.dossier_cost_summary AS
SELECT
  d.organization_id,
  d.id AS dossier_id,
  d.reference AS dossier_ref,
  d.title,
  d.status,
  COALESCE(SUM(t.hours), 0)::numeric(12,2) AS total_hours,
  COALESCE(SUM(t.hours * 0)::numeric(14,2), 0) AS cost_estimate  -- TODO: calcul coût horaire par staff
FROM public.dossiers d
LEFT JOIN public.timesheets t ON t.dossier_id = d.id
GROUP BY d.organization_id, d.id, d.reference, d.title, d.status;

GRANT SELECT ON public.dossier_cost_summary TO authenticated;

-- -----------------------------------------------------------------------------
-- RLS génériques (back-office uniquement)
-- -----------------------------------------------------------------------------

DO $$
DECLARE r record;
BEGIN
  FOR r IN
    SELECT t FROM unnest(ARRAY[
      'clients','dossiers','dossier_assignments','dossier_legal_acts',
      'obligations_catalog','obligations',
      'documents_repository','generated_documents',
      'invoices','invoice_lines','timesheets'
    ]) AS t
  LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', r.t);
    EXECUTE format('DROP POLICY IF EXISTS %I_read_staff ON public.%I', r.t, r.t);
    EXECUTE format(
      'CREATE POLICY %I_read_staff ON public.%I FOR SELECT TO authenticated USING (public.is_back_office_user())',
      r.t, r.t
    );
    EXECUTE format('DROP POLICY IF EXISTS %I_write_staff ON public.%I', r.t, r.t);
    EXECUTE format(
      'CREATE POLICY %I_write_staff ON public.%I FOR ALL TO authenticated USING (public.is_back_office_user()) WITH CHECK (public.is_back_office_user())',
      r.t, r.t
    );
    EXECUTE format('GRANT SELECT ON public.%I TO authenticated', r.t);
    EXECUTE format('GRANT ALL ON public.%I TO service_role', r.t);
  END LOOP;
END $$;

-- -----------------------------------------------------------------------------
-- Notification PostgREST
-- -----------------------------------------------------------------------------

NOTIFY pgrst, 'reload schema';
