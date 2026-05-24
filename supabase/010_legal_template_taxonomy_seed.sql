-- Seed taxonomie juridique + mappings initiaux (8 modèles DOCX existants)
-- Exécuter après 010_legal_template_taxonomy.sql et présence des modèles en base.

-- ---------------------------------------------------------------------------
-- Formes juridiques
-- ---------------------------------------------------------------------------
INSERT INTO public.legal_forms (code, label) VALUES
  ('sarl', 'SARL'),
  ('sarl_au', 'SARL AU'),
  ('sas', 'SAS'),
  ('sa_ca', 'SA — Conseil d''administration'),
  ('sa_diretoire', 'SA — Directoire et conseil de surveillance'),
  ('snc', 'SNC'),
  ('scs', 'SCS'),
  ('societe_civile', 'Société civile'),
  ('filiale', 'Filiale'),
  ('succursale', 'Succursale'),
  ('autre', 'Autre')
ON CONFLICT (code) DO UPDATE SET label = EXCLUDED.label, is_active = true;

-- ---------------------------------------------------------------------------
-- Opérations (familles)
-- ---------------------------------------------------------------------------
INSERT INTO public.legal_operations (code, label, family) VALUES
  ('constitution', 'Constitution', 'constitution'),
  ('modification', 'Modification générale', 'modification'),
  ('dissolution', 'Dissolution', 'dissolution'),
  ('liquidation', 'Liquidation', 'dissolution'),
  ('cession_parts', 'Cession de parts', 'modification'),
  ('augmentation_capital', 'Augmentation de capital', 'modification'),
  ('reduction_capital', 'Réduction de capital', 'modification'),
  ('transfert_siege', 'Transfert de siège', 'modification'),
  ('changement_gerant', 'Changement de gérant', 'modification'),
  ('changement_denomination', 'Changement de dénomination', 'modification'),
  ('extension_objet_social', 'Extension d''objet social', 'modification'),
  ('mise_a_jour_statuts', 'Mise à jour des statuts', 'modification'),
  ('pouvoirs_signature', 'Pouvoirs de signature', 'modification'),
  ('transformation_forme_juridique', 'Transformation de forme juridique', 'modification')
ON CONFLICT (code) DO UPDATE
  SET label = EXCLUDED.label, family = EXCLUDED.family, is_active = true;

-- ---------------------------------------------------------------------------
-- Sous-types
-- ---------------------------------------------------------------------------
INSERT INTO public.legal_operation_subtypes (operation_id, code, label)
SELECT o.id, v.code, v.label
FROM public.legal_operations o
CROSS JOIN (
  VALUES
    ('transfert_siege', 'same_city', 'Transfert même ville'),
    ('transfert_siege', 'same_tribunal', 'Transfert même tribunal'),
    ('transfert_siege', 'different_tribunal', 'Transfert autre tribunal'),
    ('augmentation_capital', 'numeraire', 'Apport en numéraire'),
    ('augmentation_capital', 'apport_nature', 'Apport en nature'),
    ('augmentation_capital', 'incorporation_reserves', 'Incorporation de réserves'),
    ('augmentation_capital', 'compensation_creances', 'Compensation de créances'),
    ('cession_parts', 'cession_simple', 'Cession simple'),
    ('cession_parts', 'donation_parts', 'Donation de parts'),
    ('cession_parts', 'cession_avec_agrement', 'Cession avec agrément'),
    ('cession_parts', 'cession_entre_associes', 'Cession entre associés'),
    ('cession_parts', 'cession_a_tiers', 'Cession à un tiers'),
    ('dissolution', 'dissolution_anticipee', 'Dissolution anticipée'),
    ('dissolution', 'dissolution_et_liquidation', 'Dissolution et liquidation'),
    ('liquidation', 'liquidation_cloture', 'Clôture de liquidation')
) AS v(operation_code, code, label)
WHERE o.code = v.operation_code
ON CONFLICT (operation_id, code) DO UPDATE SET label = EXCLUDED.label, is_active = true;

-- ---------------------------------------------------------------------------
-- Métadonnées document_templates (8 fichiers)
-- ---------------------------------------------------------------------------
UPDATE public.document_templates dt SET
  legal_form_code = COALESCE(dt.legal_form_code, 'sarl'),
  operation_code = COALESCE(dt.operation_code, 'constitution'),
  document_type = CASE lower(dt.file_name)
    WHEN 'statuts.docx' THEN 'statuts'
    WHEN 'rc.docx' THEN 'demande_rc'
    WHEN 'procuration.docx' THEN 'pouvoir_formalites'
    WHEN 'bail.docx' THEN 'contrat_bail'
    WHEN 'domiciliation.docx' THEN 'domiciliation'
    WHEN 'aac050b.docx' THEN 'demande_administrative'
    WHEN 'adm050.docx' THEN 'demande_administrative'
    WHEN 'adhesion.docx' THEN 'demande_adhesion'
    ELSE COALESCE(dt.document_type, 'autre')
  END,
  is_active = true
WHERE lower(dt.file_name) IN (
  'statuts.docx', 'rc.docx', 'procuration.docx', 'bail.docx',
  'domiciliation.docx', 'aac050b.docx', 'adm050.docx', 'adhesion.docx'
);

-- ---------------------------------------------------------------------------
-- Mappings constitution — SARL (référence)
-- ---------------------------------------------------------------------------
INSERT INTO public.document_template_mappings (
  organization_id, template_id, legal_form_code, operation_code,
  operation_subtype_code, document_type, is_required, generation_order
)
SELECT
  dt.organization_id,
  dt.id,
  lf.code,
  'constitution',
  NULL,
  CASE lower(dt.file_name)
    WHEN 'statuts.docx' THEN 'statuts'
    WHEN 'rc.docx' THEN 'demande_rc'
    WHEN 'procuration.docx' THEN 'pouvoir_formalites'
    WHEN 'bail.docx' THEN 'contrat_bail'
    WHEN 'domiciliation.docx' THEN 'domiciliation'
    WHEN 'aac050b.docx' THEN 'demande_administrative'
    WHEN 'adm050.docx' THEN 'demande_administrative'
    WHEN 'adhesion.docx' THEN 'demande_adhesion'
    ELSE 'autre'
  END,
  CASE lower(dt.file_name)
    WHEN 'statuts.docx' THEN true
    WHEN 'rc.docx' THEN true
    WHEN 'procuration.docx' THEN true
    WHEN 'bail.docx' THEN false
    WHEN 'domiciliation.docx' THEN false
    WHEN 'aac050b.docx' THEN true
    WHEN 'adm050.docx' THEN true
    WHEN 'adhesion.docx' THEN false
    ELSE true
  END,
  CASE lower(dt.file_name)
    WHEN 'statuts.docx' THEN 10
    WHEN 'rc.docx' THEN 20
    WHEN 'procuration.docx' THEN 30
    WHEN 'bail.docx' THEN 40
    WHEN 'domiciliation.docx' THEN 50
    WHEN 'aac050b.docx' THEN 60
    WHEN 'adm050.docx' THEN 70
    WHEN 'adhesion.docx' THEN 80
    ELSE 100
  END
FROM public.document_templates dt
CROSS JOIN (
  SELECT code FROM public.legal_forms
  WHERE code IN ('sarl', 'sarl_au', 'sas', 'sa_ca', 'sa_diretoire', 'snc', 'scs', 'societe_civile')
) lf
WHERE lower(dt.file_name) IN (
  'statuts.docx', 'rc.docx', 'procuration.docx', 'bail.docx',
  'domiciliation.docx', 'aac050b.docx', 'adm050.docx', 'adhesion.docx'
)
AND NOT EXISTS (
  SELECT 1 FROM public.document_template_mappings m
  WHERE m.template_id = dt.id
    AND m.legal_form_code = lf.code
    AND m.operation_code = 'constitution'
    AND m.operation_subtype_code IS NULL
    AND m.document_type = CASE lower(dt.file_name)
      WHEN 'statuts.docx' THEN 'statuts'
      WHEN 'rc.docx' THEN 'demande_rc'
      WHEN 'procuration.docx' THEN 'pouvoir_formalites'
      WHEN 'bail.docx' THEN 'contrat_bail'
      WHEN 'domiciliation.docx' THEN 'domiciliation'
      WHEN 'aac050b.docx' THEN 'demande_administrative'
      WHEN 'adm050.docx' THEN 'demande_administrative'
      WHEN 'adhesion.docx' THEN 'demande_adhesion'
      ELSE 'autre'
    END
);

-- ---------------------------------------------------------------------------
-- Mappings spécifiques — exemples modification (sans doublon)
-- ---------------------------------------------------------------------------
INSERT INTO public.document_template_mappings (
  organization_id, template_id, legal_form_code, operation_code,
  operation_subtype_code, document_type, is_required, generation_order
)
SELECT
  dt.organization_id, dt.id, 'sarl', 'transfert_siege', 'different_tribunal',
  'statuts', true, 10
FROM public.document_templates dt
WHERE lower(dt.file_name) = 'statuts.docx'
AND NOT EXISTS (
  SELECT 1 FROM public.document_template_mappings m
  WHERE m.template_id = dt.id AND m.legal_form_code = 'sarl'
    AND m.operation_code = 'transfert_siege'
    AND m.operation_subtype_code = 'different_tribunal'
);

INSERT INTO public.document_template_mappings (
  organization_id, template_id, legal_form_code, operation_code,
  operation_subtype_code, document_type, is_required, generation_order
)
SELECT dt.organization_id, dt.id, 'sarl', 'transfert_siege', 'different_tribunal', 'demande_rc', true, 20
FROM public.document_templates dt WHERE lower(dt.file_name) = 'rc.docx'
AND NOT EXISTS (
  SELECT 1 FROM public.document_template_mappings m
  WHERE m.template_id = dt.id AND m.legal_form_code = 'sarl'
    AND m.operation_code = 'transfert_siege'
    AND m.operation_subtype_code = 'different_tribunal'
    AND m.document_type = 'demande_rc'
);

INSERT INTO public.document_template_mappings (
  organization_id, template_id, legal_form_code, operation_code,
  operation_subtype_code, document_type, is_required, generation_order
)
SELECT dt.organization_id, dt.id, 'sarl', 'augmentation_capital', 'compensation_creances', 'statuts', true, 10
FROM public.document_templates dt WHERE lower(dt.file_name) = 'statuts.docx'
AND NOT EXISTS (
  SELECT 1 FROM public.document_template_mappings m
  WHERE m.template_id = dt.id AND m.legal_form_code = 'sarl'
    AND m.operation_code = 'augmentation_capital'
    AND m.operation_subtype_code = 'compensation_creances'
);

INSERT INTO public.document_template_mappings (
  organization_id, template_id, legal_form_code, operation_code,
  operation_subtype_code, document_type, is_required, generation_order
)
SELECT dt.organization_id, dt.id, 'sarl', 'augmentation_capital', 'compensation_creances', 'demande_rc', true, 20
FROM public.document_templates dt WHERE lower(dt.file_name) = 'rc.docx'
AND NOT EXISTS (
  SELECT 1 FROM public.document_template_mappings m
  WHERE m.template_id = dt.id AND m.legal_form_code = 'sarl'
    AND m.operation_code = 'augmentation_capital'
    AND m.operation_subtype_code = 'compensation_creances'
    AND m.document_type = 'demande_rc'
);

-- SARL-AU constitution : sous-ensemble obligatoire (statuts + RC + procuration)
DELETE FROM public.document_template_mappings m
WHERE m.legal_form_code = 'sarl_au'
  AND m.operation_code = 'constitution'
  AND m.document_type IN ('contrat_bail', 'domiciliation', 'demande_adhesion');

-- ---------------------------------------------------------------------------
-- Clauses dynamiques (catalogue)
-- ---------------------------------------------------------------------------
INSERT INTO public.dynamic_clause_catalog (
  clause_code, clause_label, operation_code, operation_subtype_code,
  legal_form_code, clause_text, variables, conditions
) VALUES
  (
    'pouvoirs_signataire',
    'Pouvoirs spéciaux du signataire',
    'pouvoirs_signature',
    NULL,
    NULL,
    'Le gérant est investi de pouvoirs spéciaux pour représenter la société auprès de l''administration fiscale, des banques et des organismes sociaux, dans la limite des missions définies au présent acte.',
    '[]'::jsonb,
    '{}'::jsonb
  ),
  (
    'limitation_pouvoirs_gerant',
    'Limitation des pouvoirs du gérant',
    'constitution',
    NULL,
    'sarl',
    'Sauf décision collective contraire, le gérant ne peut contracter d''emprunt, donner garantie, acquérir ou aliéner un immeuble sans autorisation préalable des associés.',
    '[]'::jsonb,
    '{}'::jsonb
  ),
  (
    'agrement_cession',
    'Clause d''agrément — cession de parts',
    'cession_parts',
    'cession_avec_agrement',
    'sarl',
    'Toute cession de parts sociales à un tiers est subordonnée à l''agrément préalable de la collectivité des associés, statuant à la majorité requise par les statuts.',
    '[]'::jsonb,
    '{}'::jsonb
  ),
  (
    'transfert_siege_different_tribunal',
    'Transfert de siège — autre tribunal',
    'transfert_siege',
    'different_tribunal',
    'sarl',
    'Le siège social est transféré à l''adresse indiquée aux présentes. La société fera procéder à toutes les formalités de publicité et d''immatriculation auprès du tribunal compétent du nouveau ressort.',
    '["siege_social"]'::jsonb,
    '{}'::jsonb
  ),
  (
    'augmentation_capital_compensation',
    'Augmentation par compensation de créances',
    'augmentation_capital',
    'compensation_creances',
    'sarl',
    'L''augmentation du capital social est réalisée par compensation de créances certaines, liquides et exigibles détenues par les associés, conformément au rapport du commissaire aux apports.',
    '["capital_social"]'::jsonb,
    '{}'::jsonb
  ),
  (
    'depot_compte_bancaire',
    'Dépôt du capital sur compte bancaire',
    'constitution',
    NULL,
    NULL,
    'Les associés déclarent avoir effectué le dépôt de la somme de {{capital_social}} sur le compte bancaire ouvert au nom de la société en formation.',
    '["capital_social"]'::jsonb,
    '{}'::jsonb
  ),
  (
    'continuation_malgre_pertes',
    'Continuation malgré les pertes',
    'modification',
    NULL,
    NULL,
    'Les associés, informés de la situation nette comptable, décident de poursuivre l''activité sociale malgré l''existence de pertes absorbant la moitié du capital social.',
    '[]'::jsonb,
    '{}'::jsonb
  )
ON CONFLICT (clause_code) DO UPDATE SET
  clause_label = EXCLUDED.clause_label,
  clause_text = EXCLUDED.clause_text,
  operation_code = EXCLUDED.operation_code,
  operation_subtype_code = EXCLUDED.operation_subtype_code,
  legal_form_code = EXCLUDED.legal_form_code,
  is_active = true;

-- Règles placeholder par modèle statuts
INSERT INTO public.template_clause_rules (template_id, clause_code, placeholder, is_required)
SELECT dt.id, c.clause_code, '{{clause_' || c.clause_code || '}}', false
FROM public.document_templates dt
CROSS JOIN (
  VALUES
    ('limitation_pouvoirs_gerant'),
    ('depot_compte_bancaire'),
    ('transfert_siege_different_tribunal'),
    ('augmentation_capital_compensation'),
    ('agrement_cession')
) AS c(clause_code)
WHERE lower(dt.file_name) = 'statuts.docx'
AND NOT EXISTS (
  SELECT 1 FROM public.template_clause_rules r
  WHERE r.template_id = dt.id AND r.clause_code = c.clause_code
);
