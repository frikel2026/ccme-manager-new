-- =============================================================================
-- CCME Manager — Activation des services de Modification d'entreprise
-- Migration idempotente : peut être ré-exécutée sans risque.
-- Pré-requis : 999_activate_all_ccme_services.sql (tables dossiers, document_templates,
--              legal_operations, document_template_mappings, dynamic_clause_catalog).
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Extensions
-- -----------------------------------------------------------------------------

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- -----------------------------------------------------------------------------
-- Ajouts colonnes sur dossiers (compat)
-- -----------------------------------------------------------------------------

ALTER TABLE public.dossiers ADD COLUMN IF NOT EXISTS operation_family text;
ALTER TABLE public.dossiers ADD COLUMN IF NOT EXISTS submitted_by_email text;
ALTER TABLE public.dossiers ADD COLUMN IF NOT EXISTS source text DEFAULT 'public_form';

CREATE INDEX IF NOT EXISTS idx_dossiers_operation_family
  ON public.dossiers (operation_family);
CREATE INDEX IF NOT EXISTS idx_dossiers_operation_code
  ON public.dossiers (operation_code);

-- -----------------------------------------------------------------------------
-- Vues d'alias attendues par la spec
-- -----------------------------------------------------------------------------

CREATE OR REPLACE VIEW public.legal_modification_types AS
SELECT id, code, label, family, is_active, created_at
FROM public.legal_operations
WHERE family = 'modification' OR code IN ('dissolution','liquidation','cession_parts',
                                          'augmentation_capital','reduction_capital',
                                          'transfert_siege','changement_gerant',
                                          'changement_denomination','extension_objet_social',
                                          'mise_a_jour_statuts','pouvoirs_signature',
                                          'transformation_forme_juridique');

CREATE OR REPLACE VIEW public.legal_modification_subtypes AS
SELECT s.id, s.operation_id, o.code AS operation_code, s.code, s.label,
       s.is_active, s.created_at
FROM public.legal_operation_subtypes s
JOIN public.legal_operations o ON o.id = s.operation_id;

CREATE OR REPLACE VIEW public.legal_dossiers AS
SELECT d.*, c.name AS client_name
FROM public.dossiers d
LEFT JOIN public.clients c ON c.id = d.client_id
WHERE d.operation_code IS NOT NULL;

GRANT SELECT ON public.legal_modification_types TO authenticated;
GRANT SELECT ON public.legal_modification_subtypes TO authenticated;
GRANT SELECT ON public.legal_dossiers TO authenticated;

-- -----------------------------------------------------------------------------
-- legal_dossier_steps : suivi du workflow par dossier
-- -----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.legal_dossier_steps (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  dossier_id uuid NOT NULL REFERENCES public.dossiers (id) ON DELETE CASCADE,
  step_code text NOT NULL CHECK (step_code IN (
    'demande','documents','redaction','validation','depot','cloture'
  )),
  step_order integer NOT NULL,
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending','in_progress','blocked','completed','skipped')),
  started_at timestamptz,
  completed_at timestamptz,
  assigned_to uuid REFERENCES public.staff_profiles (id) ON DELETE SET NULL,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (dossier_id, step_code)
);

CREATE INDEX IF NOT EXISTS idx_dossier_steps_dossier
  ON public.legal_dossier_steps (dossier_id);
CREATE INDEX IF NOT EXISTS idx_dossier_steps_status
  ON public.legal_dossier_steps (status);

DROP TRIGGER IF EXISTS trg_dossier_steps_updated_at ON public.legal_dossier_steps;
CREATE TRIGGER trg_dossier_steps_updated_at BEFORE UPDATE ON public.legal_dossier_steps
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

ALTER TABLE public.legal_dossier_steps ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS legal_dossier_steps_read_staff ON public.legal_dossier_steps;
CREATE POLICY legal_dossier_steps_read_staff ON public.legal_dossier_steps
  FOR SELECT TO authenticated USING (public.is_back_office_user());

DROP POLICY IF EXISTS legal_dossier_steps_write_staff ON public.legal_dossier_steps;
CREATE POLICY legal_dossier_steps_write_staff ON public.legal_dossier_steps
  FOR ALL TO authenticated
  USING (public.is_back_office_user())
  WITH CHECK (public.is_back_office_user());

GRANT SELECT ON public.legal_dossier_steps TO authenticated;
GRANT ALL ON public.legal_dossier_steps TO service_role;

-- Fonction utilitaire : initialise les 6 étapes pour un dossier
CREATE OR REPLACE FUNCTION public.init_dossier_workflow(p_dossier_id uuid)
RETURNS void LANGUAGE plpgsql AS $$
DECLARE
  step record;
BEGIN
  FOR step IN
    SELECT * FROM (VALUES
      ('demande',    1),
      ('documents',  2),
      ('redaction',  3),
      ('validation', 4),
      ('depot',      5),
      ('cloture',    6)
    ) AS s(code, ord)
  LOOP
    INSERT INTO public.legal_dossier_steps
      (dossier_id, step_code, step_order, status,
       started_at, completed_at)
    VALUES (
      p_dossier_id, step.code, step.ord,
      CASE WHEN step.code = 'demande' THEN 'completed' ELSE 'pending' END,
      CASE WHEN step.code = 'demande' THEN now() ELSE NULL END,
      CASE WHEN step.code = 'demande' THEN now() ELSE NULL END
    )
    ON CONFLICT (dossier_id, step_code) DO NOTHING;
  END LOOP;
END;
$$;

-- -----------------------------------------------------------------------------
-- legal_required_documents : documents attendus par dossier
-- -----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.legal_required_documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  dossier_id uuid NOT NULL REFERENCES public.dossiers (id) ON DELETE CASCADE,
  document_type text NOT NULL,
  label text NOT NULL,
  is_provided boolean NOT NULL DEFAULT false,
  provided_document_id uuid REFERENCES public.documents_repository (id) ON DELETE SET NULL,
  is_required boolean NOT NULL DEFAULT true,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_required_documents_dossier
  ON public.legal_required_documents (dossier_id);

DROP TRIGGER IF EXISTS trg_required_documents_updated_at ON public.legal_required_documents;
CREATE TRIGGER trg_required_documents_updated_at BEFORE UPDATE ON public.legal_required_documents
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

ALTER TABLE public.legal_required_documents ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS legal_required_documents_read_staff ON public.legal_required_documents;
CREATE POLICY legal_required_documents_read_staff ON public.legal_required_documents
  FOR SELECT TO authenticated USING (public.is_back_office_user());

DROP POLICY IF EXISTS legal_required_documents_write_staff ON public.legal_required_documents;
CREATE POLICY legal_required_documents_write_staff ON public.legal_required_documents
  FOR ALL TO authenticated
  USING (public.is_back_office_user())
  WITH CHECK (public.is_back_office_user());

GRANT SELECT ON public.legal_required_documents TO authenticated;
GRANT ALL ON public.legal_required_documents TO service_role;

-- -----------------------------------------------------------------------------
-- Seed taxonomie modification (idempotent)
-- -----------------------------------------------------------------------------

INSERT INTO public.legal_operations (code, label, family) VALUES
  ('modification','Modification générale','modification'),
  ('dissolution','Dissolution','dissolution'),
  ('liquidation','Liquidation','dissolution'),
  ('cession_parts','Cession de parts','modification'),
  ('augmentation_capital','Augmentation de capital','modification'),
  ('reduction_capital','Réduction de capital','modification'),
  ('transfert_siege','Transfert de siège','modification'),
  ('changement_gerant','Changement de gérant','modification'),
  ('changement_denomination','Changement de dénomination','modification'),
  ('extension_objet_social','Changement d''activité / extension objet social','modification'),
  ('mise_a_jour_statuts','Mise à jour des statuts','modification'),
  ('pouvoirs_signature','Pouvoirs / signataire autorisé','modification'),
  ('transformation_forme_juridique','Transformation de forme juridique','modification')
ON CONFLICT (code) DO UPDATE SET
  label = EXCLUDED.label, family = EXCLUDED.family, is_active = true;

-- Sous-types
INSERT INTO public.legal_operation_subtypes (operation_id, code, label)
SELECT o.id, v.code, v.label
FROM public.legal_operations o
JOIN (VALUES
  -- transfert_siege
  ('transfert_siege', 'same_city',          'Même ville'),
  ('transfert_siege', 'same_tribunal',      'Même tribunal'),
  ('transfert_siege', 'different_tribunal', 'Autre tribunal'),
  -- augmentation_capital
  ('augmentation_capital', 'numeraire',                 'Apport en numéraire'),
  ('augmentation_capital', 'apport_nature',             'Apport en nature'),
  ('augmentation_capital', 'incorporation_reserves',    'Incorporation de réserves'),
  ('augmentation_capital', 'compensation_creances',     'Compensation de créances'),
  -- cession_parts
  ('cession_parts', 'cession_simple',         'Cession simple'),
  ('cession_parts', 'donation_parts',         'Donation de parts'),
  ('cession_parts', 'cession_entre_associes', 'Entre associés'),
  ('cession_parts', 'cession_a_tiers',        'À un tiers'),
  ('cession_parts', 'cession_avec_agrement',  'Avec agrément'),
  -- dissolution / liquidation
  ('dissolution', 'dissolution_anticipee',      'Dissolution anticipée'),
  ('dissolution', 'dissolution_et_liquidation', 'Dissolution et liquidation'),
  ('liquidation', 'cloture_liquidation',        'Clôture de liquidation'),
  -- changement_gerant
  ('changement_gerant', 'nomination_gerant',        'Nomination de gérant'),
  ('changement_gerant', 'demission_gerant',         'Démission'),
  ('changement_gerant', 'revocation_gerant',        'Révocation'),
  ('changement_gerant', 'changement_gerant_unique', 'Changement gérant unique'),
  -- changement_activite (extension_objet_social)
  ('extension_objet_social', 'extension_objet_social',         'Extension d''objet social'),
  ('extension_objet_social', 'suppression_activite',           'Suppression d''activité'),
  ('extension_objet_social', 'changement_activite_principale', 'Changement d''activité principale')
) AS v(operation_code, code, label) ON o.code = v.operation_code
ON CONFLICT (operation_id, code) DO UPDATE SET label = EXCLUDED.label, is_active = true;

-- -----------------------------------------------------------------------------
-- Catalogue de clauses dynamiques pour modifications
-- -----------------------------------------------------------------------------

INSERT INTO public.dynamic_clause_catalog (
  clause_code, clause_label, operation_code, operation_subtype_code,
  legal_form_code, clause_text, variables, conditions
) VALUES
  ('transfert_siege', 'Clause transfert de siège',
   'transfert_siege', NULL, NULL,
   'Les associés décident de transférer le siège social à l''adresse suivante : {{nouveau_siege}}. Les statuts seront mis à jour en conséquence.',
   '["nouveau_siege"]'::jsonb, '{}'::jsonb),

  ('augmentation_capital', 'Clause augmentation de capital',
   'augmentation_capital', NULL, NULL,
   'Le capital social est porté de {{capital_ancien}} à {{capital_nouveau}}, soit une augmentation de {{capital_augmentation}}.',
   '["capital_ancien","capital_nouveau","capital_augmentation"]'::jsonb, '{}'::jsonb),

  ('compensation_creances', 'Compensation de créances certaines liquides et exigibles',
   'augmentation_capital', 'compensation_creances', NULL,
   'L''augmentation de capital est libérée par compensation avec des créances certaines, liquides et exigibles détenues par les associés sur la société.',
   '[]'::jsonb, '{}'::jsonb),

  ('agrement_cession', 'Agrément des associés à la cession',
   'cession_parts', 'cession_avec_agrement', NULL,
   'La cession est subordonnée à l''agrément des associés représentant au moins les trois quarts du capital social, conformément à la loi 5-96.',
   '[]'::jsonb, '{}'::jsonb),

  ('cession_a_tiers', 'Cession à un tiers — droit de préemption',
   'cession_parts', 'cession_a_tiers', NULL,
   'Tout projet de cession à un tiers doit être notifié à la société et aux autres associés qui disposent d''un droit de préemption.',
   '[]'::jsonb, '{}'::jsonb),

  ('changement_gerant', 'Changement de gérant',
   'changement_gerant', NULL, NULL,
   'Monsieur/Madame {{ancien_gerant}} est démis(e) de ses fonctions de gérant. Monsieur/Madame {{nouveau_gerant}} est nommé(e) en qualité de nouveau gérant.',
   '["ancien_gerant","nouveau_gerant"]'::jsonb, '{}'::jsonb),

  ('limitation_pouvoirs_gerant', 'Limitation des pouvoirs du gérant',
   'changement_gerant', NULL, NULL,
   'Les pouvoirs du gérant sont limités aux opérations courantes ; tout acte excédant {{plafond_pouvoirs}} requiert l''accord préalable de l''assemblée.',
   '["plafond_pouvoirs"]'::jsonb, '{}'::jsonb),

  ('pouvoirs_signataire', 'Pouvoirs spéciaux du signataire',
   'pouvoirs_signature', NULL, NULL,
   'Monsieur/Madame {{signataire}} est habilité(e) à représenter la société pour {{portee_pouvoirs}}, pour une durée de {{duree_pouvoirs}}.',
   '["signataire","portee_pouvoirs","duree_pouvoirs"]'::jsonb, '{}'::jsonb),

  ('dissolution', 'Clause de dissolution',
   'dissolution', NULL, NULL,
   'Les associés décident la dissolution anticipée de la société à compter du {{date_dissolution}}. La société subsiste pour les besoins de la liquidation.',
   '["date_dissolution"]'::jsonb, '{}'::jsonb),

  ('liquidation', 'Désignation du liquidateur',
   'liquidation', NULL, NULL,
   'Monsieur/Madame {{liquidateur}} est désigné(e) liquidateur, avec les pouvoirs les plus étendus pour mener à bien les opérations de liquidation.',
   '["liquidateur"]'::jsonb, '{}'::jsonb)
ON CONFLICT (clause_code) DO UPDATE SET
  clause_label = EXCLUDED.clause_label,
  operation_code = EXCLUDED.operation_code,
  operation_subtype_code = EXCLUDED.operation_subtype_code,
  clause_text = EXCLUDED.clause_text,
  variables = EXCLUDED.variables,
  is_active = true;

-- -----------------------------------------------------------------------------
-- Mappings modèles existants (statuts + PV) → opérations de modification SARL
-- (lien minimal pour activer le workflow ; étendre dans /admin/templates)
-- -----------------------------------------------------------------------------

DO $$
DECLARE
  v_statuts uuid;
  v_pv uuid;
  v_op record;
  v_forms text[] := ARRAY['sarl','sarl_au','sas','sa_ca','snc','scs','societe_civile'];
  v_form text;
BEGIN
  SELECT id INTO v_statuts FROM public.document_templates
    WHERE lower(file_name) IN ('statuts.docx','statuts.doc')
    LIMIT 1;

  SELECT id INTO v_pv FROM public.document_templates
    WHERE lower(file_name) IN ('procuration.docx','procuration.doc')
       OR lower(file_name) LIKE 'pv%'
    LIMIT 1;

  -- Mappings minimum : statuts pour chaque opération de modification
  IF v_statuts IS NOT NULL THEN
    FOR v_op IN
      SELECT code FROM public.legal_operations
      WHERE family IN ('modification','dissolution')
        AND code NOT IN ('constitution')
    LOOP
      FOREACH v_form IN ARRAY v_forms LOOP
        INSERT INTO public.document_template_mappings (
          organization_id, template_id, legal_form_code, operation_code,
          operation_subtype_code, document_type, is_required, generation_order
        )
        SELECT
          '00000000-0000-4000-8000-000000000001'::uuid,
          v_statuts, v_form, v_op.code, NULL,
          'statuts', true, 10
        WHERE NOT EXISTS (
          SELECT 1 FROM public.document_template_mappings m
          WHERE m.template_id = v_statuts
            AND m.legal_form_code = v_form
            AND m.operation_code = v_op.code
            AND m.operation_subtype_code IS NULL
            AND m.document_type = 'statuts'
        );
      END LOOP;
    END LOOP;
  END IF;

  -- PV / procuration si disponible
  IF v_pv IS NOT NULL THEN
    FOR v_op IN
      SELECT code FROM public.legal_operations
      WHERE family IN ('modification','dissolution')
        AND code NOT IN ('constitution')
    LOOP
      FOREACH v_form IN ARRAY v_forms LOOP
        INSERT INTO public.document_template_mappings (
          organization_id, template_id, legal_form_code, operation_code,
          operation_subtype_code, document_type, is_required, generation_order
        )
        SELECT
          '00000000-0000-4000-8000-000000000001'::uuid,
          v_pv, v_form, v_op.code, NULL,
          'pouvoir_formalites', true, 20
        WHERE NOT EXISTS (
          SELECT 1 FROM public.document_template_mappings m
          WHERE m.template_id = v_pv
            AND m.legal_form_code = v_form
            AND m.operation_code = v_op.code
            AND m.operation_subtype_code IS NULL
            AND m.document_type = 'pouvoir_formalites'
        );
      END LOOP;
    END LOOP;
  END IF;
END $$;

-- -----------------------------------------------------------------------------
-- Notification PostgREST
-- -----------------------------------------------------------------------------

NOTIFY pgrst, 'reload schema';
