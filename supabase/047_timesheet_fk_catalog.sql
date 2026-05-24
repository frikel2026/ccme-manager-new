-- Corrige les FK timesheet : missions/tâches catalogue (timesheet_missions / timesheet_tasks)
-- au lieu de hr_missions / hr_tasks qui provoquaient les violations FK.
-- npm run db:timesheet-fk-catalog

-- timesheet_sessions.task_id → timesheet_tasks
ALTER TABLE public.timesheet_sessions
  DROP CONSTRAINT IF EXISTS timesheet_sessions_task_id_fkey;

ALTER TABLE public.timesheet_sessions
  ADD CONSTRAINT timesheet_sessions_task_id_fkey
  FOREIGN KEY (task_id) REFERENCES public.timesheet_tasks (id) ON DELETE SET NULL;

-- timesheet_sessions.mission_id → timesheet_missions
ALTER TABLE public.timesheet_sessions
  DROP CONSTRAINT IF EXISTS timesheet_sessions_mission_id_fkey;

ALTER TABLE public.timesheet_sessions
  ADD CONSTRAINT timesheet_sessions_mission_id_fkey
  FOREIGN KEY (mission_id) REFERENCES public.timesheet_missions (id) ON DELETE SET NULL;

-- timesheets (entrées enregistrées)
ALTER TABLE public.timesheets
  DROP CONSTRAINT IF EXISTS timesheets_task_id_fkey;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'timesheet_tasks') THEN
    ALTER TABLE public.timesheets
      ADD CONSTRAINT timesheets_task_id_fkey
      FOREIGN KEY (task_id) REFERENCES public.timesheet_tasks (id) ON DELETE SET NULL;
  END IF;
END $$;

ALTER TABLE public.timesheets
  DROP CONSTRAINT IF EXISTS timesheets_mission_id_fkey;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'timesheet_missions') THEN
    ALTER TABLE public.timesheets
      ADD CONSTRAINT timesheets_mission_id_fkey
      FOREIGN KEY (mission_id) REFERENCES public.timesheet_missions (id) ON DELETE SET NULL;
  END IF;
END $$;

NOTIFY pgrst, 'reload schema';
