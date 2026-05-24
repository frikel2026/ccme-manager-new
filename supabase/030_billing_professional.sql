-- ============================================================
-- 030: Professional Billing Module - Company Settings, Payment Receipts, Communication History
-- ============================================================

-- Company branding settings
CREATE TABLE IF NOT EXISTS public.company_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid,
  company_name text NOT NULL DEFAULT 'Consulting Maghreb Expertise',
  logo_url text,
  stamp_url text,
  signature_url text,
  address text DEFAULT 'Casablanca, Maroc',
  phone text DEFAULT '0660040804 / 0644080749',
  email text DEFAULT 'info@ccme.ma',
  website text DEFAULT 'www.ccme.ma',
  ice text,
  if_number text,
  rc text,
  cnss text,
  tp text,
  bank_details jsonb DEFAULT '{}',
  show_stamp_default boolean DEFAULT true,
  show_signature_default boolean DEFAULT true,
  footer_text text DEFAULT 'Consulting Maghreb Expertise - Société de conseil en gestion et expertise comptable',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE public.company_settings ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'company_settings_staff' AND tablename = 'company_settings') THEN
    CREATE POLICY company_settings_staff ON public.company_settings FOR ALL USING (true);
  END IF;
END $$;

-- Payment receipts
CREATE TABLE IF NOT EXISTS public.payment_receipts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid,
  client_id bigint REFERENCES public.clients(id),
  invoice_id uuid REFERENCES public.invoices(id),
  receipt_number text NOT NULL,
  payment_date date NOT NULL DEFAULT CURRENT_DATE,
  payment_method text NOT NULL DEFAULT 'bank_transfer',
  amount_paid numeric(12,2) NOT NULL DEFAULT 0,
  remaining_amount numeric(12,2) DEFAULT 0,
  payment_reference text,
  notes text,
  pdf_url text,
  show_stamp boolean DEFAULT true,
  show_signature boolean DEFAULT true,
  status text DEFAULT 'completed',
  created_by uuid,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE public.payment_receipts ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'payment_receipts_staff' AND tablename = 'payment_receipts') THEN
    CREATE POLICY payment_receipts_staff ON public.payment_receipts FOR ALL USING (true);
  END IF;
END $$;

-- Document sending logs
CREATE TABLE IF NOT EXISTS public.document_sending_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid,
  client_id bigint REFERENCES public.clients(id),
  document_id uuid,
  document_type text NOT NULL,
  document_number text,
  sending_method text NOT NULL,
  recipient_email text,
  recipient_phone text,
  message_subject text,
  message_body text,
  pdf_url text,
  status text DEFAULT 'prepared',
  error_message text,
  sent_by uuid,
  sent_at timestamptz,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE public.document_sending_logs ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'sending_logs_staff' AND tablename = 'document_sending_logs') THEN
    CREATE POLICY sending_logs_staff ON public.document_sending_logs FOR ALL USING (true);
  END IF;
END $$;

-- Add pdf_url column to invoices if not exists
ALTER TABLE public.invoices ADD COLUMN IF NOT EXISTS pdf_url text;
ALTER TABLE public.invoices ADD COLUMN IF NOT EXISTS show_stamp boolean DEFAULT true;
ALTER TABLE public.invoices ADD COLUMN IF NOT EXISTS show_signature boolean DEFAULT true;

-- Add pdf_url to billing_quotes if not exists
ALTER TABLE public.billing_quotes ADD COLUMN IF NOT EXISTS pdf_url text;
ALTER TABLE public.billing_quotes ADD COLUMN IF NOT EXISTS show_stamp boolean DEFAULT true;
ALTER TABLE public.billing_quotes ADD COLUMN IF NOT EXISTS show_signature boolean DEFAULT true;
ALTER TABLE public.billing_quotes ADD COLUMN IF NOT EXISTS notes text;

-- Proforma support: use invoices table with document_type = 'proforma'
-- No new table needed, just add proforma to the types

-- Insert default company settings if not exists
INSERT INTO public.company_settings (company_name, phone, email)
VALUES ('Consulting Maghreb Expertise', '0660040804 / 0644080749', 'info@ccme.ma')
ON CONFLICT DO NOTHING;

-- Create storage buckets (these would be created via Supabase dashboard or API)
-- billing-documents: for generated PDFs
-- company-assets: for logo, stamp, signature
