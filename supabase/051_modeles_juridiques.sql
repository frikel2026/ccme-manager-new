-- Modèles juridiques ERP + variables de fusion documentaire
-- npm run db:modeles-juridiques

CREATE TABLE IF NOT EXISTS public.modeles_juridiques (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nom           text NOT NULL,
  code          text UNIQUE NOT NULL,
  type_doc      text NOT NULL,
  operation     text NOT NULL,
  fichier_nom   text,
  storage_path  text,
  statut        text DEFAULT 'actif'
    CHECK (statut IN ('actif', 'inactif', 'brouillon')),
  description   text,
  created_at    timestamptz DEFAULT now(),
  updated_at    timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.modele_variables (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  modele_id     uuid NOT NULL REFERENCES public.modeles_juridiques (id) ON DELETE CASCADE,
  cle           text NOT NULL,
  libelle       text NOT NULL,
  description   text,
  exemple       text,
  obligatoire   boolean DEFAULT true,
  ordre         int DEFAULT 0,
  created_at    timestamptz DEFAULT now(),
  UNIQUE (modele_id, cle)
);

CREATE INDEX IF NOT EXISTS idx_modele_variables_modele ON public.modele_variables (modele_id, ordre);

INSERT INTO public.modeles_juridiques (nom, code, type_doc, operation, fichier_nom, statut)
VALUES
  ('Statuts de constitution', 'STATUTS', 'Statuts', 'constitution', 'STATUTS.doc', 'actif'),
  ('Demande immatriculation RC', 'RC', 'Demande', 'constitution', 'RC.doc', 'actif'),
  ('Procuration spéciale pour formalités', 'PROCURATION', 'Procuration', 'constitution', 'Procuration_speciale.docx', 'actif'),
  ('PV Assemblée Générale', 'PV_AG', 'PV AG', 'modification', 'PV_AG.doc', 'actif'),
  ('Acte de cession de parts', 'CESSION', 'Cession', 'modification', 'Cession_parts.doc', 'actif'),
  ('Dissolution de société', 'DISSOLUTION', 'Dissolution', 'dissolution', 'Dissolution.doc', 'actif')
ON CONFLICT (code) DO NOTHING;

WITH m AS (SELECT id FROM public.modeles_juridiques WHERE code = 'STATUTS')
INSERT INTO public.modele_variables (modele_id, cle, libelle, description, exemple, ordre)
SELECT m.id, v.cle, v.libelle, v.description, v.exemple, v.ordre
FROM m,
  (VALUES
    ('denomination_sociale', 'Dénomination sociale', 'Raison sociale de la société', 'ALPHA SARL', 1),
    ('siege_social', 'Siège social', 'Adresse du siège', 'Casablanca, Maroc', 2),
    ('capital_social', 'Capital social', 'Montant du capital', '100 000 MAD', 3),
    ('objet_social', 'Objet social', 'Activité principale', 'Conseil et services', 4),
    ('repartition_parts', 'Répartition des parts', 'Tableau des associés', '', 5)
  ) AS v(cle, libelle, description, exemple, ordre)
ON CONFLICT (modele_id, cle) DO NOTHING;

WITH m AS (SELECT id FROM public.modeles_juridiques WHERE code = 'RC')
INSERT INTO public.modele_variables (modele_id, cle, libelle, description, exemple, ordre)
SELECT m.id, v.cle, v.libelle, v.description, v.exemple, v.ordre
FROM m,
  (VALUES
    ('denomination_sociale', 'Dénomination sociale', 'Raison sociale', 'ALPHA SARL', 1),
    ('siege_social', 'Siège social', 'Adresse du siège', 'Casablanca', 2),
    ('capital_social', 'Capital social', 'Montant du capital', '100 000 MAD', 3),
    ('objet_social', 'Objet social', 'Activité principale', 'Commerce', 4),
    ('numero_certificat_negatif', 'N° certificat négatif', 'Numéro certificat OMPIC', 'CN-2026-XXXX', 5)
  ) AS v(cle, libelle, description, exemple, ordre)
ON CONFLICT (modele_id, cle) DO NOTHING;

ALTER TABLE public.modeles_juridiques ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.modele_variables ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS modeles_juridiques_staff ON public.modeles_juridiques;
CREATE POLICY modeles_juridiques_staff ON public.modeles_juridiques
  FOR ALL TO authenticated
  USING (public.is_back_office_user())
  WITH CHECK (public.is_back_office_user());

DROP POLICY IF EXISTS modele_variables_staff ON public.modele_variables;
CREATE POLICY modele_variables_staff ON public.modele_variables
  FOR ALL TO authenticated
  USING (public.is_back_office_user())
  WITH CHECK (public.is_back_office_user());

NOTIFY pgrst, 'reload schema';
