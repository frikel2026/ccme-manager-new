-- ============================================================
-- 046: Invoice email delivery, payment reminders, receipts
-- Safe migration: ADD COLUMN IF NOT EXISTS only
-- ============================================================

-- Client billing & send preferences
ALTER TABLE public.clients ADD COLUMN IF NOT EXISTS invoice_send_mode text DEFAULT 'manual';
ALTER TABLE public.clients ADD COLUMN IF NOT EXISTS payment_reminder_mode text DEFAULT 'manual';
ALTER TABLE public.clients ADD COLUMN IF NOT EXISTS billing_email text;
ALTER TABLE public.clients ADD COLUMN IF NOT EXISTS billing_cc_email text;
ALTER TABLE public.clients ADD COLUMN IF NOT EXISTS preferred_invoice_channel text DEFAULT 'email';
ALTER TABLE public.clients ADD COLUMN IF NOT EXISTS default_payment_delay_days integer DEFAULT 30;
ALTER TABLE public.clients ADD COLUMN IF NOT EXISTS allow_automatic_payment_reminders boolean DEFAULT false;
ALTER TABLE public.clients ADD COLUMN IF NOT EXISTS payment_reminder_schedule jsonb;

-- Invoice send / reminder / payment tracking
ALTER TABLE public.invoices ADD COLUMN IF NOT EXISTS send_mode text DEFAULT 'manual';
ALTER TABLE public.invoices ADD COLUMN IF NOT EXISTS send_action text;
ALTER TABLE public.invoices ADD COLUMN IF NOT EXISTS reminder_mode text DEFAULT 'manual';
ALTER TABLE public.invoices ADD COLUMN IF NOT EXISTS email_to text;
ALTER TABLE public.invoices ADD COLUMN IF NOT EXISTS email_cc text;
ALTER TABLE public.invoices ADD COLUMN IF NOT EXISTS auto_send_at timestamptz;
ALTER TABLE public.invoices ADD COLUMN IF NOT EXISTS reminders_enabled boolean DEFAULT false;
ALTER TABLE public.invoices ADD COLUMN IF NOT EXISTS reminder_schedule jsonb;
ALTER TABLE public.invoices ADD COLUMN IF NOT EXISTS last_sent_at timestamptz;
ALTER TABLE public.invoices ADD COLUMN IF NOT EXISTS last_reminder_at timestamptz;
ALTER TABLE public.invoices ADD COLUMN IF NOT EXISTS next_reminder_at timestamptz;
ALTER TABLE public.invoices ADD COLUMN IF NOT EXISTS payment_link text;
ALTER TABLE public.invoices ADD COLUMN IF NOT EXISTS online_payment_provider text;
ALTER TABLE public.invoices ADD COLUMN IF NOT EXISTS online_payment_status text;
ALTER TABLE public.invoices ADD COLUMN IF NOT EXISTS paid_at timestamptz;
ALTER TABLE public.invoices ADD COLUMN IF NOT EXISTS payment_method text;
ALTER TABLE public.invoices ADD COLUMN IF NOT EXISTS payment_reference text;
ALTER TABLE public.invoices ADD COLUMN IF NOT EXISTS receipt_sent_at timestamptz;
ALTER TABLE public.invoices ADD COLUMN IF NOT EXISTS receipt_pdf_url text;
ALTER TABLE public.invoices ADD COLUMN IF NOT EXISTS balance_due numeric(14,2);

-- Extend billing_payments for online payments
ALTER TABLE public.billing_payments ADD COLUMN IF NOT EXISTS payment_provider text;
ALTER TABLE public.billing_payments ADD COLUMN IF NOT EXISTS online_transaction_id text;
ALTER TABLE public.billing_payments ADD COLUMN IF NOT EXISTS proof_url text;

-- Invoice email logs
CREATE TABLE IF NOT EXISTS public.invoice_email_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_id uuid REFERENCES public.invoices(id) ON DELETE CASCADE,
  client_id bigint REFERENCES public.clients(id) ON DELETE SET NULL,
  type text NOT NULL,
  mode text NOT NULL DEFAULT 'manual',
  email_to text,
  email_cc text,
  subject text,
  body_snapshot text,
  status text NOT NULL DEFAULT 'sent',
  error_message text,
  sent_at timestamptz,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_invoice_email_logs_invoice ON public.invoice_email_logs(invoice_id);
CREATE INDEX IF NOT EXISTS idx_invoice_email_logs_sent_at ON public.invoice_email_logs(sent_at DESC);

ALTER TABLE public.invoice_email_logs ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE policyname = 'invoice_email_logs_staff' AND tablename = 'invoice_email_logs'
  ) THEN
    CREATE POLICY invoice_email_logs_staff ON public.invoice_email_logs FOR ALL USING (true);
  END IF;
END $$;

-- Extend invoice status constraint
ALTER TABLE public.invoices DROP CONSTRAINT IF EXISTS invoices_status_check;
ALTER TABLE public.invoices ADD CONSTRAINT invoices_status_check CHECK (status IN (
  'draft', 'issued', 'sent', 'viewed', 'partially_paid', 'paid', 'overdue', 'reminded', 'cancelled'
));

-- Indexes for cron jobs
CREATE INDEX IF NOT EXISTS idx_invoices_auto_send ON public.invoices(auto_send_at)
  WHERE send_mode = 'automatic' AND status NOT IN ('paid', 'cancelled');
CREATE INDEX IF NOT EXISTS idx_invoices_next_reminder ON public.invoices(next_reminder_at)
  WHERE reminder_mode = 'automatic' AND reminders_enabled = true;
