-- =============================================================================
-- CCME Manager — Fiche collaborateur / salarié complète (RH & Paie)
-- Migration idempotente
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE OR REPLACE FUNCTION public.touch_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- -----------------------------------------------------------------------------
-- Extension staff_profiles
-- -----------------------------------------------------------------------------

ALTER TABLE public.staff_profiles ADD COLUMN IF NOT EXISTS full_name text;
ALTER TABLE public.staff_profiles ADD COLUMN IF NOT EXISTS employee_code text;
ALTER TABLE public.staff_profiles ADD COLUMN IF NOT EXISTS matricule text;
ALTER TABLE public.staff_profiles ADD COLUMN IF NOT EXISTS tax_identifier text;
ALTER TABLE public.staff_profiles ADD COLUMN IF NOT EXISTS personal_email text;
ALTER TABLE public.staff_profiles ADD COLUMN IF NOT EXISTS mobile text;
ALTER TABLE public.staff_profiles ADD COLUMN IF NOT EXISTS home_phone text;
ALTER TABLE public.staff_profiles ADD COLUMN IF NOT EXISTS address text;
ALTER TABLE public.staff_profiles ADD COLUMN IF NOT EXISTS city text;
ALTER TABLE public.staff_profiles ADD COLUMN IF NOT EXISTS country text DEFAULT 'Maroc';
ALTER TABLE public.staff_profiles ADD COLUMN IF NOT EXISTS postal_code text;
ALTER TABLE public.staff_profiles ADD COLUMN IF NOT EXISTS cin text;
ALTER TABLE public.staff_profiles ADD COLUMN IF NOT EXISTS cin_expiry_date date;
ALTER TABLE public.staff_profiles ADD COLUMN IF NOT EXISTS employee_status text DEFAULT 'active';
ALTER TABLE public.staff_profiles ADD COLUMN IF NOT EXISTS employee_type text DEFAULT 'employee';
ALTER TABLE public.staff_profiles ADD COLUMN IF NOT EXISTS section text;
ALTER TABLE public.staff_profiles ADD COLUMN IF NOT EXISTS category text;
ALTER TABLE public.staff_profiles ADD COLUMN IF NOT EXISTS group_name text;
ALTER TABLE public.staff_profiles ADD COLUMN IF NOT EXISTS contract_type text;
ALTER TABLE public.staff_profiles ADD COLUMN IF NOT EXISTS primary_dossier_id uuid;
ALTER TABLE public.staff_profiles ADD COLUMN IF NOT EXISTS birth_date date;
ALTER TABLE public.staff_profiles ADD COLUMN IF NOT EXISTS birth_place text;
ALTER TABLE public.staff_profiles ADD COLUMN IF NOT EXISTS internship_start_date date;
ALTER TABLE public.staff_profiles ADD COLUMN IF NOT EXISTS internship_end_date date;
ALTER TABLE public.staff_profiles ADD COLUMN IF NOT EXISTS seniority_date date;
ALTER TABLE public.staff_profiles ADD COLUMN IF NOT EXISTS seniority_days integer;
ALTER TABLE public.staff_profiles ADD COLUMN IF NOT EXISTS seniority_rate numeric(5,2);
ALTER TABLE public.staff_profiles ADD COLUMN IF NOT EXISTS contract_start_date date;
ALTER TABLE public.staff_profiles ADD COLUMN IF NOT EXISTS contract_end_date date;
ALTER TABLE public.staff_profiles ADD COLUMN IF NOT EXISTS exit_date date;
ALTER TABLE public.staff_profiles ADD COLUMN IF NOT EXISTS exit_reason text;
ALTER TABLE public.staff_profiles ADD COLUMN IF NOT EXISTS trial_start_date date;
ALTER TABLE public.staff_profiles ADD COLUMN IF NOT EXISTS trial_end_date date;
ALTER TABLE public.staff_profiles ADD COLUMN IF NOT EXISTS gender text;
ALTER TABLE public.staff_profiles ADD COLUMN IF NOT EXISTS nationality text DEFAULT 'Marocaine';
ALTER TABLE public.staff_profiles ADD COLUMN IF NOT EXISTS marital_status text;
ALTER TABLE public.staff_profiles ADD COLUMN IF NOT EXISTS children_count integer DEFAULT 0;
ALTER TABLE public.staff_profiles ADD COLUMN IF NOT EXISTS adult_children_count integer DEFAULT 0;
ALTER TABLE public.staff_profiles ADD COLUMN IF NOT EXISTS minor_children_count integer DEFAULT 0;
ALTER TABLE public.staff_profiles ADD COLUMN IF NOT EXISTS dependent_children_count integer DEFAULT 0;
ALTER TABLE public.staff_profiles ADD COLUMN IF NOT EXISTS allowance_children_count integer DEFAULT 0;
ALTER TABLE public.staff_profiles ADD COLUMN IF NOT EXISTS tax_deductions numeric(12,2);
ALTER TABLE public.staff_profiles ADD COLUMN IF NOT EXISTS spouse_dependent boolean DEFAULT false;
ALTER TABLE public.staff_profiles ADD COLUMN IF NOT EXISTS leave_type text;

CREATE INDEX IF NOT EXISTS idx_staff_profiles_employee_code ON public.staff_profiles (employee_code);
CREATE INDEX IF NOT EXISTS idx_staff_profiles_matricule ON public.staff_profiles (matricule);
CREATE INDEX IF NOT EXISTS idx_staff_profiles_status ON public.staff_profiles (employee_status);

-- -----------------------------------------------------------------------------
-- staff_compensation (données sensibles)
-- -----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.staff_compensation (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  staff_id uuid NOT NULL UNIQUE REFERENCES public.staff_profiles (id) ON DELETE CASCADE,
  salary_type text DEFAULT 'monthly',
  base_salary numeric(12,2),
  hourly_rate numeric(10,2),
  payment_method text DEFAULT 'bank_transfer',
  bank_name text,
  rib_iban text,
  bank_domiciliation text,
  second_bank_name text,
  second_rib_iban text,
  second_bank_percentage numeric(5,2),
  net_pay numeric(12,2),
  rounding_amount numeric(8,2),
  fixed_bonus numeric(12,2),
  variable_bonus numeric(12,2),
  allowances numeric(12,2),
  benefits_in_kind numeric(12,2),
  deductions numeric(12,2),
  zero_balance boolean DEFAULT false,
  effective_date date,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- -----------------------------------------------------------------------------
-- staff_social_contributions
-- -----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.staff_social_contributions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  staff_id uuid NOT NULL UNIQUE REFERENCES public.staff_profiles (id) ON DELETE CASCADE,
  cnss_number text,
  cnss_affiliation_date date,
  cimr_number text,
  cimr_affiliation_date date,
  has_amo boolean DEFAULT true,
  fixed_ir_rate numeric(5,2),
  without_cnss boolean DEFAULT false,
  without_cnss_ceiling boolean DEFAULT false,
  without_amo boolean DEFAULT false,
  without_employer_cnss boolean DEFAULT false,
  without_employer_amo boolean DEFAULT false,
  without_tfp boolean DEFAULT false,
  without_ir boolean DEFAULT false,
  without_employee_amo boolean DEFAULT false,
  without_employee_ippe boolean DEFAULT false,
  without_employer_ippe boolean DEFAULT false,
  social_regime text,
  retirement_fund text,
  work_accident_insurance text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- -----------------------------------------------------------------------------
-- staff_documents
-- -----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.staff_documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  staff_id uuid NOT NULL REFERENCES public.staff_profiles (id) ON DELETE CASCADE,
  document_type text NOT NULL,
  document_name text NOT NULL,
  file_url text,
  file_path text,
  issue_date date,
  expiry_date date,
  status text DEFAULT 'active',
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_staff_documents_staff ON public.staff_documents (staff_id);

-- -----------------------------------------------------------------------------
-- staff_cost_allocations
-- -----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.staff_cost_allocations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  staff_id uuid NOT NULL REFERENCES public.staff_profiles (id) ON DELETE CASCADE,
  client_id bigint,
  dossier_id uuid,
  department text,
  mission text,
  obligation_id uuid,
  project_name text,
  percentage numeric(5,2) NOT NULL DEFAULT 0,
  start_date date,
  end_date date,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_staff_cost_alloc_staff ON public.staff_cost_allocations (staff_id);

-- -----------------------------------------------------------------------------
-- staff_arabic_profile
-- -----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.staff_arabic_profile (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  staff_id uuid NOT NULL UNIQUE REFERENCES public.staff_profiles (id) ON DELETE CASCADE,
  arabic_last_name text,
  arabic_first_name text,
  arabic_address text,
  arabic_city text,
  arabic_cin text,
  arabic_phone text,
  arabic_email text,
  arabic_marital_status text,
  arabic_birth_date text,
  arabic_birth_place text,
  arabic_hire_date text,
  arabic_position text,
  arabic_salary text,
  arabic_cnss_number text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- -----------------------------------------------------------------------------
-- staff_hr_notes
-- -----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.staff_hr_notes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  staff_id uuid NOT NULL UNIQUE REFERENCES public.staff_profiles (id) ON DELETE CASCADE,
  internal_notes text,
  observations text,
  alerts text,
  next_reminder_date date,
  internal_evaluation text,
  disciplinary_history text,
  training_history text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- -----------------------------------------------------------------------------
-- staff_history
-- -----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.staff_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  staff_id uuid NOT NULL REFERENCES public.staff_profiles (id) ON DELETE CASCADE,
  action_type text NOT NULL,
  field_name text,
  old_value text,
  new_value text,
  changed_by uuid REFERENCES public.staff_profiles (id) ON DELETE SET NULL,
  notes text,
  changed_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_staff_history_staff ON public.staff_history (staff_id, changed_at DESC);

-- -----------------------------------------------------------------------------
-- RLS
-- -----------------------------------------------------------------------------

ALTER TABLE public.staff_compensation ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.staff_social_contributions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.staff_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.staff_cost_allocations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.staff_arabic_profile ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.staff_hr_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.staff_history ENABLE ROW LEVEL SECURITY;

DO $$
DECLARE r text;
BEGIN
  FOR r IN SELECT unnest(ARRAY[
    'staff_compensation','staff_social_contributions','staff_documents',
    'staff_cost_allocations','staff_arabic_profile','staff_hr_notes','staff_history'
  ]) LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', r || '_select_staff', r);
    EXECUTE format(
      'CREATE POLICY %I ON public.%I FOR SELECT TO authenticated USING (public.is_back_office_user())',
      r || '_select_staff', r
    );
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', r || '_admin_all', r);
    EXECUTE format(
      'CREATE POLICY %I ON public.%I FOR ALL TO authenticated USING (public.is_user_admin()) WITH CHECK (public.is_user_admin())',
      r || '_admin_all', r
    );
  END LOOP;
END $$;

GRANT SELECT ON public.staff_compensation TO authenticated;
GRANT SELECT ON public.staff_social_contributions TO authenticated;
GRANT SELECT ON public.staff_documents TO authenticated;
GRANT SELECT ON public.staff_cost_allocations TO authenticated;
GRANT SELECT ON public.staff_arabic_profile TO authenticated;
GRANT SELECT ON public.staff_hr_notes TO authenticated;
GRANT SELECT ON public.staff_history TO authenticated;

GRANT ALL ON public.staff_compensation TO service_role;
GRANT ALL ON public.staff_social_contributions TO service_role;
GRANT ALL ON public.staff_documents TO service_role;
GRANT ALL ON public.staff_cost_allocations TO service_role;
GRANT ALL ON public.staff_arabic_profile TO service_role;
GRANT ALL ON public.staff_hr_notes TO service_role;
GRANT ALL ON public.staff_history TO service_role;

NOTIFY pgrst, 'reload schema';
