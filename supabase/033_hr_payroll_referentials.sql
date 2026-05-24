-- =============================================================================
-- CCME Manager — Référentiels RH & Paie
-- Migration idempotente
-- =============================================================================

CREATE OR REPLACE FUNCTION public.touch_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;

-- -----------------------------------------------------------------------------
-- 1. hr_departments (avant sections pour FK)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.hr_departments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL,
  name text NOT NULL,
  description text,
  manager_id uuid REFERENCES public.staff_profiles (id) ON DELETE SET NULL,
  is_active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_hr_departments_code ON public.hr_departments (code);

-- -----------------------------------------------------------------------------
-- 2. hr_categories
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.hr_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL,
  name text NOT NULL,
  description text,
  is_active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_hr_categories_code ON public.hr_categories (code);

-- -----------------------------------------------------------------------------
-- 3. hr_sections
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.hr_sections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL,
  name text NOT NULL,
  description text,
  department_id uuid REFERENCES public.hr_departments (id) ON DELETE SET NULL,
  is_active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_hr_sections_code ON public.hr_sections (code);

-- -----------------------------------------------------------------------------
-- 4. hr_functions
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.hr_functions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL,
  name text NOT NULL,
  description text,
  category_id uuid REFERENCES public.hr_categories (id) ON DELETE SET NULL,
  is_active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_hr_functions_code ON public.hr_functions (code);

-- -----------------------------------------------------------------------------
-- 5. payroll_types
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.payroll_types (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL,
  name text NOT NULL,
  description text,
  periodicity text DEFAULT 'monthly',
  is_active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_payroll_types_code ON public.payroll_types (code);

-- -----------------------------------------------------------------------------
-- 6. hr_groups
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.hr_groups (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL,
  name text NOT NULL,
  description text,
  is_active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_hr_groups_code ON public.hr_groups (code);

-- -----------------------------------------------------------------------------
-- 7. hr_banks (référentiel paie — distinct facturation)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.hr_banks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL,
  name text NOT NULL,
  swift_code text,
  rib_prefix text,
  address text,
  is_active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_hr_banks_code ON public.hr_banks (code);

-- -----------------------------------------------------------------------------
-- 8. accounting_plan
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.accounting_plan (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  account_number text NOT NULL,
  account_name text NOT NULL,
  account_type text,
  description text,
  is_active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_accounting_plan_number ON public.accounting_plan (account_number);

-- -----------------------------------------------------------------------------
-- 9. payroll_items
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.payroll_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL,
  name text NOT NULL,
  item_type text NOT NULL DEFAULT 'gain',
  calculation_type text DEFAULT 'fixed',
  amount numeric(12,2),
  rate numeric(8,4),
  taxable boolean DEFAULT true,
  cnss_subject boolean DEFAULT true,
  amo_subject boolean DEFAULT true,
  ir_subject boolean DEFAULT true,
  accounting_account_id uuid REFERENCES public.accounting_plan (id) ON DELETE SET NULL,
  is_active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_payroll_items_code ON public.payroll_items (code);

-- -----------------------------------------------------------------------------
-- 10. insurance_companies
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.insurance_companies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL,
  name text NOT NULL,
  contact_name text,
  phone text,
  email text,
  address text,
  contract_number text,
  is_active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_insurance_companies_code ON public.insurance_companies (code);

-- -----------------------------------------------------------------------------
-- 11. benefit_items
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.benefit_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL,
  name text NOT NULL,
  description text,
  benefit_type text,
  taxable boolean DEFAULT false,
  cnss_subject boolean DEFAULT false,
  amo_subject boolean DEFAULT false,
  ir_subject boolean DEFAULT false,
  is_active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_benefit_items_code ON public.benefit_items (code);

-- -----------------------------------------------------------------------------
-- 12. hr_projects
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.hr_projects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL,
  name text NOT NULL,
  client_id bigint,
  description text,
  start_date date,
  end_date date,
  status text DEFAULT 'active',
  is_active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_hr_projects_code ON public.hr_projects (code);

-- -----------------------------------------------------------------------------
-- 13. hr_tasks
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.hr_tasks_ref (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL,
  name text NOT NULL,
  project_id uuid REFERENCES public.hr_projects (id) ON DELETE SET NULL,
  description text,
  default_duration numeric(8,2),
  is_billable boolean DEFAULT false,
  is_active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_hr_tasks_ref_code ON public.hr_tasks_ref (code);

-- -----------------------------------------------------------------------------
-- 14. leave_categories
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.leave_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL,
  name text NOT NULL,
  description text,
  annual_days integer DEFAULT 0,
  is_paid boolean DEFAULT true,
  is_active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_leave_categories_code ON public.leave_categories (code);

-- Triggers updated_at
DO $$
DECLARE t text;
BEGIN
  FOR t IN SELECT unnest(ARRAY[
    'hr_departments','hr_categories','hr_sections','hr_functions','payroll_types',
    'hr_groups','hr_banks','accounting_plan','payroll_items','insurance_companies',
    'benefit_items','hr_projects','hr_tasks_ref','leave_categories'
  ]) LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS trg_%s_updated_at ON public.%I', t, t);
    EXECUTE format(
      'CREATE TRIGGER trg_%s_updated_at BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at()',
      t, t
    );
  END LOOP;
END $$;

-- RLS
DO $$
DECLARE t text;
BEGIN
  FOR t IN SELECT unnest(ARRAY[
    'hr_departments','hr_categories','hr_sections','hr_functions','payroll_types',
    'hr_groups','hr_banks','accounting_plan','payroll_items','insurance_companies',
    'benefit_items','hr_projects','hr_tasks_ref','leave_categories'
  ]) LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('DROP POLICY IF EXISTS %I_select ON public.%I', t, t);
    EXECUTE format(
      'CREATE POLICY %I_select ON public.%I FOR SELECT TO authenticated USING (public.is_back_office_user())',
      t, t
    );
    EXECUTE format('DROP POLICY IF EXISTS %I_admin ON public.%I', t, t);
    EXECUTE format(
      'CREATE POLICY %I_admin ON public.%I FOR ALL TO authenticated USING (public.is_user_admin()) WITH CHECK (public.is_user_admin())',
      t, t
    );
    EXECUTE format('GRANT SELECT ON public.%I TO authenticated', t);
    EXECUTE format('GRANT ALL ON public.%I TO service_role', t);
  END LOOP;
END $$;

NOTIFY pgrst, 'reload schema';
