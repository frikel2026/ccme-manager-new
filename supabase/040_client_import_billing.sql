-- ============================================================
-- 040: Client Import & Automatic Billing System
-- Safe migration: only adds missing columns and creates new tables
-- ============================================================

-- 1. Extend clients table with missing fields
-- Keep existing columns untouched (raison_sociale, ice, if_fiscal, etc.)

-- Compatibility: add 'name' column for billing system joins
ALTER TABLE public.clients ADD COLUMN IF NOT EXISTS name text;
-- Sync name from raison_sociale for existing rows
UPDATE public.clients SET name = raison_sociale WHERE name IS NULL AND raison_sociale IS NOT NULL;

-- Import & identification
ALTER TABLE public.clients ADD COLUMN IF NOT EXISTS client_code text;
ALTER TABLE public.clients ADD COLUMN IF NOT EXISTS trade_name text;
ALTER TABLE public.clients ADD COLUMN IF NOT EXISTS is_individual boolean DEFAULT false;

-- Contact & address
ALTER TABLE public.clients ADD COLUMN IF NOT EXISTS postal_code text;
ALTER TABLE public.clients ADD COLUMN IF NOT EXISTS country text DEFAULT 'Maroc';
ALTER TABLE public.clients ADD COLUMN IF NOT EXISTS fax text;
ALTER TABLE public.clients ADD COLUMN IF NOT EXISTS website text;
ALTER TABLE public.clients ADD COLUMN IF NOT EXISTS notes text;

-- Legal identifiers (some already exist: ice, rc, if_fiscal, cnss, tp, patente)
ALTER TABLE public.clients ADD COLUMN IF NOT EXISTS rc_city text;
ALTER TABLE public.clients ADD COLUMN IF NOT EXISTS anapec_number text;
ALTER TABLE public.clients ADD COLUMN IF NOT EXISTS legal_representative_cin text;
ALTER TABLE public.clients ADD COLUMN IF NOT EXISTS legal_representative_phone text;
ALTER TABLE public.clients ADD COLUMN IF NOT EXISTS legal_representative_email text;
ALTER TABLE public.clients ADD COLUMN IF NOT EXISTS incorporation_date date;
ALTER TABLE public.clients ADD COLUMN IF NOT EXISTS fiscal_year_start text;
ALTER TABLE public.clients ADD COLUMN IF NOT EXISTS fiscal_year_end text;

-- Tax configuration
ALTER TABLE public.clients ADD COLUMN IF NOT EXISTS income_tax_regime text;
ALTER TABLE public.clients ADD COLUMN IF NOT EXISTS corporate_tax_regime text;
ALTER TABLE public.clients ADD COLUMN IF NOT EXISTS balance_sheet_regime text;
ALTER TABLE public.clients ADD COLUMN IF NOT EXISTS is_subject_to_vat boolean DEFAULT false;
ALTER TABLE public.clients ADD COLUMN IF NOT EXISTS is_subject_to_is boolean DEFAULT false;
ALTER TABLE public.clients ADD COLUMN IF NOT EXISTS is_subject_to_ir boolean DEFAULT false;
ALTER TABLE public.clients ADD COLUMN IF NOT EXISTS is_subject_to_cnss boolean DEFAULT false;
ALTER TABLE public.clients ADD COLUMN IF NOT EXISTS is_subject_to_anapec boolean DEFAULT false;
ALTER TABLE public.clients ADD COLUMN IF NOT EXISTS is_subject_to_wht boolean DEFAULT false;
ALTER TABLE public.clients ADD COLUMN IF NOT EXISTS is_subject_to_local_taxes boolean DEFAULT false;

-- Accounting
ALTER TABLE public.clients ADD COLUMN IF NOT EXISTS accounting_software text;
ALTER TABLE public.clients ADD COLUMN IF NOT EXISTS chart_of_accounts_type text;
ALTER TABLE public.clients ADD COLUMN IF NOT EXISTS accounting_start_date date;
ALTER TABLE public.clients ADD COLUMN IF NOT EXISTS accounting_frequency text;
ALTER TABLE public.clients ADD COLUMN IF NOT EXISTS document_collection_method text;
ALTER TABLE public.clients ADD COLUMN IF NOT EXISTS assigned_accountant_id uuid;
ALTER TABLE public.clients ADD COLUMN IF NOT EXISTS assigned_manager_id uuid;
ALTER TABLE public.clients ADD COLUMN IF NOT EXISTS assigned_reviewer_id uuid;

-- Billing summary
ALTER TABLE public.clients ADD COLUMN IF NOT EXISTS has_active_billing boolean DEFAULT false;
ALTER TABLE public.clients ADD COLUMN IF NOT EXISTS billing_frequency text;
ALTER TABLE public.clients ADD COLUMN IF NOT EXISTS billing_status text DEFAULT 'inactive';
ALTER TABLE public.clients ADD COLUMN IF NOT EXISTS last_invoice_date date;
ALTER TABLE public.clients ADD COLUMN IF NOT EXISTS next_invoice_date date;

-- Import tracking
ALTER TABLE public.clients ADD COLUMN IF NOT EXISTS import_batch_id uuid;
ALTER TABLE public.clients ADD COLUMN IF NOT EXISTS source_file_name text;
ALTER TABLE public.clients ADD COLUMN IF NOT EXISTS raw_import_data jsonb;
ALTER TABLE public.clients ADD COLUMN IF NOT EXISTS imported_at timestamptz;
ALTER TABLE public.clients ADD COLUMN IF NOT EXISTS imported_by uuid;
ALTER TABLE public.clients ADD COLUMN IF NOT EXISTS updated_at timestamptz DEFAULT now();

-- Index on client_code for import lookups
CREATE INDEX IF NOT EXISTS idx_clients_client_code ON public.clients(client_code);
CREATE INDEX IF NOT EXISTS idx_clients_ice ON public.clients(ice);
CREATE INDEX IF NOT EXISTS idx_clients_if ON public.clients(if_fiscal);

-- ============================================================
-- 2. Client Billing Settings
-- ============================================================
CREATE TABLE IF NOT EXISTS public.client_billing_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id bigint NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  monthly_fee_ht numeric(12,2) DEFAULT 0,
  billing_frequency text DEFAULT 'monthly' CHECK (billing_frequency IN ('monthly', 'quarterly', 'annual')),
  vat_rate numeric(5,2) DEFAULT 20,
  apply_vat boolean DEFAULT true,
  invoice_generation_day integer DEFAULT 1,
  payment_terms_days integer DEFAULT 30,
  billing_start_date date,
  billing_end_date date,
  billing_status text DEFAULT 'active' CHECK (billing_status IN ('active', 'paused', 'stopped')),
  annual_balance_sheet_fee_ht numeric(12,2) DEFAULT 0,
  annual_pv_fee_ht numeric(12,2) DEFAULT 0,
  annual_tax_package_fee_ht numeric(12,2) DEFAULT 0,
  annual_legal_followup_fee_ht numeric(12,2) DEFAULT 0,
  annual_other_fee_ht numeric(12,2) DEFAULT 0,
  annual_other_fee_description text,
  default_payment_method text DEFAULT 'bank_transfer',
  notes text,
  created_by uuid,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(client_id)
);

ALTER TABLE public.client_billing_settings ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'client_billing_settings_staff' AND tablename = 'client_billing_settings') THEN
    CREATE POLICY client_billing_settings_staff ON public.client_billing_settings FOR ALL USING (true);
  END IF;
END $$;

-- ============================================================
-- 3. Client Extra Fees
-- ============================================================
CREATE TABLE IF NOT EXISTS public.client_extra_fees (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id bigint NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text,
  amount_ht numeric(12,2) NOT NULL DEFAULT 0,
  vat_rate numeric(5,2) DEFAULT 20,
  fee_date date DEFAULT CURRENT_DATE,
  invoice_status text DEFAULT 'not_invoiced' CHECK (invoice_status IN ('not_invoiced', 'invoiced', 'cancelled')),
  invoice_id uuid,
  created_by uuid,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE public.client_extra_fees ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'client_extra_fees_staff' AND tablename = 'client_extra_fees') THEN
    CREATE POLICY client_extra_fees_staff ON public.client_extra_fees FOR ALL USING (true);
  END IF;
END $$;

-- ============================================================
-- 4. Client Portal Credentials (encrypted)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.client_portal_credentials (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id bigint NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  portal_type text NOT NULL CHECK (portal_type IN ('dgi', 'dgi_admin', 'cnss', 'anapec', 'other')),
  login text,
  password_encrypted text,
  password_hint text,
  portal_url text,
  notes text,
  authorization_confirmed boolean DEFAULT false,
  authorization_date date,
  authorization_document_url text,
  authorization_notes text,
  last_verified_at timestamptz,
  last_updated_at timestamptz,
  created_by uuid,
  updated_by uuid,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE public.client_portal_credentials ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'client_portal_credentials_staff' AND tablename = 'client_portal_credentials') THEN
    CREATE POLICY client_portal_credentials_staff ON public.client_portal_credentials FOR ALL USING (true);
  END IF;
END $$;

-- ============================================================
-- 5. Credential Audit Logs
-- ============================================================
CREATE TABLE IF NOT EXISTS public.credential_audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id bigint REFERENCES public.clients(id),
  credential_id uuid REFERENCES public.client_portal_credentials(id),
  action text NOT NULL CHECK (action IN ('created', 'updated', 'viewed', 'copied', 'deleted')),
  performed_by uuid,
  performed_at timestamptz DEFAULT now(),
  ip_address text,
  user_agent text
);

ALTER TABLE public.credential_audit_logs ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'credential_audit_logs_staff' AND tablename = 'credential_audit_logs') THEN
    CREATE POLICY credential_audit_logs_staff ON public.credential_audit_logs FOR ALL USING (true);
  END IF;
END $$;

-- ============================================================
-- 6. Client Import Batches
-- ============================================================
CREATE TABLE IF NOT EXISTS public.client_import_batches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  file_name text NOT NULL,
  total_rows integer DEFAULT 0,
  created_count integer DEFAULT 0,
  updated_count integer DEFAULT 0,
  skipped_count integer DEFAULT 0,
  error_count integer DEFAULT 0,
  warning_count integer DEFAULT 0,
  status text DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'completed', 'failed')),
  imported_by uuid,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE public.client_import_batches ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'client_import_batches_staff' AND tablename = 'client_import_batches') THEN
    CREATE POLICY client_import_batches_staff ON public.client_import_batches FOR ALL USING (true);
  END IF;
END $$;

-- ============================================================
-- 7. Client Import Logs
-- ============================================================
CREATE TABLE IF NOT EXISTS public.client_import_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  batch_id uuid REFERENCES public.client_import_batches(id) ON DELETE CASCADE,
  row_number integer,
  client_code text,
  company_name text,
  status text DEFAULT 'pending' CHECK (status IN ('created', 'updated', 'skipped', 'error', 'warning', 'pending')),
  message text,
  raw_data jsonb,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE public.client_import_logs ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'client_import_logs_staff' AND tablename = 'client_import_logs') THEN
    CREATE POLICY client_import_logs_staff ON public.client_import_logs FOR ALL USING (true);
  END IF;
END $$;

-- ============================================================
-- 8. Recurring Invoice Runs
-- ============================================================
CREATE TABLE IF NOT EXISTS public.recurring_invoice_runs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  period_type text NOT NULL CHECK (period_type IN ('monthly', 'quarterly', 'annual')),
  period_start date NOT NULL,
  period_end date NOT NULL,
  status text DEFAULT 'draft' CHECK (status IN ('draft', 'generated', 'validated', 'cancelled')),
  total_clients integer DEFAULT 0,
  total_invoices_generated integer DEFAULT 0,
  total_amount numeric(14,2) DEFAULT 0,
  generated_by uuid,
  generated_at timestamptz,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE public.recurring_invoice_runs ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'recurring_invoice_runs_staff' AND tablename = 'recurring_invoice_runs') THEN
    CREATE POLICY recurring_invoice_runs_staff ON public.recurring_invoice_runs FOR ALL USING (true);
  END IF;
END $$;

-- ============================================================
-- 9. Extend invoices with recurring billing fields
-- ============================================================
ALTER TABLE public.invoices ADD COLUMN IF NOT EXISTS billing_source text;
ALTER TABLE public.invoices ADD COLUMN IF NOT EXISTS billing_period_start date;
ALTER TABLE public.invoices ADD COLUMN IF NOT EXISTS billing_period_end date;
ALTER TABLE public.invoices ADD COLUMN IF NOT EXISTS recurring_run_id uuid;
ALTER TABLE public.invoices ADD COLUMN IF NOT EXISTS is_recurring_invoice boolean DEFAULT false;
