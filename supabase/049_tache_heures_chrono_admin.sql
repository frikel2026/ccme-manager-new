-- Saisies chronomètre admin → tache_heures (pas timesheets)
-- Idempotent — npm run db:tache-heures-chrono

ALTER TABLE public.tache_heures
  ADD COLUMN IF NOT EXISTS categorie text DEFAULT 'productif',
  ADD COLUMN IF NOT EXISTS sous_categorie text,
  ADD COLUMN IF NOT EXISTS obligation_id uuid REFERENCES public.obligations (id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS dossier_id uuid REFERENCES public.dossiers (id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS description text,
  ADD COLUMN IF NOT EXISTS staff_id uuid REFERENCES public.staff_profiles (id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS admin_client_id bigint REFERENCES public.clients (id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS timesheet_mission_id uuid,
  ADD COLUMN IF NOT EXISTS timesheet_task_id uuid,
  ADD COLUMN IF NOT EXISTS category_code text,
  ADD COLUMN IF NOT EXISTS obligation_code text,
  ADD COLUMN IF NOT EXISTS obligation_label text,
  ADD COLUMN IF NOT EXISTS started_at timestamptz,
  ADD COLUMN IF NOT EXISTS ended_at timestamptz;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'tache_heures_categorie_check'
  ) THEN
    ALTER TABLE public.tache_heures
      ADD CONSTRAINT tache_heures_categorie_check
      CHECK (categorie IN ('productif', 'administratif', 'formation', 'interne', 'autre'));
  END IF;
END $$;

ALTER TABLE public.timesheet_sessions
  ADD COLUMN IF NOT EXISTS tache_heures_id uuid REFERENCES public.tache_heures (id) ON DELETE SET NULL;

-- Colonne ajoutée par erreur sur timesheets (schéma cache PostgREST)
ALTER TABLE public.timesheets DROP COLUMN IF EXISTS obligation_category;

CREATE INDEX IF NOT EXISTS idx_tache_heures_staff_date ON public.tache_heures (staff_id, date DESC);
CREATE INDEX IF NOT EXISTS idx_tache_heures_admin_client ON public.tache_heures (admin_client_id);

DROP POLICY IF EXISTS tache_heures_staff ON public.tache_heures;
CREATE POLICY tache_heures_staff ON public.tache_heures
  FOR ALL
  USING (public.is_back_office_user())
  WITH CHECK (public.is_back_office_user());

NOTIFY pgrst, 'reload schema';
