-- =============================================================================
-- CCME Manager — Colonnes RH manquantes sur staff_profiles
-- Idempotent : corrige l'erreur PostgREST "Could not find column department"
-- Exécuter si 020_hr_productivity_center.sql n'a pas encore été appliqué.
-- =============================================================================

ALTER TABLE public.staff_profiles ADD COLUMN IF NOT EXISTS department text;
ALTER TABLE public.staff_profiles ADD COLUMN IF NOT EXISTS job_title text;
ALTER TABLE public.staff_profiles ADD COLUMN IF NOT EXISTS phone text;
ALTER TABLE public.staff_profiles ADD COLUMN IF NOT EXISTS hire_date date;
ALTER TABLE public.staff_profiles ADD COLUMN IF NOT EXISTS hourly_rate numeric(10,2);
ALTER TABLE public.staff_profiles ADD COLUMN IF NOT EXISTS avatar_url text;
ALTER TABLE public.staff_profiles ADD COLUMN IF NOT EXISTS manager_id uuid REFERENCES public.staff_profiles (id) ON DELETE SET NULL;
ALTER TABLE public.staff_profiles ADD COLUMN IF NOT EXISTS hr_metadata jsonb DEFAULT '{}'::jsonb;
UPDATE public.staff_profiles SET hr_metadata = '{}'::jsonb WHERE hr_metadata IS NULL;

-- Alias optionnel « position » (synonyme de job_title pour intégrations externes)
ALTER TABLE public.staff_profiles ADD COLUMN IF NOT EXISTS position text;

CREATE INDEX IF NOT EXISTS idx_staff_profiles_department ON public.staff_profiles (department);
CREATE INDEX IF NOT EXISTS idx_staff_profiles_manager ON public.staff_profiles (manager_id);

-- Synchroniser position ← job_title pour les lignes existantes
UPDATE public.staff_profiles
SET position = job_title
WHERE position IS NULL AND job_title IS NOT NULL;

NOTIFY pgrst, 'reload schema';
