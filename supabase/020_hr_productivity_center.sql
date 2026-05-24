-- =============================================================================
-- CCME Manager — Human Resources & Productivity Center
-- Migration idempotente : peut être ré-exécutée sans risque.
--
-- Étend staff_profiles, timesheets existants et ajoute :
--   employee_profiles, attendance, timesheet_sessions, hr_tasks, hr_missions,
--   productivity_logs, planning_slots, leave_requests, employee_documents,
--   employee_performance, hr_notifications, hr_activity_logs, payroll_metrics
--
-- Mode d'emploi :
--   node scripts/run-sql-file.js supabase/020_hr_productivity_center.sql
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- -----------------------------------------------------------------------------
-- Extensions staff_profiles (HR fields)
-- -----------------------------------------------------------------------------

ALTER TABLE public.staff_profiles ADD COLUMN IF NOT EXISTS department text;
ALTER TABLE public.staff_profiles ADD COLUMN IF NOT EXISTS job_title text;
ALTER TABLE public.staff_profiles ADD COLUMN IF NOT EXISTS phone text;
ALTER TABLE public.staff_profiles ADD COLUMN IF NOT EXISTS hire_date date;
ALTER TABLE public.staff_profiles ADD COLUMN IF NOT EXISTS hourly_rate numeric(10,2);
ALTER TABLE public.staff_profiles ADD COLUMN IF NOT EXISTS avatar_url text;
ALTER TABLE public.staff_profiles ADD COLUMN IF NOT EXISTS manager_id uuid REFERENCES public.staff_profiles (id) ON DELETE SET NULL;
ALTER TABLE public.staff_profiles ADD COLUMN IF NOT EXISTS hr_metadata jsonb NOT NULL DEFAULT '{}'::jsonb;

CREATE INDEX IF NOT EXISTS idx_staff_profiles_department ON public.staff_profiles (department);
CREATE INDEX IF NOT EXISTS idx_staff_profiles_manager ON public.staff_profiles (manager_id);

-- -----------------------------------------------------------------------------
-- employee_profiles (extended HR record per staff)
-- -----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.employee_profiles (
  staff_id uuid PRIMARY KEY REFERENCES public.staff_profiles (id) ON DELETE CASCADE,
  organization_id uuid NOT NULL DEFAULT '00000000-0000-4000-8000-000000000001'::uuid,
  contract_type text DEFAULT 'cdi',
  contract_start date,
  contract_end date,
  cnss_number text,
  cin_number text,
  address text,
  emergency_contact text,
  salary_base numeric(12,2),
  salary_currency text NOT NULL DEFAULT 'MAD',
  leave_balance_annual numeric(5,2) NOT NULL DEFAULT 18,
  leave_balance_sick numeric(5,2) NOT NULL DEFAULT 6,
  productivity_score numeric(5,2) DEFAULT 0 CHECK (productivity_score >= 0 AND productivity_score <= 100),
  attendance_score numeric(5,2) DEFAULT 0 CHECK (attendance_score >= 0 AND attendance_score <= 100),
  internal_notes text,
  permissions jsonb NOT NULL DEFAULT '{}'::jsonb,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_employee_profiles_org ON public.employee_profiles (organization_id);

DROP TRIGGER IF EXISTS trg_employee_profiles_updated_at ON public.employee_profiles;
CREATE TRIGGER trg_employee_profiles_updated_at
  BEFORE UPDATE ON public.employee_profiles
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- -----------------------------------------------------------------------------
-- attendance_records (pointage)
-- -----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.attendance_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL DEFAULT '00000000-0000-4000-8000-000000000001'::uuid,
  staff_id uuid NOT NULL REFERENCES public.staff_profiles (id) ON DELETE CASCADE,
  attendance_date date NOT NULL DEFAULT current_date,
  check_in_at timestamptz,
  check_out_at timestamptz,
  status text NOT NULL DEFAULT 'present'
    CHECK (status IN ('present','late','absent','remote','half_day','on_leave')),
  is_late boolean NOT NULL DEFAULT false,
  late_minutes integer NOT NULL DEFAULT 0 CHECK (late_minutes >= 0),
  overtime_minutes integer NOT NULL DEFAULT 0 CHECK (overtime_minutes >= 0),
  break_minutes integer NOT NULL DEFAULT 0 CHECK (break_minutes >= 0),
  total_hours numeric(5,2),
  gps_verified boolean NOT NULL DEFAULT false,
  gps_lat numeric(10,7),
  gps_lng numeric(10,7),
  source text NOT NULL DEFAULT 'manual' CHECK (source IN ('manual','mobile','web','import')),
  notes text,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (staff_id, attendance_date)
);

CREATE INDEX IF NOT EXISTS idx_attendance_staff_date ON public.attendance_records (staff_id, attendance_date DESC);
CREATE INDEX IF NOT EXISTS idx_attendance_org_date ON public.attendance_records (organization_id, attendance_date DESC);
CREATE INDEX IF NOT EXISTS idx_attendance_status ON public.attendance_records (status);

DROP TRIGGER IF EXISTS trg_attendance_records_updated_at ON public.attendance_records;
CREATE TRIGGER trg_attendance_records_updated_at
  BEFORE UPDATE ON public.attendance_records
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- -----------------------------------------------------------------------------
-- Extend timesheets + active timer sessions
-- -----------------------------------------------------------------------------

ALTER TABLE public.timesheets ADD COLUMN IF NOT EXISTS mission_id uuid;
ALTER TABLE public.timesheets ADD COLUMN IF NOT EXISTS procedure_code text;
ALTER TABLE public.timesheets ADD COLUMN IF NOT EXISTS legal_formality_id uuid;
ALTER TABLE public.timesheets ADD COLUMN IF NOT EXISTS time_category text NOT NULL DEFAULT 'productive'
  CHECK (time_category IN ('productive','non_productive','meeting','waiting','rework','internal'));
ALTER TABLE public.timesheets ADD COLUMN IF NOT EXISTS started_at timestamptz;
ALTER TABLE public.timesheets ADD COLUMN IF NOT EXISTS ended_at timestamptz;
ALTER TABLE public.timesheets ADD COLUMN IF NOT EXISTS is_timer_entry boolean NOT NULL DEFAULT false;
ALTER TABLE public.timesheets ADD COLUMN IF NOT EXISTS hourly_cost numeric(10,2);

CREATE TABLE IF NOT EXISTS public.timesheet_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL DEFAULT '00000000-0000-4000-8000-000000000001'::uuid,
  staff_id uuid NOT NULL REFERENCES public.staff_profiles (id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'running'
    CHECK (status IN ('running','paused','stopped')),
  started_at timestamptz NOT NULL DEFAULT now(),
  paused_at timestamptz,
  stopped_at timestamptz,
  accumulated_seconds integer NOT NULL DEFAULT 0 CHECK (accumulated_seconds >= 0),
  client_id uuid REFERENCES public.clients (id) ON DELETE SET NULL,
  dossier_id uuid REFERENCES public.dossiers (id) ON DELETE SET NULL,
  obligation_id uuid REFERENCES public.obligations (id) ON DELETE SET NULL,
  mission_id uuid,
  procedure_code text,
  legal_formality_id uuid,
  task_type text DEFAULT 'general',
  time_category text NOT NULL DEFAULT 'productive',
  description text,
  billable boolean NOT NULL DEFAULT true,
  timesheet_id uuid REFERENCES public.timesheets (id) ON DELETE SET NULL,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_timesheet_sessions_staff ON public.timesheet_sessions (staff_id, status);
CREATE UNIQUE INDEX IF NOT EXISTS idx_timesheet_sessions_active
  ON public.timesheet_sessions (staff_id)
  WHERE status IN ('running','paused');

DROP TRIGGER IF EXISTS trg_timesheet_sessions_updated_at ON public.timesheet_sessions;
CREATE TRIGGER trg_timesheet_sessions_updated_at
  BEFORE UPDATE ON public.timesheet_sessions
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- -----------------------------------------------------------------------------
-- hr_missions & hr_tasks
-- -----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.hr_missions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL DEFAULT '00000000-0000-4000-8000-000000000001'::uuid,
  title text NOT NULL,
  description text,
  client_id uuid REFERENCES public.clients (id) ON DELETE SET NULL,
  dossier_id uuid REFERENCES public.dossiers (id) ON DELETE SET NULL,
  obligation_id uuid REFERENCES public.obligations (id) ON DELETE SET NULL,
  assigned_to uuid REFERENCES public.staff_profiles (id) ON DELETE SET NULL,
  priority text NOT NULL DEFAULT 'medium'
    CHECK (priority IN ('low','medium','high','urgent')),
  status text NOT NULL DEFAULT 'active'
    CHECK (status IN ('draft','active','completed','cancelled')),
  due_date date,
  complexity text DEFAULT 'medium' CHECK (complexity IN ('low','medium','high')),
  estimated_hours numeric(6,2),
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_hr_missions_assigned ON public.hr_missions (assigned_to, status);
CREATE INDEX IF NOT EXISTS idx_hr_missions_dossier ON public.hr_missions (dossier_id);

ALTER TABLE public.timesheets
  DROP CONSTRAINT IF EXISTS timesheets_mission_id_fkey;
ALTER TABLE public.timesheets
  ADD CONSTRAINT timesheets_mission_id_fkey
  FOREIGN KEY (mission_id) REFERENCES public.hr_missions (id) ON DELETE SET NULL;

ALTER TABLE public.timesheet_sessions
  DROP CONSTRAINT IF EXISTS timesheet_sessions_mission_id_fkey;
ALTER TABLE public.timesheet_sessions
  ADD CONSTRAINT timesheet_sessions_mission_id_fkey
  FOREIGN KEY (mission_id) REFERENCES public.hr_missions (id) ON DELETE SET NULL;

CREATE TABLE IF NOT EXISTS public.hr_tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL DEFAULT '00000000-0000-4000-8000-000000000001'::uuid,
  mission_id uuid REFERENCES public.hr_missions (id) ON DELETE SET NULL,
  title text NOT NULL,
  description text,
  assigned_to uuid REFERENCES public.staff_profiles (id) ON DELETE SET NULL,
  created_by uuid REFERENCES public.staff_profiles (id) ON DELETE SET NULL,
  client_id uuid REFERENCES public.clients (id) ON DELETE SET NULL,
  dossier_id uuid REFERENCES public.dossiers (id) ON DELETE SET NULL,
  obligation_id uuid REFERENCES public.obligations (id) ON DELETE SET NULL,
  status text NOT NULL DEFAULT 'todo'
    CHECK (status IN ('todo','in_progress','waiting_client','blocked','reviewed','completed','archived')),
  priority text NOT NULL DEFAULT 'medium'
    CHECK (priority IN ('low','medium','high','urgent')),
  due_date date,
  completed_at timestamptz,
  depends_on uuid REFERENCES public.hr_tasks (id) ON DELETE SET NULL,
  attachments jsonb NOT NULL DEFAULT '[]'::jsonb,
  comments jsonb NOT NULL DEFAULT '[]'::jsonb,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_hr_tasks_assigned_status ON public.hr_tasks (assigned_to, status);
CREATE INDEX IF NOT EXISTS idx_hr_tasks_dossier ON public.hr_tasks (dossier_id);
CREATE INDEX IF NOT EXISTS idx_hr_tasks_mission ON public.hr_tasks (mission_id);

DROP TRIGGER IF EXISTS trg_hr_missions_updated_at ON public.hr_missions;
CREATE TRIGGER trg_hr_missions_updated_at
  BEFORE UPDATE ON public.hr_missions
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

DROP TRIGGER IF EXISTS trg_hr_tasks_updated_at ON public.hr_tasks;
CREATE TRIGGER trg_hr_tasks_updated_at
  BEFORE UPDATE ON public.hr_tasks
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- -----------------------------------------------------------------------------
-- productivity_logs & employee_performance
-- -----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.productivity_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL DEFAULT '00000000-0000-4000-8000-000000000001'::uuid,
  staff_id uuid NOT NULL REFERENCES public.staff_profiles (id) ON DELETE CASCADE,
  log_date date NOT NULL DEFAULT current_date,
  tasks_completed integer NOT NULL DEFAULT 0,
  hours_tracked numeric(6,2) NOT NULL DEFAULT 0,
  billable_hours numeric(6,2) NOT NULL DEFAULT 0,
  delays_count integer NOT NULL DEFAULT 0,
  efficiency_score numeric(5,2) DEFAULT 0,
  attendance_score numeric(5,2) DEFAULT 0,
  profitability_score numeric(5,2) DEFAULT 0,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (staff_id, log_date)
);

CREATE INDEX IF NOT EXISTS idx_productivity_logs_staff_date ON public.productivity_logs (staff_id, log_date DESC);

CREATE TABLE IF NOT EXISTS public.employee_performance (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL DEFAULT '00000000-0000-4000-8000-000000000001'::uuid,
  staff_id uuid NOT NULL REFERENCES public.staff_profiles (id) ON DELETE CASCADE,
  period_start date NOT NULL,
  period_end date NOT NULL,
  period_type text NOT NULL DEFAULT 'monthly' CHECK (period_type IN ('daily','weekly','monthly','yearly')),
  productivity_score numeric(5,2) NOT NULL DEFAULT 0,
  attendance_score numeric(5,2) NOT NULL DEFAULT 0,
  tasks_completed integer NOT NULL DEFAULT 0,
  total_hours numeric(8,2) NOT NULL DEFAULT 0,
  billable_hours numeric(8,2) NOT NULL DEFAULT 0,
  delays integer NOT NULL DEFAULT 0,
  cost_total numeric(14,2) NOT NULL DEFAULT 0,
  revenue_estimate numeric(14,2) NOT NULL DEFAULT 0,
  profitability_pct numeric(6,2),
  ai_summary text,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (staff_id, period_start, period_end, period_type)
);

CREATE INDEX IF NOT EXISTS idx_employee_performance_staff ON public.employee_performance (staff_id, period_start DESC);

-- -----------------------------------------------------------------------------
-- planning_slots (planning & scheduling)
-- -----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.planning_slots (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL DEFAULT '00000000-0000-4000-8000-000000000001'::uuid,
  staff_id uuid NOT NULL REFERENCES public.staff_profiles (id) ON DELETE CASCADE,
  title text NOT NULL,
  slot_type text NOT NULL DEFAULT 'task'
    CHECK (slot_type IN ('task','mission','obligation','meeting','leave','block')),
  starts_at timestamptz NOT NULL,
  ends_at timestamptz NOT NULL,
  all_day boolean NOT NULL DEFAULT false,
  client_id uuid REFERENCES public.clients (id) ON DELETE SET NULL,
  dossier_id uuid REFERENCES public.dossiers (id) ON DELETE SET NULL,
  task_id uuid REFERENCES public.hr_tasks (id) ON DELETE SET NULL,
  mission_id uuid REFERENCES public.hr_missions (id) ON DELETE SET NULL,
  priority text NOT NULL DEFAULT 'medium',
  is_recurring boolean NOT NULL DEFAULT false,
  recurrence_rule text,
  color text,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (ends_at > starts_at)
);

CREATE INDEX IF NOT EXISTS idx_planning_slots_staff_time ON public.planning_slots (staff_id, starts_at, ends_at);

DROP TRIGGER IF EXISTS trg_planning_slots_updated_at ON public.planning_slots;
CREATE TRIGGER trg_planning_slots_updated_at
  BEFORE UPDATE ON public.planning_slots
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- -----------------------------------------------------------------------------
-- leave_requests
-- -----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.leave_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL DEFAULT '00000000-0000-4000-8000-000000000001'::uuid,
  staff_id uuid NOT NULL REFERENCES public.staff_profiles (id) ON DELETE CASCADE,
  leave_type text NOT NULL DEFAULT 'annual'
    CHECK (leave_type IN ('annual','sick','remote','unpaid','maternity','other')),
  start_date date NOT NULL,
  end_date date NOT NULL,
  days_count numeric(4,1) NOT NULL,
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending','approved','rejected','cancelled')),
  reason text,
  replacement_staff_id uuid REFERENCES public.staff_profiles (id) ON DELETE SET NULL,
  approved_by uuid REFERENCES public.staff_profiles (id) ON DELETE SET NULL,
  approved_at timestamptz,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (end_date >= start_date)
);

CREATE INDEX IF NOT EXISTS idx_leave_requests_staff ON public.leave_requests (staff_id, status);

DROP TRIGGER IF EXISTS trg_leave_requests_updated_at ON public.leave_requests;
CREATE TRIGGER trg_leave_requests_updated_at
  BEFORE UPDATE ON public.leave_requests
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- -----------------------------------------------------------------------------
-- employee_documents
-- -----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.employee_documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL DEFAULT '00000000-0000-4000-8000-000000000001'::uuid,
  staff_id uuid NOT NULL REFERENCES public.staff_profiles (id) ON DELETE CASCADE,
  document_type text NOT NULL DEFAULT 'other',
  title text NOT NULL,
  file_path text,
  file_url text,
  uploaded_by uuid REFERENCES public.staff_profiles (id) ON DELETE SET NULL,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_employee_documents_staff ON public.employee_documents (staff_id);

-- -----------------------------------------------------------------------------
-- hr_notifications & hr_activity_logs
-- -----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.hr_notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL DEFAULT '00000000-0000-4000-8000-000000000001'::uuid,
  recipient_id uuid REFERENCES public.staff_profiles (id) ON DELETE CASCADE,
  notification_type text NOT NULL DEFAULT 'info'
    CHECK (notification_type IN ('info','deadline','document','delay','performance','ai','attendance','leave')),
  title text NOT NULL,
  body text,
  severity text NOT NULL DEFAULT 'normal' CHECK (severity IN ('low','normal','high','critical')),
  is_read boolean NOT NULL DEFAULT false,
  action_url text,
  channels jsonb NOT NULL DEFAULT '{"in_app":true}'::jsonb,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_hr_notifications_recipient ON public.hr_notifications (recipient_id, is_read, created_at DESC);

CREATE TABLE IF NOT EXISTS public.hr_activity_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL DEFAULT '00000000-0000-4000-8000-000000000001'::uuid,
  actor_id uuid REFERENCES public.staff_profiles (id) ON DELETE SET NULL,
  entity_type text NOT NULL,
  entity_id uuid,
  action text NOT NULL,
  summary text,
  changes jsonb NOT NULL DEFAULT '{}'::jsonb,
  ip_address text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_hr_activity_logs_entity ON public.hr_activity_logs (entity_type, entity_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_hr_activity_logs_actor ON public.hr_activity_logs (actor_id, created_at DESC);

-- -----------------------------------------------------------------------------
-- payroll_metrics (preparation paie)
-- -----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.payroll_metrics (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL DEFAULT '00000000-0000-4000-8000-000000000001'::uuid,
  staff_id uuid NOT NULL REFERENCES public.staff_profiles (id) ON DELETE CASCADE,
  period_month date NOT NULL,
  worked_hours numeric(8,2) NOT NULL DEFAULT 0,
  overtime_hours numeric(8,2) NOT NULL DEFAULT 0,
  delay_count integer NOT NULL DEFAULT 0,
  absence_days numeric(5,1) NOT NULL DEFAULT 0,
  productivity_bonus numeric(10,2) NOT NULL DEFAULT 0,
  performance_bonus numeric(10,2) NOT NULL DEFAULT 0,
  attendance_bonus numeric(10,2) NOT NULL DEFAULT 0,
  total_bonus numeric(10,2) NOT NULL DEFAULT 0,
  export_status text NOT NULL DEFAULT 'draft' CHECK (export_status IN ('draft','ready','exported')),
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (staff_id, period_month)
);

CREATE INDEX IF NOT EXISTS idx_payroll_metrics_period ON public.payroll_metrics (period_month DESC);

DROP TRIGGER IF EXISTS trg_payroll_metrics_updated_at ON public.payroll_metrics;
CREATE TRIGGER trg_payroll_metrics_updated_at
  BEFORE UPDATE ON public.payroll_metrics
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- -----------------------------------------------------------------------------
-- workload_snapshots (charge équipe)
-- -----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.workload_snapshots (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL DEFAULT '00000000-0000-4000-8000-000000000001'::uuid,
  staff_id uuid NOT NULL REFERENCES public.staff_profiles (id) ON DELETE CASCADE,
  snapshot_date date NOT NULL DEFAULT current_date,
  active_tasks integer NOT NULL DEFAULT 0,
  active_dossiers integer NOT NULL DEFAULT 0,
  planned_hours numeric(6,2) NOT NULL DEFAULT 0,
  capacity_hours numeric(6,2) NOT NULL DEFAULT 40,
  overload_pct numeric(6,2) NOT NULL DEFAULT 0,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (staff_id, snapshot_date)
);

-- -----------------------------------------------------------------------------
-- Enhanced views (cost & productivity)
-- -----------------------------------------------------------------------------

CREATE OR REPLACE VIEW public.dossier_cost_summary AS
SELECT
  d.organization_id,
  d.id AS dossier_id,
  d.reference AS dossier_ref,
  d.title,
  d.status,
  COALESCE(SUM(t.hours), 0)::numeric(12,2) AS total_hours,
  COALESCE(SUM(
    t.hours * COALESCE(t.hourly_cost, sp.hourly_rate, 0)
  ), 0)::numeric(14,2) AS cost_estimate,
  COALESCE(SUM(CASE WHEN t.billable THEN t.hours ELSE 0 END), 0)::numeric(12,2) AS billable_hours
FROM public.dossiers d
LEFT JOIN public.timesheets t ON t.dossier_id = d.id
LEFT JOIN public.staff_profiles sp ON sp.id = t.staff_id
GROUP BY d.organization_id, d.id, d.reference, d.title, d.status;

CREATE OR REPLACE VIEW public.employee_profitability_summary AS
SELECT
  ts.organization_id,
  ts.staff_id,
  sp.first_name || ' ' || sp.last_name AS staff_name,
  sp.department,
  sp.hourly_rate,
  date_trunc('month', ts.worked_on)::date AS period,
  COALESCE(SUM(ts.hours), 0)::numeric(12,2) AS total_hours,
  COALESCE(SUM(CASE WHEN ts.billable THEN ts.hours ELSE 0 END), 0)::numeric(12,2) AS billable_hours,
  COALESCE(SUM(ts.hours * COALESCE(ts.hourly_cost, sp.hourly_rate, 0)), 0)::numeric(14,2) AS internal_cost
FROM public.timesheets ts
JOIN public.staff_profiles sp ON sp.id = ts.staff_id
GROUP BY ts.organization_id, ts.staff_id, sp.first_name, sp.last_name, sp.department, sp.hourly_rate,
         date_trunc('month', ts.worked_on);

CREATE OR REPLACE VIEW public.hr_team_dashboard_stats AS
SELECT
  sp.organization_id,
  COUNT(*) FILTER (WHERE sp.is_active)::int AS total_employees,
  COUNT(*) FILTER (WHERE ar.status = 'present' AND ar.attendance_date = current_date)::int AS present_today,
  COUNT(*) FILTER (WHERE ar.status = 'absent' AND ar.attendance_date = current_date)::int AS absent_today,
  COUNT(*) FILTER (WHERE ar.is_late AND ar.attendance_date = current_date)::int AS late_today,
  COUNT(*) FILTER (WHERE ar.status = 'remote' AND ar.attendance_date = current_date)::int AS remote_today
FROM public.staff_profiles sp
LEFT JOIN public.attendance_records ar ON ar.staff_id = sp.id AND ar.attendance_date = current_date
WHERE sp.is_active = true
GROUP BY sp.organization_id;

GRANT SELECT ON public.employee_profitability_summary TO authenticated;
GRANT SELECT ON public.hr_team_dashboard_stats TO authenticated;

-- -----------------------------------------------------------------------------
-- RLS (back-office)
-- -----------------------------------------------------------------------------

DO $$
DECLARE r record;
BEGIN
  FOR r IN
    SELECT t FROM unnest(ARRAY[
      'employee_profiles','attendance_records','timesheet_sessions',
      'hr_missions','hr_tasks','productivity_logs','employee_performance',
      'planning_slots','leave_requests','employee_documents',
      'hr_notifications','hr_activity_logs','payroll_metrics','workload_snapshots'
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
