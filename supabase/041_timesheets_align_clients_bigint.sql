-- =============================================================================
-- CCME Manager — Align timesheets with production schema
-- clients.id = bigint (not uuid). Remote timesheets may use work_date.
-- Fixes PostgREST: relationship timesheets ↔ clients
-- =============================================================================

-- worked_on (app) from legacy work_date when present
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'timesheets' AND column_name = 'worked_on'
  ) THEN
    ALTER TABLE public.timesheets ADD COLUMN worked_on date;
    IF EXISTS (
      SELECT 1 FROM information_schema.columns
      WHERE table_schema = 'public' AND table_name = 'timesheets' AND column_name = 'work_date'
    ) THEN
      EXECUTE 'UPDATE public.timesheets SET worked_on = work_date WHERE worked_on IS NULL';
    END IF;
    UPDATE public.timesheets SET worked_on = COALESCE(worked_on, CURRENT_DATE) WHERE worked_on IS NULL;
    ALTER TABLE public.timesheets ALTER COLUMN worked_on SET DEFAULT CURRENT_DATE;
    ALTER TABLE public.timesheets ALTER COLUMN worked_on SET NOT NULL;
  END IF;
END $$;

ALTER TABLE public.timesheets ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();
ALTER TABLE public.timesheets ADD COLUMN IF NOT EXISTS billable boolean NOT NULL DEFAULT true;
ALTER TABLE public.timesheets ADD COLUMN IF NOT EXISTS client_id bigint;
ALTER TABLE public.timesheets ADD COLUMN IF NOT EXISTS dossier_id uuid;
ALTER TABLE public.timesheets ADD COLUMN IF NOT EXISTS obligation_id uuid;
ALTER TABLE public.timesheets ADD COLUMN IF NOT EXISTS mission_id uuid;
ALTER TABLE public.timesheets ADD COLUMN IF NOT EXISTS time_category text NOT NULL DEFAULT 'productive';
ALTER TABLE public.timesheets ADD COLUMN IF NOT EXISTS started_at timestamptz;
ALTER TABLE public.timesheets ADD COLUMN IF NOT EXISTS ended_at timestamptz;
ALTER TABLE public.timesheets ADD COLUMN IF NOT EXISTS is_timer_entry boolean NOT NULL DEFAULT false;

-- FK: client_id bigint → clients.id bigint
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE constraint_schema = 'public'
      AND table_name = 'timesheets'
      AND constraint_name = 'timesheets_client_id_fkey'
  ) THEN
    ALTER TABLE public.timesheets
      ADD CONSTRAINT timesheets_client_id_fkey
      FOREIGN KEY (client_id) REFERENCES public.clients (id) ON DELETE SET NULL;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE constraint_schema = 'public'
      AND table_name = 'timesheets'
      AND constraint_name = 'timesheets_dossier_id_fkey'
  ) THEN
    ALTER TABLE public.timesheets
      ADD CONSTRAINT timesheets_dossier_id_fkey
      FOREIGN KEY (dossier_id) REFERENCES public.dossiers (id) ON DELETE SET NULL;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE constraint_schema = 'public'
      AND table_name = 'timesheets'
      AND constraint_name = 'timesheets_obligation_id_fkey'
  ) THEN
    ALTER TABLE public.timesheets
      ADD CONSTRAINT timesheets_obligation_id_fkey
      FOREIGN KEY (obligation_id) REFERENCES public.obligations (id) ON DELETE SET NULL;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_timesheets_client ON public.timesheets (client_id);
CREATE INDEX IF NOT EXISTS idx_timesheets_staff_date ON public.timesheets (staff_id, worked_on DESC);

NOTIFY pgrst, 'reload schema';
