-- =============================================================================
-- Obligations & Formalités du Cabinet — extension workflow
-- =============================================================================

-- Colonnes workflow (si migration 021 pas encore appliquée sur remote)
ALTER TABLE public.obligations ADD COLUMN IF NOT EXISTS subcategory_code text;
ALTER TABLE public.obligations ADD COLUMN IF NOT EXISTS description text;
ALTER TABLE public.obligations ADD COLUMN IF NOT EXISTS frequency text;
ALTER TABLE public.obligations ADD COLUMN IF NOT EXISTS fiscal_period text;
ALTER TABLE public.obligations ADD COLUMN IF NOT EXISTS period_start date;
ALTER TABLE public.obligations ADD COLUMN IF NOT EXISTS period_end date;
ALTER TABLE public.obligations ADD COLUMN IF NOT EXISTS priority text DEFAULT 'medium';
ALTER TABLE public.obligations ADD COLUMN IF NOT EXISTS assigned_to uuid REFERENCES public.staff_profiles (id) ON DELETE SET NULL;
ALTER TABLE public.obligations ADD COLUMN IF NOT EXISTS notes text;
ALTER TABLE public.obligations ADD COLUMN IF NOT EXISTS required_documents jsonb NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE public.obligations ADD COLUMN IF NOT EXISTS missing_documents jsonb NOT NULL DEFAULT '[]'::jsonb;

-- Statuts élargis (workflow cabinet)
ALTER TABLE public.obligations DROP CONSTRAINT IF EXISTS obligations_status_check;
ALTER TABLE public.obligations ADD CONSTRAINT obligations_status_check CHECK (status IN (
  'a_preparer','documents_manquants','en_cours','prepare','a_valider',
  'depose','paye','rejete','en_retard','bloque','termine','archive',
  'attente_client','attente_administration','a_corriger','annule',
  'pending','in_progress','submitted','paid','late','cancelled'
));

-- Priorité critique
ALTER TABLE public.obligations DROP CONSTRAINT IF EXISTS obligations_priority_check;
ALTER TABLE public.obligations ADD CONSTRAINT obligations_priority_check CHECK (
  priority IN ('low','medium','high','urgent','critical')
);

ALTER TABLE public.obligations ADD COLUMN IF NOT EXISTS source text DEFAULT 'manual';
ALTER TABLE public.obligations ADD COLUMN IF NOT EXISTS time_spent_minutes integer NOT NULL DEFAULT 0;
ALTER TABLE public.obligations ADD COLUMN IF NOT EXISTS cost_amount numeric(14,2);
ALTER TABLE public.obligations ADD COLUMN IF NOT EXISTS billing_status text DEFAULT 'non_facture';
ALTER TABLE public.obligations ADD COLUMN IF NOT EXISTS generated_documents jsonb NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE public.obligations ADD COLUMN IF NOT EXISTS attachments jsonb NOT NULL DEFAULT '[]'::jsonb;

-- Catégorie cabinet (missions diverses)
INSERT INTO public.obligation_categories (code, label, label_fr, sort_order) VALUES
  ('cabinet', 'Cabinet missions', 'Autres missions du cabinet', 8),
  ('office_changes', 'Office des Changes', 'Office des Changes', 7)
ON CONFLICT (code) DO UPDATE SET label_fr = EXCLUDED.label_fr;

INSERT INTO public.obligation_subcategories (code, category_code, label, sort_order) VALUES
  ('missions_cabinet', 'cabinet', 'Missions cabinet', 1),
  ('conseil', 'cabinet', 'Conseil', 2),
  ('ged', 'cabinet', 'GED & documents', 3)
ON CONFLICT (code) DO NOTHING;

-- Config catalog defaults (recurrence, priority)
ALTER TABLE public.obligations_catalog ADD COLUMN IF NOT EXISTS default_priority text DEFAULT 'medium';
ALTER TABLE public.obligations_catalog ADD COLUMN IF NOT EXISTS default_assigned_role text;
ALTER TABLE public.obligations_catalog ADD COLUMN IF NOT EXISTS applicable_legal_forms text[] DEFAULT '{}';
ALTER TABLE public.obligations_catalog ADD COLUMN IF NOT EXISTS is_active boolean NOT NULL DEFAULT true;
ALTER TABLE public.obligations_catalog ADD COLUMN IF NOT EXISTS required_documents_template jsonb NOT NULL DEFAULT '[]'::jsonb;

CREATE TABLE IF NOT EXISTS public.obligation_comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  obligation_id uuid NOT NULL REFERENCES public.obligations (id) ON DELETE CASCADE,
  user_id uuid REFERENCES public.staff_profiles (id) ON DELETE SET NULL,
  comment text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_obligation_comments_ob ON public.obligation_comments (obligation_id);

ALTER TABLE public.obligation_comments ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS obligation_comments_bo ON public.obligation_comments;
CREATE POLICY obligation_comments_bo ON public.obligation_comments
  FOR ALL TO authenticated
  USING (public.is_back_office_user()) WITH CHECK (public.is_back_office_user());
GRANT ALL ON public.obligation_comments TO service_role;
GRANT SELECT, INSERT, DELETE ON public.obligation_comments TO authenticated;

NOTIFY pgrst, 'reload schema';
