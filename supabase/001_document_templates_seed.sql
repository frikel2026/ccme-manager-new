-- =============================================================================
-- CCME Manager — Seed document_templates (optionnel)
-- Prérequis : supabase/001_document_templates_schema.sql exécuté en entier
-- =============================================================================

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_tables
    WHERE schemaname = 'public'
      AND tablename = 'document_templates'
  ) THEN
    RAISE EXCEPTION
      'Table public.document_templates absente. Exécutez d''abord supabase/001_document_templates_schema.sql (fichier entier, du début à la fin).';
  END IF;
END $$;

DO $$
DECLARE
  v_org_id uuid := '00000000-0000-4000-8000-000000000001';
  v_tpl_statuts uuid;
  v_tpl_rc uuid;
  v_tpl_proc uuid;
  v_dummy_docx bytea := decode(
    '504b0304140006000800000021000000000000000000000000000000000000',
    'hex'
  );
BEGIN
  INSERT INTO public.variable_catalog (organization_id, variable_key, label, description, example_value)
  VALUES
    (v_org_id, 'denomination_sociale', 'Dénomination sociale', 'Raison sociale', 'ALPHA SARL'),
    (v_org_id, 'siege_social', 'Siège social', 'Adresse du siège', 'Tanger, Maroc'),
    (v_org_id, 'capital_social', 'Capital social', 'Montant du capital', '100 000 MAD'),
    (v_org_id, 'objet_social', 'Objet social', 'Activité principale', 'Conseil et services'),
    (v_org_id, 'gerant_nom', 'Nom du gérant', 'Nom complet', 'Benali'),
    (v_org_id, 'gerant_prenom', 'Prénom du gérant', 'Prénom', 'Karim'),
    (v_org_id, 'gerant_cin', 'CIN du gérant', 'Numéro CIN', 'AB123456'),
    (v_org_id, 'gerant_adresse', 'Adresse du gérant', 'Adresse complète', 'Tanger'),
    (v_org_id, 'associes_liste', 'Liste des associés', 'Texte multiligne', '1. Associé A — 50 %'),
    (v_org_id, 'representant_nom', 'Représentant légal', 'Nom complet', 'Alaoui'),
    (v_org_id, 'representant_cin', 'CIN représentant', 'Numéro CIN', 'CD789012')
  ON CONFLICT (organization_id, variable_key) DO UPDATE
    SET label = EXCLUDED.label,
        description = EXCLUDED.description,
        example_value = EXCLUDED.example_value;

  INSERT INTO public.document_templates (
    organization_id, slug, file_name, title, file_extension, file_data,
    operation_type, document_type, document_sub_type, requirement_status,
    legal_forms, status, notes, condition_text, metadata
  ) VALUES
    (v_org_id, 'tpl-statuts', 'STATUTS.doc', 'Statuts de constitution', 'doc', v_dummy_docx,
     'constitution', 'statuts', NULL, 'Obligatoire', ARRAY['SARL','SARL_AU']::text[], 'active', NULL, NULL, '{"legacy_id":"tpl-statuts"}'::jsonb),
    (v_org_id, 'tpl-rc', 'RC.doc', 'Demande d''immatriculation au registre de commerce', 'doc', v_dummy_docx,
     'constitution', 'demande_rc', NULL, 'Obligatoire', ARRAY['SARL','SARL_AU','SAS','SA','FILIALE','SUCCURSALE']::text[], 'active', NULL, NULL, '{"legacy_id":"tpl-rc"}'::jsonb),
    (v_org_id, 'tpl-procuration', 'Procuration spéciale.docx', 'Procuration spéciale pour formalités', 'docx', v_dummy_docx,
     'constitution', 'pouvoir_formalites', NULL, 'Recommandé', ARRAY['SARL','SARL_AU','SAS','SA','FILIALE','SUCCURSALE']::text[], 'active',
     'Obligatoire si CCME réalise les formalités pour le compte du client.', NULL, '{"legacy_id":"tpl-procuration"}'::jsonb),
    (v_org_id, 'tpl-bail-commercial', 'Contrat de bail commercial fathia.docx', 'Contrat de bail commercial', 'docx', v_dummy_docx,
     'constitution', 'justificatif_siege_social', 'contrat_bail_commercial', 'Conditionnel',
     ARRAY['SARL','SARL_AU','SAS','SA','FILIALE','SUCCURSALE']::text[], 'active', NULL,
     'Requis uniquement si le siège social est justifié par un bail commercial.', '{"legacy_id":"tpl-bail-commercial"}'::jsonb),
    (v_org_id, 'tpl-demande', 'demande.docx', 'Demande administrative', 'docx', v_dummy_docx,
     'constitution', 'demande_administrative', NULL, 'Conditionnel',
     ARRAY['SARL','SARL_AU','SAS','SA','FILIALE','SUCCURSALE']::text[], 'active', NULL, NULL, '{"legacy_id":"tpl-demande"}'::jsonb),
    (v_org_id, 'tpl-adhesion', 'DEMANDE D''ADHESION.docx', 'Demande d''adhésion', 'docx', v_dummy_docx,
     'constitution', 'demande_adhesion', NULL, 'Conditionnel', ARRAY['SARL','SARL_AU','SAS','SA']::text[], 'to_review', NULL, NULL, '{"legacy_id":"tpl-adhesion"}'::jsonb),
    (v_org_id, 'tpl-aac-50b', 'aac_50b_16.docx', 'Document administratif à identifier', 'docx', v_dummy_docx,
     'constitution', 'autre', NULL, 'À vérifier', ARRAY['SARL','SARL_AU','SAS','SA']::text[], 'to_review',
     'Modèle AAC 50b — classification à confirmer.', NULL, '{"legacy_id":"tpl-aac-50b"}'::jsonb),
    (v_org_id, 'tpl-adm-50b', 'adm_50b_16.docx', 'Document administratif à identifier', 'docx', v_dummy_docx,
     'constitution', 'autre', NULL, 'À vérifier', ARRAY['SARL','SARL_AU','SAS','SA']::text[], 'to_review',
     'Modèle ADM 50b — classification à confirmer.', NULL, '{"legacy_id":"tpl-adm-50b"}'::jsonb)
  ON CONFLICT (organization_id, slug) DO UPDATE
    SET title = EXCLUDED.title,
        file_name = EXCLUDED.file_name,
        status = EXCLUDED.status,
        updated_at = now();

  SELECT id INTO v_tpl_statuts FROM public.document_templates WHERE organization_id = v_org_id AND slug = 'tpl-statuts';
  SELECT id INTO v_tpl_rc FROM public.document_templates WHERE organization_id = v_org_id AND slug = 'tpl-rc';
  SELECT id INTO v_tpl_proc FROM public.document_templates WHERE organization_id = v_org_id AND slug = 'tpl-procuration';

  INSERT INTO public.template_variable_definitions (template_id, variable_key, label, description, is_required, example_value, sort_order)
  SELECT v_tpl_statuts, v.variable_key, v.label, v.description, v.is_required, v.example_value, v.sort_order
  FROM (VALUES
    ('denomination_sociale', 'Dénomination sociale', 'Raison sociale', true, 'ALPHA SARL', 1),
    ('siege_social', 'Siège social', 'Adresse', true, 'Tanger, Maroc', 2),
    ('capital_social', 'Capital social', 'Montant', true, '100 000 MAD', 3),
    ('objet_social', 'Objet social', 'Activité', true, 'Conseil', 4),
    ('repartition_parts', 'Répartition des parts', 'Tableau associés', false, NULL, 5),
    ('associes_liste', 'Liste des associés', 'Texte', false, NULL, 6),
    ('gerant_nom', 'Nom du gérant', NULL, false, 'Benali', 7),
    ('gerant_prenom', 'Prénom du gérant', NULL, false, 'Karim', 8),
    ('gerant_cin', 'CIN du gérant', NULL, false, 'AB123456', 9)
  ) AS v(variable_key, label, description, is_required, example_value, sort_order)
  ON CONFLICT (template_id, variable_key) DO NOTHING;

  INSERT INTO public.template_variable_definitions (template_id, variable_key, label, description, is_required, example_value, sort_order)
  SELECT v_tpl_rc, v.variable_key, v.label, v.description, v.is_required, v.example_value, v.sort_order
  FROM (VALUES
    ('denomination_sociale', 'Dénomination sociale', 'Raison sociale', true, 'ALPHA SARL', 1),
    ('numero_certificat_negatif', 'N° certificat négatif', 'OMPIC', true, 'CN-2026-0001', 2)
  ) AS v(variable_key, label, description, is_required, example_value, sort_order)
  ON CONFLICT (template_id, variable_key) DO NOTHING;

  INSERT INTO public.template_variable_definitions (template_id, variable_key, label, description, is_required, example_value, sort_order)
  SELECT v_tpl_proc, v.variable_key, v.label, v.description, v.is_required, v.example_value, v.sort_order
  FROM (VALUES
    ('mandant', 'Mandant', 'Client', true, 'Client X', 1),
    ('mandataire', 'Mandataire', 'CCME', true, 'Cabinet CCME', 2)
  ) AS v(variable_key, label, description, is_required, example_value, sort_order)
  ON CONFLICT (template_id, variable_key) DO NOTHING;

  INSERT INTO public.generated_documents (
    organization_id,
    template_id,
    template_version,
    dossier_ref,
    legal_form,
    output_file_name,
    output_data,
    variables_snapshot,
    generation_status,
    generation_duration_ms,
    source_context
  )
  SELECT
    v_org_id,
    v_tpl_statuts,
    1,
    'CCME-2026-0001',
    'SARL',
    'STATUTS_ALPHA_SARL_genere.docx',
    v_dummy_docx,
    jsonb_build_object(
      'denomination_sociale', 'ALPHA SARL',
      'siege_social', 'Tanger, Maroc',
      'capital_social', '100 000 MAD',
      'gerant_nom', 'Benali',
      'gerant_prenom', 'Karim',
      'gerant_cin', 'AB123456',
      'associes_liste', E'1. Karim Benali — Associé et gérant — 100 %'
    ),
    'success',
    842,
    '{"route":"/creation-entreprise/demande","step":"redaction"}'::jsonb
  WHERE v_tpl_statuts IS NOT NULL;

  RAISE NOTICE 'Seed OK — organization_id = %', v_org_id;
END $$;
