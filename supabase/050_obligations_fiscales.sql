-- Obligations fiscales / sociales référentiel cabinet (UUID valides pour le timesheet)
-- npm run db:obligations-fiscales

CREATE TABLE IF NOT EXISTS public.obligations_fiscales (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id     bigint REFERENCES public.clients (id) ON DELETE CASCADE,
  code          text NOT NULL,
  label         text NOT NULL,
  periodicite   text CHECK (periodicite IN ('mensuel', 'trimestriel', 'semestriel', 'annuel')),
  date_echeance date,
  statut        text DEFAULT 'en_attente'
    CHECK (statut IN ('en_attente', 'depose', 'valide', 'en_retard')),
  created_at    timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_obligations_fiscales_client ON public.obligations_fiscales (client_id);
CREATE UNIQUE INDEX IF NOT EXISTS idx_obligations_fiscales_client_code
  ON public.obligations_fiscales (client_id, code)
  NULLS NOT DISTINCT;

ALTER TABLE public.tache_heures
  ADD COLUMN IF NOT EXISTS fiscal_obligation_id uuid
    REFERENCES public.obligations_fiscales (id) ON DELETE SET NULL;

INSERT INTO public.obligations_fiscales (client_id, code, label, periodicite)
SELECT NULL, v.code, v.label, v.periodicite
FROM (
  VALUES
    ('tva_mensuelle', 'TVA Mensuelle', 'mensuel'),
    ('tva_trimestrielle', 'TVA Trimestrielle', 'trimestriel'),
    ('is_acompte', 'Acomptes IS', 'trimestriel'),
    ('ir_mensuel', 'IR Mensuel (salaires)', 'mensuel'),
    ('cnss_mensuel', 'CNSS Mensuel', 'mensuel'),
    ('patente', 'Taxe Professionnelle', 'annuel'),
    ('is_annuel', 'IS Annuel', 'annuel')
) AS v(code, label, periodicite)
WHERE NOT EXISTS (
  SELECT 1 FROM public.obligations_fiscales o
  WHERE o.client_id IS NULL AND o.code = v.code
);

ALTER TABLE public.obligations_fiscales ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS obligations_fiscales_staff ON public.obligations_fiscales;
CREATE POLICY obligations_fiscales_staff ON public.obligations_fiscales
  FOR ALL
  USING (public.is_back_office_user())
  WITH CHECK (public.is_back_office_user());

NOTIFY pgrst, 'reload schema';
