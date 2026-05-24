-- Métadonnées obligation/formalité — timesheets + timesheet_sessions
-- Idempotent (IF NOT EXISTS) + reload schéma PostgREST
-- npm run db:timesheet-obligation-meta

-- timesheets (entrées enregistrées)
ALTER TABLE public.timesheets ADD COLUMN IF NOT EXISTS obligation_code text;
ALTER TABLE public.timesheets ADD COLUMN IF NOT EXISTS obligation_label text;
ALTER TABLE public.timesheets ADD COLUMN IF NOT EXISTS obligation_category text;

-- timesheet_sessions (chronomètre actif)
ALTER TABLE public.timesheet_sessions
  ADD COLUMN IF NOT EXISTS obligation_id uuid NULL,
  ADD COLUMN IF NOT EXISTS obligation_label text NULL,
  ADD COLUMN IF NOT EXISTS obligation_category text NULL,
  ADD COLUMN IF NOT EXISTS obligation_code text NULL,
  ADD COLUMN IF NOT EXISTS dossier_id uuid NULL,
  ADD COLUMN IF NOT EXISTS mission_id uuid NULL,
  ADD COLUMN IF NOT EXISTS mission_label text NULL,
  ADD COLUMN IF NOT EXISTS task_id uuid NULL,
  ADD COLUMN IF NOT EXISTS task_label text NULL,
  ADD COLUMN IF NOT EXISTS billing_status text DEFAULT 'non_facture',
  ADD COLUMN IF NOT EXISTS amount_ht numeric DEFAULT 0,
  ADD COLUMN IF NOT EXISTS hourly_rate numeric DEFAULT 0;

CREATE INDEX IF NOT EXISTS idx_timesheets_obligation_code ON public.timesheets (obligation_code);
CREATE INDEX IF NOT EXISTS idx_timesheet_sessions_obligation_label ON public.timesheet_sessions (obligation_label);

NOTIFY pgrst, 'reload schema';
