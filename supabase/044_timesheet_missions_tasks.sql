-- Missions et tâches Timesheet (référentiel cabinet — sans doublon hr_missions)
CREATE TABLE IF NOT EXISTS public.timesheet_missions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id bigint REFERENCES public.clients (id) ON DELETE CASCADE,
  dossier_id uuid REFERENCES public.dossiers (id) ON DELETE SET NULL,
  obligation_id uuid REFERENCES public.obligations (id) ON DELETE SET NULL,
  title text NOT NULL,
  category text,
  description text,
  active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.timesheet_tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  mission_id uuid NOT NULL REFERENCES public.timesheet_missions (id) ON DELETE CASCADE,
  title text NOT NULL,
  description text,
  active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_timesheet_missions_client ON public.timesheet_missions (client_id, active);
CREATE INDEX IF NOT EXISTS idx_timesheet_missions_dossier ON public.timesheet_missions (dossier_id);
CREATE INDEX IF NOT EXISTS idx_timesheet_missions_obligation ON public.timesheet_missions (obligation_id);
CREATE INDEX IF NOT EXISTS idx_timesheet_tasks_mission ON public.timesheet_tasks (mission_id, active);

ALTER TABLE public.timesheet_missions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.timesheet_tasks ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS timesheet_missions_staff ON public.timesheet_missions;
DROP POLICY IF EXISTS timesheet_tasks_staff ON public.timesheet_tasks;
CREATE POLICY timesheet_missions_staff ON public.timesheet_missions FOR ALL USING (public.is_back_office_user());
CREATE POLICY timesheet_tasks_staff ON public.timesheet_tasks FOR ALL USING (public.is_back_office_user());

-- Modèles globaux (client_id NULL) + tâches types
INSERT INTO public.timesheet_missions (id, client_id, title, category, sort_order) VALUES
  ('a1000001-0001-4001-8001-000000000001', NULL, 'Tenue comptable', 'compta', 10),
  ('a1000001-0001-4001-8001-000000000002', NULL, 'Déclaration TVA', 'fiscale', 20),
  ('a1000001-0001-4001-8001-000000000003', NULL, 'Déclaration CNSS', 'sociale', 30),
  ('a1000001-0001-4001-8001-000000000004', NULL, 'Bilan annuel', 'compta', 40),
  ('a1000001-0001-4001-8001-000000000005', NULL, 'PV juridique', 'juridique', 50),
  ('a1000001-0001-4001-8001-000000000006', NULL, 'Création société', 'juridique', 60),
  ('a1000001-0001-4001-8001-000000000007', NULL, 'Modification statutaire', 'juridique', 70),
  ('a1000001-0001-4001-8001-000000000008', NULL, 'Réclamation fiscale', 'fiscale', 80),
  ('a1000001-0001-4001-8001-000000000009', NULL, 'Dépôt Office des Changes', 'office_change', 90),
  ('a1000001-0001-4001-8001-000000000010', NULL, 'Conseil fiscal', 'fiscale', 100),
  ('a1000001-0001-4001-8001-000000000011', NULL, 'Assistance administrative', 'admin', 110)
ON CONFLICT (id) DO UPDATE SET title = EXCLUDED.title, category = EXCLUDED.category, active = true;

INSERT INTO public.timesheet_tasks (mission_id, title, sort_order) VALUES
  ('a1000001-0001-4001-8001-000000000001', 'Collecte documents', 10),
  ('a1000001-0001-4001-8001-000000000001', 'Analyse pièces', 20),
  ('a1000001-0001-4001-8001-000000000001', 'Saisie comptable', 30),
  ('a1000001-0001-4001-8001-000000000001', 'Contrôle', 40),
  ('a1000001-0001-4001-8001-000000000001', 'Validation', 50),
  ('a1000001-0001-4001-8001-000000000002', 'Préparation déclaration', 10),
  ('a1000001-0001-4001-8001-000000000002', 'Contrôle', 20),
  ('a1000001-0001-4001-8001-000000000002', 'Dépôt', 30),
  ('a1000001-0001-4001-8001-000000000002', 'Suivi paiement', 40),
  ('a1000001-0001-4001-8001-000000000003', 'Préparation déclaration', 10),
  ('a1000001-0001-4001-8001-000000000003', 'Dépôt', 20),
  ('a1000001-0001-4001-8001-000000000004', 'Collecte documents', 10),
  ('a1000001-0001-4001-8001-000000000004', 'Préparation bilan', 20),
  ('a1000001-0001-4001-8001-000000000004', 'Validation', 30),
  ('a1000001-0001-4001-8001-000000000005', 'Rédaction PV', 10),
  ('a1000001-0001-4001-8001-000000000005', 'Dépôt', 20),
  ('a1000001-0001-4001-8001-000000000010', 'Analyse dossier', 10),
  ('a1000001-0001-4001-8001-000000000010', 'Rédaction note', 20),
  ('a1000001-0001-4001-8001-000000000010', 'Envoi au client', 30);

NOTIFY pgrst, 'reload schema';
