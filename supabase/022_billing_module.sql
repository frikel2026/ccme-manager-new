-- =============================================================================
-- CCME Manager — Module Facturation / Gestion commerciale
-- Étend invoices existantes + nouvelles tables billing_*
-- npm run db:activate-billing
-- =============================================================================

-- Extend existing invoices (do not drop)
ALTER TABLE public.invoices ADD COLUMN IF NOT EXISTS document_type text NOT NULL DEFAULT 'invoice'
  CHECK (document_type IN ('invoice','credit_note'));
ALTER TABLE public.invoices ADD COLUMN IF NOT EXISTS quote_id uuid;
ALTER TABLE public.invoices ADD COLUMN IF NOT EXISTS discount_amount numeric(14,2) NOT NULL DEFAULT 0;
ALTER TABLE public.invoices ADD COLUMN IF NOT EXISTS discount_pct numeric(5,2) NOT NULL DEFAULT 0;
ALTER TABLE public.invoices ADD COLUMN IF NOT EXISTS stamp_duty numeric(14,2) NOT NULL DEFAULT 0;
ALTER TABLE public.invoices ADD COLUMN IF NOT EXISTS withholding_tax numeric(14,2) NOT NULL DEFAULT 0;
ALTER TABLE public.invoices ADD COLUMN IF NOT EXISTS notes text;
ALTER TABLE public.invoices ADD COLUMN IF NOT EXISTS sent_at timestamptz;
ALTER TABLE public.invoices ADD COLUMN IF NOT EXISTS payment_terms_days integer DEFAULT 30;

ALTER TABLE public.invoices DROP CONSTRAINT IF EXISTS invoices_status_check;
ALTER TABLE public.invoices ADD CONSTRAINT invoices_status_check CHECK (status IN (
  'draft','sent','partially_paid','paid','overdue','cancelled'
));

ALTER TABLE public.invoice_lines ADD COLUMN IF NOT EXISTS article_id uuid;
ALTER TABLE public.invoice_lines ADD COLUMN IF NOT EXISTS unit text DEFAULT 'u';
ALTER TABLE public.invoice_lines ADD COLUMN IF NOT EXISTS line_type text DEFAULT 'service';

-- -----------------------------------------------------------------------------
-- billing_quotes (devis)
-- -----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.billing_quotes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL DEFAULT '00000000-0000-4000-8000-000000000001'::uuid,
  client_id uuid REFERENCES public.clients (id) ON DELETE SET NULL,
  dossier_id uuid REFERENCES public.dossiers (id) ON DELETE SET NULL,
  number text,
  issue_date date NOT NULL DEFAULT current_date,
  valid_until date,
  status text NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft','sent','accepted','rejected','expired','converted')),
  currency text NOT NULL DEFAULT 'MAD',
  subtotal numeric(14,2) NOT NULL DEFAULT 0,
  discount_amount numeric(14,2) NOT NULL DEFAULT 0,
  vat_amount numeric(14,2) NOT NULL DEFAULT 0,
  total numeric(14,2) NOT NULL DEFAULT 0,
  notes text,
  converted_invoice_id uuid,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_by uuid REFERENCES public.staff_profiles (id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.billing_quote_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  quote_id uuid NOT NULL REFERENCES public.billing_quotes (id) ON DELETE CASCADE,
  article_id uuid,
  description text NOT NULL,
  quantity numeric(12,3) NOT NULL DEFAULT 1,
  unit text DEFAULT 'u',
  unit_price numeric(14,2) NOT NULL DEFAULT 0,
  vat_rate numeric(5,2) NOT NULL DEFAULT 20,
  amount_ht numeric(14,2) NOT NULL DEFAULT 0,
  vat_amount numeric(14,2) NOT NULL DEFAULT 0,
  amount_ttc numeric(14,2) NOT NULL DEFAULT 0,
  position integer NOT NULL DEFAULT 1
);

CREATE INDEX IF NOT EXISTS idx_billing_quotes_client ON public.billing_quotes (client_id);
CREATE INDEX IF NOT EXISTS idx_billing_quotes_status ON public.billing_quotes (status);

DROP TRIGGER IF EXISTS trg_billing_quotes_updated_at ON public.billing_quotes;
CREATE TRIGGER trg_billing_quotes_updated_at BEFORE UPDATE ON public.billing_quotes
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- Link quotes to invoices
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'invoices_quote_id_fkey'
  ) THEN
    ALTER TABLE public.invoices
      ADD CONSTRAINT invoices_quote_id_fkey
      FOREIGN KEY (quote_id) REFERENCES public.billing_quotes (id) ON DELETE SET NULL;
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'billing_quotes_converted_invoice_fkey'
  ) THEN
    ALTER TABLE public.billing_quotes
      ADD CONSTRAINT billing_quotes_converted_invoice_fkey
      FOREIGN KEY (converted_invoice_id) REFERENCES public.invoices (id) ON DELETE SET NULL;
  END IF;
END $$;

-- -----------------------------------------------------------------------------
-- billing_invoices — view alias table OR sync; use invoices as source of truth
-- billing_invoice_items maps to invoice_lines
-- -----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.billing_invoices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL DEFAULT '00000000-0000-4000-8000-000000000001'::uuid,
  legacy_invoice_id uuid UNIQUE REFERENCES public.invoices (id) ON DELETE SET NULL,
  client_id uuid REFERENCES public.clients (id) ON DELETE SET NULL,
  dossier_id uuid REFERENCES public.dossiers (id) ON DELETE SET NULL,
  quote_id uuid REFERENCES public.billing_quotes (id) ON DELETE SET NULL,
  number text,
  issue_date date NOT NULL DEFAULT current_date,
  due_date date,
  status text NOT NULL DEFAULT 'draft',
  document_type text NOT NULL DEFAULT 'invoice',
  currency text NOT NULL DEFAULT 'MAD',
  subtotal numeric(14,2) NOT NULL DEFAULT 0,
  discount_amount numeric(14,2) NOT NULL DEFAULT 0,
  vat_amount numeric(14,2) NOT NULL DEFAULT 0,
  total numeric(14,2) NOT NULL DEFAULT 0,
  paid_amount numeric(14,2) NOT NULL DEFAULT 0,
  notes text,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_by uuid REFERENCES public.staff_profiles (id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.billing_invoice_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  billing_invoice_id uuid NOT NULL REFERENCES public.billing_invoices (id) ON DELETE CASCADE,
  legacy_line_id uuid REFERENCES public.invoice_lines (id) ON DELETE SET NULL,
  article_id uuid,
  description text NOT NULL,
  quantity numeric(12,3) NOT NULL DEFAULT 1,
  unit text DEFAULT 'u',
  unit_price numeric(14,2) NOT NULL DEFAULT 0,
  vat_rate numeric(5,2) NOT NULL DEFAULT 20,
  amount_ht numeric(14,2) NOT NULL DEFAULT 0,
  vat_amount numeric(14,2) NOT NULL DEFAULT 0,
  amount_ttc numeric(14,2) NOT NULL DEFAULT 0,
  position integer NOT NULL DEFAULT 1
);

CREATE INDEX IF NOT EXISTS idx_billing_invoices_client ON public.billing_invoices (client_id);
CREATE INDEX IF NOT EXISTS idx_billing_invoices_status ON public.billing_invoices (status);
CREATE INDEX IF NOT EXISTS idx_billing_invoices_due ON public.billing_invoices (due_date);

DROP TRIGGER IF EXISTS trg_billing_invoices_updated_at ON public.billing_invoices;
CREATE TRIGGER trg_billing_invoices_updated_at BEFORE UPDATE ON public.billing_invoices
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- -----------------------------------------------------------------------------
-- billing_payments
-- -----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.billing_payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL DEFAULT '00000000-0000-4000-8000-000000000001'::uuid,
  client_id uuid REFERENCES public.clients (id) ON DELETE SET NULL,
  invoice_id uuid REFERENCES public.invoices (id) ON DELETE SET NULL,
  billing_invoice_id uuid REFERENCES public.billing_invoices (id) ON DELETE SET NULL,
  amount numeric(14,2) NOT NULL,
  currency text NOT NULL DEFAULT 'MAD',
  payment_date date NOT NULL DEFAULT current_date,
  method text NOT NULL DEFAULT 'bank_transfer'
    CHECK (method IN ('cash','bank_transfer','cheque','lcn','online','card','other')),
  reference text,
  bank text,
  attachment_url text,
  status text NOT NULL DEFAULT 'completed' CHECK (status IN ('pending','completed','failed','refunded')),
  notes text,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_by uuid REFERENCES public.staff_profiles (id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_billing_payments_invoice ON public.billing_payments (invoice_id);
CREATE INDEX IF NOT EXISTS idx_billing_payments_client ON public.billing_payments (client_id);

DROP TRIGGER IF EXISTS trg_billing_payments_updated_at ON public.billing_payments;
CREATE TRIGGER trg_billing_payments_updated_at BEFORE UPDATE ON public.billing_payments
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- -----------------------------------------------------------------------------
-- billing_cheques_lcn
-- -----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.billing_cheques_lcn (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL DEFAULT '00000000-0000-4000-8000-000000000001'::uuid,
  client_id uuid REFERENCES public.clients (id) ON DELETE SET NULL,
  payment_id uuid REFERENCES public.billing_payments (id) ON DELETE SET NULL,
  instrument_type text NOT NULL CHECK (instrument_type IN ('cheque','lcn')),
  direction text NOT NULL CHECK (direction IN ('received','issued')),
  amount numeric(14,2) NOT NULL,
  due_date date NOT NULL,
  bank text,
  reference text,
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending','deposited','cashed','rejected','cancelled')),
  attachment_url text,
  alert_before_days integer DEFAULT 3,
  notes text,
  created_by uuid REFERENCES public.staff_profiles (id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_billing_cheques_due ON public.billing_cheques_lcn (due_date, status);

DROP TRIGGER IF EXISTS trg_billing_cheques_lcn_updated_at ON public.billing_cheques_lcn;
CREATE TRIGGER trg_billing_cheques_lcn_updated_at BEFORE UPDATE ON public.billing_cheques_lcn
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- -----------------------------------------------------------------------------
-- billing_articles
-- -----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.billing_articles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL DEFAULT '00000000-0000-4000-8000-000000000001'::uuid,
  name text NOT NULL,
  description text,
  article_type text NOT NULL DEFAULT 'service' CHECK (article_type IN ('product','service')),
  unit text NOT NULL DEFAULT 'u',
  selling_price numeric(14,2) NOT NULL DEFAULT 0,
  purchase_price numeric(14,2) NOT NULL DEFAULT 0,
  vat_rate numeric(5,2) NOT NULL DEFAULT 20,
  account_code text,
  stock_quantity numeric(14,3) NOT NULL DEFAULT 0,
  stock_min numeric(14,3) NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_by uuid REFERENCES public.staff_profiles (id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_billing_articles_active ON public.billing_articles (is_active);

DROP TRIGGER IF EXISTS trg_billing_articles_updated_at ON public.billing_articles;
CREATE TRIGGER trg_billing_articles_updated_at BEFORE UPDATE ON public.billing_articles
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

ALTER TABLE public.invoice_lines
  DROP CONSTRAINT IF EXISTS invoice_lines_article_id_fkey;
ALTER TABLE public.invoice_lines
  ADD CONSTRAINT invoice_lines_article_id_fkey
  FOREIGN KEY (article_id) REFERENCES public.billing_articles (id) ON DELETE SET NULL;

-- -----------------------------------------------------------------------------
-- billing_stock_movements
-- -----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.billing_stock_movements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL DEFAULT '00000000-0000-4000-8000-000000000001'::uuid,
  article_id uuid NOT NULL REFERENCES public.billing_articles (id) ON DELETE CASCADE,
  movement_type text NOT NULL CHECK (movement_type IN ('entry','exit','adjustment','inventory')),
  quantity numeric(14,3) NOT NULL,
  warehouse text DEFAULT 'principal',
  reference text,
  notes text,
  created_by uuid REFERENCES public.staff_profiles (id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_billing_stock_article ON public.billing_stock_movements (article_id, created_at DESC);

-- -----------------------------------------------------------------------------
-- billing_expenses (achats & dépenses)
-- -----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.billing_expenses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL DEFAULT '00000000-0000-4000-8000-000000000001'::uuid,
  supplier_name text,
  client_id uuid REFERENCES public.clients (id) ON DELETE SET NULL,
  expense_type text NOT NULL DEFAULT 'expense' CHECK (expense_type IN ('supplier_invoice','expense','purchase')),
  reference text,
  issue_date date NOT NULL DEFAULT current_date,
  due_date date,
  amount_ht numeric(14,2) NOT NULL DEFAULT 0,
  vat_rate numeric(5,2) NOT NULL DEFAULT 20,
  vat_amount numeric(14,2) NOT NULL DEFAULT 0,
  amount_ttc numeric(14,2) NOT NULL DEFAULT 0,
  vat_deductible boolean NOT NULL DEFAULT true,
  payment_status text NOT NULL DEFAULT 'unpaid' CHECK (payment_status IN ('unpaid','partial','paid')),
  attachment_url text,
  ocr_status text DEFAULT 'none' CHECK (ocr_status IN ('none','pending','done','failed')),
  accounting_link_id uuid,
  notes text,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_by uuid REFERENCES public.staff_profiles (id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS trg_billing_expenses_updated_at ON public.billing_expenses;
CREATE TRIGGER trg_billing_expenses_updated_at BEFORE UPDATE ON public.billing_expenses
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- -----------------------------------------------------------------------------
-- billing_client_credit_limits
-- -----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.billing_client_credit_limits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL DEFAULT '00000000-0000-4000-8000-000000000001'::uuid,
  client_id uuid NOT NULL REFERENCES public.clients (id) ON DELETE CASCADE,
  credit_limit numeric(14,2) NOT NULL DEFAULT 0,
  current_balance numeric(14,2) NOT NULL DEFAULT 0,
  risk_level text NOT NULL DEFAULT 'low' CHECK (risk_level IN ('low','medium','high')),
  aging_0_30 numeric(14,2) NOT NULL DEFAULT 0,
  aging_31_60 numeric(14,2) NOT NULL DEFAULT 0,
  aging_61_90 numeric(14,2) NOT NULL DEFAULT 0,
  aging_90_plus numeric(14,2) NOT NULL DEFAULT 0,
  notes text,
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (client_id)
);

-- -----------------------------------------------------------------------------
-- RLS — TODO: tighten per-organization in production
-- -----------------------------------------------------------------------------

DO $$
DECLARE r record;
BEGIN
  FOR r IN
    SELECT t FROM unnest(ARRAY[
      'billing_quotes','billing_quote_items','billing_invoices','billing_invoice_items',
      'billing_payments','billing_cheques_lcn','billing_articles','billing_stock_movements',
      'billing_expenses','billing_client_credit_limits'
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

NOTIFY pgrst, 'reload schema';
