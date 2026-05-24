-- =============================================================================
-- CCME Manager — FK timesheets → clients, dossiers, obligations, missions, tasks
-- Fixes PostgREST: "Could not find a relationship between 'timesheets' and 'clients'"
-- clients.id is bigint in production — client_id must be bigint (not uuid).
-- =============================================================================

ALTER TABLE public.timesheets ADD COLUMN IF NOT EXISTS client_id bigint;
ALTER TABLE public.timesheets ADD COLUMN IF NOT EXISTS dossier_id uuid;
ALTER TABLE public.timesheets ADD COLUMN IF NOT EXISTS obligation_id uuid;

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

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE constraint_schema = 'public'
      AND table_name = 'timesheets'
      AND constraint_name = 'timesheets_staff_id_fkey'
  ) THEN
    ALTER TABLE public.timesheets
      ADD CONSTRAINT timesheets_staff_id_fkey
      FOREIGN KEY (staff_id) REFERENCES public.staff_profiles (id) ON DELETE CASCADE;
  END IF;
END $$;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'timesheets' AND column_name = 'mission_id'
  ) AND EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'hr_missions'
  ) AND NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE constraint_schema = 'public' AND constraint_name = 'timesheets_mission_id_fkey'
  ) THEN
    ALTER TABLE public.timesheets
      ADD CONSTRAINT timesheets_mission_id_fkey
      FOREIGN KEY (mission_id) REFERENCES public.hr_missions (id) ON DELETE SET NULL;
  END IF;

  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'timesheets' AND column_name = 'task_id'
  ) AND NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE constraint_schema = 'public' AND constraint_name = 'timesheets_task_id_fkey'
  ) THEN
    ALTER TABLE public.timesheets
      ADD CONSTRAINT timesheets_task_id_fkey
      FOREIGN KEY (task_id) REFERENCES public.hr_tasks (id) ON DELETE SET NULL;
  END IF;

  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'timesheets' AND column_name = 'formality_id'
  ) AND NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE constraint_schema = 'public' AND constraint_name = 'timesheets_formality_id_fkey'
  ) THEN
    ALTER TABLE public.timesheets
      ADD CONSTRAINT timesheets_formality_id_fkey
      FOREIGN KEY (formality_id) REFERENCES public.obligations (id) ON DELETE SET NULL;
  END IF;
END $$;

NOTIFY pgrst, 'reload schema';
