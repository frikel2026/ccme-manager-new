-- =============================================================================
-- CCME Manager — timesheet_sessions + RLS + catégories complètes
-- clients.id = bigint
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.timesheet_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL DEFAULT '00000000-0000-4000-8000-000000000001'::uuid,
  staff_id uuid NOT NULL REFERENCES public.staff_profiles (id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'running'
    CHECK (status IN ('running', 'paused', 'stopped')),
  started_at timestamptz NOT NULL DEFAULT now(),
  paused_at timestamptz,
  stopped_at timestamptz,
  accumulated_seconds integer NOT NULL DEFAULT 0 CHECK (accumulated_seconds >= 0),
  client_id bigint REFERENCES public.clients (id) ON DELETE SET NULL,
  dossier_id uuid REFERENCES public.dossiers (id) ON DELETE SET NULL,
  obligation_id uuid REFERENCES public.obligations (id) ON DELETE SET NULL,
  formality_id uuid REFERENCES public.obligations (id) ON DELETE SET NULL,
  mission_id uuid,
  task_id uuid REFERENCES public.hr_tasks (id) ON DELETE SET NULL,
  category_code text,
  subcategory text,
  task_type text DEFAULT 'general',
  time_category text NOT NULL DEFAULT 'productive',
  description text,
  billable boolean NOT NULL DEFAULT true,
  billing_status text DEFAULT 'non_facture',
  validation_status text DEFAULT 'brouillon',
  timesheet_id uuid REFERENCES public.timesheets (id) ON DELETE SET NULL,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_timesheet_sessions_staff ON public.timesheet_sessions (staff_id, status);
CREATE UNIQUE INDEX IF NOT EXISTS idx_timesheet_sessions_active
  ON public.timesheet_sessions (staff_id)
  WHERE status IN ('running', 'paused');

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'hr_missions')
     AND NOT EXISTS (
       SELECT 1 FROM information_schema.table_constraints
       WHERE constraint_name = 'timesheet_sessions_mission_id_fkey'
     ) THEN
    ALTER TABLE public.timesheet_sessions
      ADD CONSTRAINT timesheet_sessions_mission_id_fkey
      FOREIGN KEY (mission_id) REFERENCES public.hr_missions (id) ON DELETE SET NULL;
  END IF;
END $$;

DROP TRIGGER IF EXISTS trg_timesheet_sessions_updated_at ON public.timesheet_sessions;
CREATE TRIGGER trg_timesheet_sessions_updated_at
  BEFORE UPDATE ON public.timesheet_sessions
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

ALTER TABLE public.timesheet_sessions ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS timesheet_sessions_staff ON public.timesheet_sessions;
CREATE POLICY timesheet_sessions_staff ON public.timesheet_sessions
  FOR ALL USING (public.is_back_office_user());

ALTER TABLE public.timesheets ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS timesheets_staff ON public.timesheets;
CREATE POLICY timesheets_staff ON public.timesheets
  FOR ALL USING (public.is_back_office_user());

INSERT INTO public.timesheet_categories (code, label, description, is_productive, is_billable_default, sort_order) VALUES
  ('comptabilite', 'Comptabilité', 'Tenue et saisie comptable', true, true, 10),
  ('revision_comptable', 'Révision comptable', 'Révision des comptes', true, true, 20),
  ('situation_comptable', 'Situation comptable', 'Situations intermédiaires', true, true, 30),
  ('bilan', 'Bilan', 'Clôture et bilan', true, true, 40),
  ('tva', 'TVA', 'Déclarations et contrôle TVA', true, true, 50),
  ('is', 'IS', 'Impôt sur les sociétés', true, true, 60),
  ('ir', 'IR', 'Impôt sur le revenu', true, true, 70),
  ('cnss', 'CNSS', 'Déclarations CNSS', true, true, 80),
  ('paie', 'Paie', 'Traitement de la paie', true, true, 90),
  ('juridique', 'Juridique', 'Actes et formalités juridiques', true, true, 100),
  ('office_changes', 'Office des Changes', 'Formalités change', true, true, 110),
  ('formalite_admin', 'Formalité administrative', 'Démarches administratives', true, true, 120),
  ('conseil_fiscal', 'Conseil fiscal', 'Conseil et optimisation fiscale', true, true, 130),
  ('conseil_juridique', 'Conseil juridique', 'Conseil juridique', true, true, 140),
  ('conseil_social', 'Conseil social', 'Conseil social et RH client', true, true, 150),
  ('audit', 'Audit', 'Mission d''audit', true, true, 160),
  ('formation_client', 'Formation client', 'Formation du client', true, true, 170),
  ('collecte_documents', 'Collecte documents', 'Collecte pièces client', true, false, 200),
  ('relance_client', 'Relance client', 'Relances et suivi client', true, false, 210),
  ('controle_dossier', 'Contrôle dossier', 'Contrôle qualité dossier', true, false, 220),
  ('correction_dossier', 'Correction dossier', 'Corrections et reprises', true, false, 230),
  ('preparation_interne', 'Préparation interne', 'Préparation avant dépôt', true, false, 240),
  ('recherche_fiscale', 'Recherche fiscale', 'Veille et recherche', true, false, 250),
  ('reunion_client', 'Réunion client', 'Réunion avec le client', true, false, 260),
  ('formation_interne', 'Formation interne', 'Formation équipe', false, false, 300),
  ('reunion_interne', 'Réunion interne', 'Réunions internes', false, false, 310),
  ('support_interne', 'Support interne', 'Support entre collaborateurs', false, false, 320),
  ('administration_interne', 'Administration interne', 'Tâches administratives', false, false, 330),
  ('pause', 'Pause', 'Pause', false, false, 340),
  ('deplacement', 'Déplacement', 'Trajets professionnels', false, false, 350),
  ('autre_non_facturable', 'Autre non facturable', 'Autre temps non facturable', false, false, 360),
  ('productive', 'Productif', 'Temps productif général', true, true, 5)
ON CONFLICT (organization_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  description = EXCLUDED.description,
  is_productive = EXCLUDED.is_productive,
  is_billable_default = EXCLUDED.is_billable_default,
  is_active = true;

NOTIFY pgrst, 'reload schema';
