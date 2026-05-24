-- Alias colonnes pour compatibilité timesheet_entries (amount_ht, sub_category)
DROP VIEW IF EXISTS public.timesheet_entries;
CREATE VIEW public.timesheet_entries AS
  SELECT
    id,
    staff_id AS employee_id,
    client_id,
    dossier_id,
    obligation_id,
    formality_id,
    mission_id,
    task_id,
    COALESCE(category_code, time_category) AS category,
    subcategory AS sub_category,
    subcategory,
    description,
    started_at AS start_time,
    ended_at AS end_time,
    duration_minutes,
    billable AS is_billable,
    billing_status,
    hourly_rate,
    billable_amount AS amount_ht,
    billable_amount,
    productivity_type,
    entry_status AS status,
    validation_status,
    validated_by,
    validated_at,
    created_by,
    worked_on,
    created_at,
    updated_at
  FROM public.timesheets;

GRANT SELECT ON public.timesheet_entries TO authenticated;
NOTIFY pgrst, 'reload schema';
