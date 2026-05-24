-- =============================================================================
-- CCME Manager — HR Timesheet upgrade (categories, billing, validation, reviews)
-- Idempotent. Canonical entry table: public.timesheets (= timesheet_entries)
-- =============================================================================

-- -----------------------------------------------------------------------------
-- timesheet_categories (admin-configurable)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.timesheet_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL DEFAULT '00000000-0000-4000-8000-000000000001'::uuid,
  code text NOT NULL,
  label text NOT NULL,
  description text,
  is_productive boolean NOT NULL DEFAULT true,
  is_billable_default boolean NOT NULL DEFAULT true,
  is_active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (organization_id, code)
);

CREATE INDEX IF NOT EXISTS idx_timesheet_categories_active
  ON public.timesheet_categories (organization_id, is_active, sort_order);

DROP TRIGGER IF EXISTS trg_timesheet_categories_updated_at ON public.timesheet_categories;
CREATE TRIGGER trg_timesheet_categories_updated_at
  BEFORE UPDATE ON public.timesheet_categories
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

ALTER TABLE public.timesheet_categories ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS timesheet_categories_staff ON public.timesheet_categories;
CREATE POLICY timesheet_categories_staff ON public.timesheet_categories
  FOR ALL USING (public.is_back_office_user());

-- -----------------------------------------------------------------------------
-- Extend timesheets (timesheet_entries)
-- -----------------------------------------------------------------------------
ALTER TABLE public.timesheets ADD COLUMN IF NOT EXISTS task_id uuid REFERENCES public.hr_tasks (id) ON DELETE SET NULL;
ALTER TABLE public.timesheets ADD COLUMN IF NOT EXISTS category_code text;
ALTER TABLE public.timesheets ADD COLUMN IF NOT EXISTS subcategory text;
ALTER TABLE public.timesheets ADD COLUMN IF NOT EXISTS duration_minutes integer;
ALTER TABLE public.timesheets ADD COLUMN IF NOT EXISTS billing_status text NOT NULL DEFAULT 'non_facture';
ALTER TABLE public.timesheets ADD COLUMN IF NOT EXISTS validation_status text NOT NULL DEFAULT 'brouillon';
ALTER TABLE public.timesheets ADD COLUMN IF NOT EXISTS validated_by uuid REFERENCES public.staff_profiles (id) ON DELETE SET NULL;
ALTER TABLE public.timesheets ADD COLUMN IF NOT EXISTS validated_at timestamptz;
ALTER TABLE public.timesheets ADD COLUMN IF NOT EXISTS hourly_rate numeric(10,2);
ALTER TABLE public.timesheets ADD COLUMN IF NOT EXISTS billable_amount numeric(12,2);
ALTER TABLE public.timesheets ADD COLUMN IF NOT EXISTS productivity_type text;
ALTER TABLE public.timesheets ADD COLUMN IF NOT EXISTS entry_status text NOT NULL DEFAULT 'active';
ALTER TABLE public.timesheets ADD COLUMN IF NOT EXISTS invoice_id uuid;
ALTER TABLE public.timesheets ADD COLUMN IF NOT EXISTS created_by uuid REFERENCES public.staff_profiles (id) ON DELETE SET NULL;
ALTER TABLE public.timesheets ADD COLUMN IF NOT EXISTS formality_id uuid REFERENCES public.obligations (id) ON DELETE SET NULL;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'timesheets_billing_status_check'
  ) THEN
    ALTER TABLE public.timesheets ADD CONSTRAINT timesheets_billing_status_check
      CHECK (billing_status IN ('non_facture','a_facturer','facture','non_facturable'));
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'timesheets_validation_status_check'
  ) THEN
    ALTER TABLE public.timesheets ADD CONSTRAINT timesheets_validation_status_check
      CHECK (validation_status IN ('brouillon','soumis','valide','rejete'));
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_timesheets_category ON public.timesheets (category_code);
CREATE INDEX IF NOT EXISTS idx_timesheets_billing ON public.timesheets (billing_status, client_id);
CREATE INDEX IF NOT EXISTS idx_timesheets_validation ON public.timesheets (validation_status, staff_id);
CREATE INDEX IF NOT EXISTS idx_timesheets_staff_date ON public.timesheets (staff_id, worked_on DESC);

-- Alias view (timesheet_entries = timesheets)
CREATE OR REPLACE VIEW public.timesheet_entries AS
  SELECT
    id,
    staff_id AS employee_id,
    client_id,
    dossier_id,
    obligation_id,
    formality_id,
    mission_id,
    task_id,
    COALESCE(category_code, time_category) AS category,
    subcategory,
    description,
    started_at AS start_time,
    ended_at AS end_time,
    duration_minutes,
    billable AS is_billable,
    billing_status,
    hourly_rate,
    billable_amount,
    productivity_type,
    entry_status AS status,
    validation_status,
    validated_by,
    validated_at,
    created_by,
    created_at,
    updated_at
  FROM public.timesheets;

-- -----------------------------------------------------------------------------
-- Extend timesheet_sessions
-- -----------------------------------------------------------------------------
ALTER TABLE public.timesheet_sessions ADD COLUMN IF NOT EXISTS task_id uuid REFERENCES public.hr_tasks (id) ON DELETE SET NULL;
ALTER TABLE public.timesheet_sessions ADD COLUMN IF NOT EXISTS category_code text;
ALTER TABLE public.timesheet_sessions ADD COLUMN IF NOT EXISTS subcategory text;
ALTER TABLE public.timesheet_sessions ADD COLUMN IF NOT EXISTS formality_id uuid REFERENCES public.obligations (id) ON DELETE SET NULL;
ALTER TABLE public.timesheet_sessions ADD COLUMN IF NOT EXISTS billing_status text DEFAULT 'non_facture';
ALTER TABLE public.timesheet_sessions ADD COLUMN IF NOT EXISTS validation_status text DEFAULT 'brouillon';

-- -----------------------------------------------------------------------------
-- employee_performance_reviews
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.employee_performance_reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL DEFAULT '00000000-0000-4000-8000-000000000001'::uuid,
  employee_id uuid NOT NULL REFERENCES public.staff_profiles (id) ON DELETE CASCADE,
  period_month integer NOT NULL CHECK (period_month BETWEEN 1 AND 12),
  period_year integer NOT NULL CHECK (period_year >= 2020),
  total_minutes integer NOT NULL DEFAULT 0,
  productive_minutes integer NOT NULL DEFAULT 0,
  non_productive_minutes integer NOT NULL DEFAULT 0,
  billable_minutes integer NOT NULL DEFAULT 0,
  non_billable_minutes integer NOT NULL DEFAULT 0,
  completed_missions integer NOT NULL DEFAULT 0,
  completed_obligations integer NOT NULL DEFAULT 0,
  late_tasks integer NOT NULL DEFAULT 0,
  quality_score numeric(5,2) CHECK (quality_score IS NULL OR (quality_score >= 0 AND quality_score <= 100)),
  productivity_score numeric(5,2) CHECK (productivity_score IS NULL OR (productivity_score >= 0 AND productivity_score <= 100)),
  punctuality_score numeric(5,2) CHECK (punctuality_score IS NULL OR (punctuality_score >= 0 AND punctuality_score <= 100)),
  reliability_score numeric(5,2) CHECK (reliability_score IS NULL OR (reliability_score >= 0 AND reliability_score <= 100)),
  bonus_amount numeric(12,2),
  bonus_reason text,
  observations text,
  reviewed_by uuid REFERENCES public.staff_profiles (id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (employee_id, period_month, period_year)
);

CREATE INDEX IF NOT EXISTS idx_perf_reviews_period
  ON public.employee_performance_reviews (period_year DESC, period_month DESC);

DROP TRIGGER IF EXISTS trg_employee_performance_reviews_updated_at ON public.employee_performance_reviews;
CREATE TRIGGER trg_employee_performance_reviews_updated_at
  BEFORE UPDATE ON public.employee_performance_reviews
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

ALTER TABLE public.employee_performance_reviews ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS employee_performance_reviews_staff ON public.employee_performance_reviews;
CREATE POLICY employee_performance_reviews_staff ON public.employee_performance_reviews
  FOR ALL USING (public.is_back_office_user());

-- -----------------------------------------------------------------------------
-- Seed categories (Moroccan accounting / tax / legal firm)
-- -----------------------------------------------------------------------------
INSERT INTO public.timesheet_categories (code, label, description, is_productive, is_billable_default, sort_order) VALUES
  ('comptabilite', 'Comptabilité', 'Tenue et saisie comptable', true, true, 10),
  ('revision_comptable', 'Révision comptable', 'Révision des comptes', true, true, 20),
  ('situation_comptable', 'Situation comptable', 'Situations intermédiaires', true, true, 30),
  ('bilan', 'Bilan', 'Clôture et bilan', true, true, 40),
  ('tva', 'TVA', 'Déclarations et contrôle TVA', true, true, 50),
  ('is', 'IS', 'Impôt sur les sociétés', true, true, 60),
  ('ir', 'IR', 'Impôt sur le revenu', true, true, 70),
  ('cnss', 'CNSS', 'Déclarations CNSS', true, true, 80),
  ('paie', 'Paie', 'Traitement de la paie', true, true, 90),
  ('juridique', 'Juridique', 'Actes et formalités juridiques', true, true, 100),
  ('office_changes', 'Office des Changes', 'Formalités change', true, true, 110),
  ('formalite_admin', 'Formalité administrative', 'Démarches administratives', true, true, 120),
  ('conseil_fiscal', 'Conseil fiscal', 'Conseil et optimisation fiscale', true, true, 130),
  ('conseil_juridique', 'Conseil juridique', 'Conseil juridique', true, true, 140),
  ('conseil_social', 'Conseil social', 'Conseil social et RH client', true, true, 150),
  ('audit', 'Audit', 'Mission d''audit', true, true, 160),
  ('formation_client', 'Formation client', 'Formation du client', true, true, 170),
  ('collecte_documents', 'Collecte documents', 'Collecte pièces client', true, false, 200),
  ('relance_client', 'Relance client', 'Relances et suivi client', true, false, 210),
  ('controle_dossier', 'Contrôle dossier', 'Contrôle qualité dossier', true, false, 220),
  ('correction_dossier', 'Correction dossier', 'Corrections et reprises', true, false, 230),
  ('preparation_interne', 'Préparation interne', 'Préparation avant dépôt', true, false, 240),
  ('recherche_fiscale', 'Recherche fiscale', 'Veille et recherche', true, false, 250),
  ('reunion_client', 'Réunion client', 'Réunion avec le client', true, false, 260),
  ('formation_interne', 'Formation interne', 'Formation équipe', false, false, 300),
  ('reunion_interne', 'Réunion interne', 'Réunions internes', false, false, 310),
  ('support_interne', 'Support interne', 'Support entre collaborateurs', false, false, 320),
  ('administration_interne', 'Administration interne', 'Tâches administratives', false, false, 330),
  ('pause', 'Pause', 'Pause', false, false, 340),
  ('deplacement', 'Déplacement', 'Trajets professionnels', false, false, 350),
  ('autre_non_facturable', 'Autre non facturable', 'Autre temps non facturable', false, false, 360)
ON CONFLICT (organization_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  description = EXCLUDED.description,
  is_productive = EXCLUDED.is_productive,
  is_billable_default = EXCLUDED.is_billable_default,
  is_active = true;

GRANT SELECT ON public.timesheet_entries TO authenticated;
GRANT SELECT ON public.timesheet_categories TO authenticated;
GRANT SELECT ON public.employee_performance_reviews TO authenticated;
