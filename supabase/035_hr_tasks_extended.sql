-- =============================================================================
-- CCME Manager — Tâches RH (création si absente + extension)
-- Idempotent
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.hr_tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL DEFAULT '00000000-0000-4000-8000-000000000001'::uuid,
  mission_id uuid,
  title text NOT NULL,
  description text,
  assigned_to uuid REFERENCES public.staff_profiles (id) ON DELETE SET NULL,
  created_by uuid REFERENCES public.staff_profiles (id) ON DELETE SET NULL,
  client_id uuid,
  dossier_id uuid,
  obligation_id uuid,
  status text NOT NULL DEFAULT 'todo',
  priority text NOT NULL DEFAULT 'medium',
  due_date date,
  completed_at timestamptz,
  depends_on uuid,
  attachments jsonb NOT NULL DEFAULT '[]'::jsonb,
  comments jsonb NOT NULL DEFAULT '[]'::jsonb,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  task_type text DEFAULT 'internal',
  start_date date,
  estimated_minutes integer DEFAULT 0,
  spent_minutes integer DEFAULT 0,
  recurrence_rule text,
  comments_count integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.hr_tasks ADD COLUMN IF NOT EXISTS task_type text DEFAULT 'internal';
ALTER TABLE public.hr_tasks ADD COLUMN IF NOT EXISTS start_date date;
ALTER TABLE public.hr_tasks ADD COLUMN IF NOT EXISTS estimated_minutes integer DEFAULT 0;
ALTER TABLE public.hr_tasks ADD COLUMN IF NOT EXISTS spent_minutes integer DEFAULT 0;
ALTER TABLE public.hr_tasks ADD COLUMN IF NOT EXISTS recurrence_rule text;
ALTER TABLE public.hr_tasks ADD COLUMN IF NOT EXISTS comments_count integer NOT NULL DEFAULT 0;

ALTER TABLE public.timesheets ADD COLUMN IF NOT EXISTS task_id uuid REFERENCES public.hr_tasks (id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS idx_timesheets_task_id ON public.timesheets (task_id);

ALTER TABLE public.hr_tasks DROP CONSTRAINT IF EXISTS hr_tasks_status_check;
ALTER TABLE public.hr_tasks ADD CONSTRAINT hr_tasks_status_check CHECK (
  status IN (
    'todo', 'in_progress', 'waiting_client', 'blocked', 'reviewed',
    'completed', 'archived', 'cancelled'
  )
);

CREATE INDEX IF NOT EXISTS idx_hr_tasks_assigned_status ON public.hr_tasks (assigned_to, status);
CREATE INDEX IF NOT EXISTS idx_hr_tasks_type ON public.hr_tasks (task_type);
CREATE INDEX IF NOT EXISTS idx_hr_tasks_due_date ON public.hr_tasks (due_date);
CREATE INDEX IF NOT EXISTS idx_hr_tasks_client ON public.hr_tasks (client_id);
CREATE INDEX IF NOT EXISTS idx_hr_tasks_obligation ON public.hr_tasks (obligation_id);

CREATE TABLE IF NOT EXISTS public.hr_task_comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  task_id uuid NOT NULL REFERENCES public.hr_tasks (id) ON DELETE CASCADE,
  user_id uuid REFERENCES public.staff_profiles (id) ON DELETE SET NULL,
  comment text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_hr_task_comments_task ON public.hr_task_comments (task_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.hr_task_activity (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  task_id uuid NOT NULL REFERENCES public.hr_tasks (id) ON DELETE CASCADE,
  action text NOT NULL,
  old_value text,
  new_value text,
  user_id uuid REFERENCES public.staff_profiles (id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_hr_task_activity_task ON public.hr_task_activity (task_id, created_at DESC);

CREATE OR REPLACE FUNCTION public.sync_hr_task_comments_count()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE public.hr_tasks SET comments_count = comments_count + 1 WHERE id = NEW.task_id;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE public.hr_tasks SET comments_count = GREATEST(0, comments_count - 1) WHERE id = OLD.task_id;
  END IF;
  RETURN COALESCE(NEW, OLD);
END;
$$;

DROP TRIGGER IF EXISTS trg_hr_task_comments_count ON public.hr_task_comments;
CREATE TRIGGER trg_hr_task_comments_count
  AFTER INSERT OR DELETE ON public.hr_task_comments
  FOR EACH ROW EXECUTE FUNCTION public.sync_hr_task_comments_count();

ALTER TABLE public.hr_task_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hr_task_activity ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS hr_task_comments_read ON public.hr_task_comments;
CREATE POLICY hr_task_comments_read ON public.hr_task_comments
  FOR SELECT TO authenticated USING (public.is_back_office_user());

DROP POLICY IF EXISTS hr_task_comments_write ON public.hr_task_comments;
CREATE POLICY hr_task_comments_write ON public.hr_task_comments
  FOR ALL TO authenticated
  USING (public.is_back_office_user()) WITH CHECK (public.is_back_office_user());

DROP POLICY IF EXISTS hr_task_activity_read ON public.hr_task_activity;
CREATE POLICY hr_task_activity_read ON public.hr_task_activity
  FOR SELECT TO authenticated USING (public.is_back_office_user());

DROP POLICY IF EXISTS hr_task_activity_write ON public.hr_task_activity;
CREATE POLICY hr_task_activity_write ON public.hr_task_activity
  FOR ALL TO authenticated
  USING (public.is_back_office_user()) WITH CHECK (public.is_back_office_user());

ALTER TABLE public.hr_tasks ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS hr_tasks_read_staff ON public.hr_tasks;
CREATE POLICY hr_tasks_read_staff ON public.hr_tasks
  FOR SELECT TO authenticated USING (public.is_back_office_user());
DROP POLICY IF EXISTS hr_tasks_write_staff ON public.hr_tasks;
CREATE POLICY hr_tasks_write_staff ON public.hr_tasks
  FOR ALL TO authenticated
  USING (public.is_back_office_user()) WITH CHECK (public.is_back_office_user());

GRANT SELECT, INSERT, UPDATE, DELETE ON public.hr_tasks TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.hr_task_comments TO authenticated;
GRANT SELECT, INSERT ON public.hr_task_activity TO authenticated;
GRANT ALL ON public.hr_tasks TO service_role;
GRANT ALL ON public.hr_task_comments TO service_role;
GRANT ALL ON public.hr_task_activity TO service_role;

DROP TRIGGER IF EXISTS trg_hr_tasks_updated_at ON public.hr_tasks;
CREATE TRIGGER trg_hr_tasks_updated_at
  BEFORE UPDATE ON public.hr_tasks
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

NOTIFY pgrst, 'reload schema';
