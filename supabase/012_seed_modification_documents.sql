-- =============================================================================
-- CCME Manager — Seed : types de modification, sous-types, checklists, clauses
-- Idempotent (ON CONFLICT DO UPDATE / DO NOTHING).
-- Exécuter après 999_fix_mixed_modification_engine.sql
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. Types de modification
-- -----------------------------------------------------------------------------

INSERT INTO public.legal_modification_types (code, label, description) VALUES
  ('transfert_siege',              'Transfert de siège social',            'Changement d''adresse du siège social (même ville, même tribunal ou autre tribunal)'),
  ('changement_gerant',            'Changement de gérant',                 'Nomination, démission, révocation ou changement du gérant'),
  ('changement_denomination',      'Changement de dénomination',           'Changement de la raison sociale, ajout d''un sigle ou d''un nom commercial'),
  ('extension_objet_social',       'Changement d''activité / objet social','Extension, suppression ou modification de l''objet social'),
  ('cession_parts',                'Cession de parts sociales',            'Transfert de parts entre associés ou à des tiers'),
  ('augmentation_capital',         'Augmentation de capital',              'Augmentation du capital social par différents mécanismes'),
  ('reduction_capital',            'Réduction de capital',                 'Réduction du capital social motivée ou non par des pertes'),
  ('mise_a_jour_statuts',          'Mise à jour des statuts',              'Refonte ou correction des statuts'),
  ('pouvoirs_signature',           'Pouvoirs / signataire autorisé',       'Désignation ou révocation d''un signataire autorisé'),
  ('dissolution',                  'Dissolution',                          'Dissolution anticipée, pour terme ou pour pertes'),
  ('liquidation',                  'Liquidation',                          'Nomination du liquidateur et clôture de la liquidation'),
  ('transformation_forme_juridique','Transformation de forme juridique',   'Transformation entre formes sociales')
ON CONFLICT (code) DO UPDATE SET label = EXCLUDED.label, description = EXCLUDED.description, is_active = true;

-- -----------------------------------------------------------------------------
-- 2. Sous-types
-- -----------------------------------------------------------------------------

INSERT INTO public.legal_modification_subtypes (modification_code, subtype_code, label) VALUES
  -- transfert_siege
  ('transfert_siege', 'same_city',          'Même ville'),
  ('transfert_siege', 'same_tribunal',      'Même ressort du tribunal'),
  ('transfert_siege', 'different_tribunal', 'Autre tribunal (immatriculation nouvelle)'),

  -- changement_gerant
  ('changement_gerant', 'nomination_gerant',        'Nomination de gérant'),
  ('changement_gerant', 'demission_gerant',         'Démission du gérant'),
  ('changement_gerant', 'revocation_gerant',        'Révocation du gérant'),
  ('changement_gerant', 'changement_gerant_unique', 'Changement du gérant unique'),
  ('changement_gerant', 'nomination_cogerant',      'Nomination d''un co-gérant'),
  ('changement_gerant', 'suppression_cogerant',     'Suppression d''un co-gérant'),

  -- changement_denomination
  ('changement_denomination', 'changement_denomination', 'Changement de dénomination principale'),
  ('changement_denomination', 'ajout_sigle',             'Ajout d''un sigle'),
  ('changement_denomination', 'changement_enseigne',     'Changement d''enseigne commerciale'),
  ('changement_denomination', 'changement_nom_commercial','Changement du nom commercial'),

  -- extension_objet_social
  ('extension_objet_social', 'extension_objet_social',          'Extension de l''objet social'),
  ('extension_objet_social', 'suppression_activite',            'Suppression d''une activité'),
  ('extension_objet_social', 'changement_activite_principale',  'Changement d''activité principale'),
  ('extension_objet_social', 'mise_a_jour_objet_social',        'Mise à jour complète de l''objet social'),

  -- cession_parts
  ('cession_parts', 'cession_simple',           'Cession simple entre associés'),
  ('cession_parts', 'cession_entre_associes',   'Cession entre associés existants'),
  ('cession_parts', 'cession_a_tiers',          'Cession à un tiers (avec procédure d''agrément)'),
  ('cession_parts', 'cession_avec_agrement',    'Cession avec agrément des associés'),
  ('cession_parts', 'donation_parts',           'Donation de parts sociales'),
  ('cession_parts', 'transmission_parts_heritage','Transmission par succession'),

  -- augmentation_capital
  ('augmentation_capital', 'numeraire',                 'Apport en numéraire'),
  ('augmentation_capital', 'apport_nature',             'Apport en nature'),
  ('augmentation_capital', 'incorporation_reserves',    'Incorporation de réserves'),
  ('augmentation_capital', 'compensation_creances',     'Compensation de créances certaines liquidées'),
  ('augmentation_capital', 'compte_courant_associe',    'Conversion de compte courant associé'),

  -- reduction_capital
  ('reduction_capital', 'reduction_motivee_pertes',   'Réduction motivée par les pertes'),
  ('reduction_capital', 'reduction_non_motivee_pertes','Réduction non motivée par les pertes'),
  ('reduction_capital', 'changement_valeur_nominale',  'Changement de la valeur nominale des parts'),
  ('reduction_capital', 'division_parts',              'Division des parts sociales'),
  ('reduction_capital', 'regroupement_parts',          'Regroupement des parts sociales'),

  -- mise_a_jour_statuts
  ('mise_a_jour_statuts', 'correction_statuts',         'Correction d''erreurs matérielles'),
  ('mise_a_jour_statuts', 'refonte_statuts',            'Refonte complète des statuts'),
  ('mise_a_jour_statuts', 'modification_clause_agrement','Modification de la clause d''agrément'),
  ('mise_a_jour_statuts', 'modification_regles_majorite','Modification des règles de majorité'),
  ('mise_a_jour_statuts', 'modification_date_cloture',  'Modification de la date de clôture'),

  -- pouvoirs_signature
  ('pouvoirs_signature', 'designation_signataire_autorise','Désignation d''un signataire autorisé'),
  ('pouvoirs_signature', 'revocation_signataire_autorise', 'Révocation d''un signataire autorisé'),
  ('pouvoirs_signature', 'limitation_pouvoirs_gerant',     'Limitation des pouvoirs du gérant'),
  ('pouvoirs_signature', 'extension_pouvoirs_gerant',      'Extension des pouvoirs du gérant'),

  -- dissolution
  ('dissolution', 'dissolution_anticipee',        'Dissolution anticipée'),
  ('dissolution', 'dissolution_arrivee_terme',    'Dissolution par arrivée du terme'),
  ('dissolution', 'dissolution_pour_pertes',      'Dissolution pour pertes importantes'),
  ('dissolution', 'dissolution_liquidation_unique','Dissolution et liquidation en un seul acte'),

  -- liquidation
  ('liquidation', 'nomination_liquidateur',  'Nomination du liquidateur'),
  ('liquidation', 'changement_liquidateur',  'Changement de liquidateur'),
  ('liquidation', 'cloture_liquidation',     'Clôture de liquidation'),
  ('liquidation', 'radiation_rc',            'Radiation du registre de commerce'),

  -- transformation
  ('transformation_forme_juridique', 'sarl_to_sa',       'SARL → SA'),
  ('transformation_forme_juridique', 'sarl_au_to_sarl',  'SARL AU → SARL'),
  ('transformation_forme_juridique', 'sarl_to_sarl_au',  'SARL → SARL AU'),
  ('transformation_forme_juridique', 'sarl_to_snc',      'SARL → SNC'),
  ('transformation_forme_juridique', 'autre_transformation','Autre transformation')
ON CONFLICT (modification_code, subtype_code) DO UPDATE SET label = EXCLUDED.label, is_active = true;

-- -----------------------------------------------------------------------------
-- 3. Checklists de documents par modification
--    Format : (modification_code, modification_subtype_code?, legal_form_code?,
--              document_type, document_label, is_required, can_be_unchecked,
--              generation_order, merge_key)
--
--    merge_key = document_type quand non précisé (déduplication lors du mélange).
-- -----------------------------------------------------------------------------

-- Macro pour insertion idempotente
-- ON CONFLICT sur (modification_code, COALESCE(subtype,''), COALESCE(form,''), document_type)

-- ── transfert_siege (générique, tous sous-types) ──────────────────────────
INSERT INTO public.formality_document_requirements
  (modification_code, modification_subtype_code, legal_form_code,
   document_type, document_label, is_required, can_be_unchecked, generation_order, merge_key)
VALUES
  ('transfert_siege', NULL, NULL, 'pv_age',               'PV d''AGE portant transfert de siège',    true,  false, 10,  'pv_age'),
  ('transfert_siege', NULL, NULL, 'statuts_mis_a_jour',    'Statuts mis à jour',                       true,  false, 20,  'statuts_mis_a_jour'),
  ('transfert_siege', NULL, NULL, 'bail_or_domiciliation', 'Bail / contrat de domiciliation nouveau',  true,  false, 30,  'bail_or_domiciliation'),
  ('transfert_siege', NULL, NULL, 'declaration_fiscale',   'Déclaration fiscale de changement',        true,  true,  40,  'declaration_fiscale'),
  ('transfert_siege', NULL, NULL, 'rc_modificatif',        'Demande modificative RC (OMPIC)',          true,  false, 50,  'rc_modificatif')
ON CONFLICT (modification_code, COALESCE(modification_subtype_code,''), COALESCE(legal_form_code,''), document_type)
DO UPDATE SET document_label = EXCLUDED.document_label, is_required = EXCLUDED.is_required,
              generation_order = EXCLUDED.generation_order, merge_key = EXCLUDED.merge_key, is_active = true;

-- Sous-type : different_tribunal (docs supplémentaires)
INSERT INTO public.formality_document_requirements
  (modification_code, modification_subtype_code, legal_form_code,
   document_type, document_label, is_required, can_be_unchecked, generation_order, merge_key)
VALUES
  ('transfert_siege','different_tribunal',NULL,'rc_radiation',              'Radiation RC (tribunal actuel)',                   true,  false, 60, 'rc_radiation'),
  ('transfert_siege','different_tribunal',NULL,'rc_nouvelle_immatriculation','Nouvelle immatriculation (nouveau tribunal)',       true,  false, 70, 'rc_nouvelle_immatriculation'),
  ('transfert_siege','different_tribunal',NULL,'annonce_legale',            'Annonce légale (journal d''annonces légales)',      true,  true,  80, 'annonce_legale')
ON CONFLICT (modification_code, COALESCE(modification_subtype_code,''), COALESCE(legal_form_code,''), document_type)
DO UPDATE SET document_label = EXCLUDED.document_label, is_required = EXCLUDED.is_required, is_active = true;

-- ── changement_gerant ─────────────────────────────────────────────────────
INSERT INTO public.formality_document_requirements
  (modification_code, modification_subtype_code, legal_form_code,
   document_type, document_label, is_required, can_be_unchecked, generation_order, merge_key)
VALUES
  ('changement_gerant',NULL,NULL,'pv_nomination_gerant',  'PV de décision (nomination/révocation gérant)',  true,  false, 10, 'pv_nomination_gerant'),
  ('changement_gerant',NULL,NULL,'declaration_modificative','Déclaration modificative (patente/DGI)',        true,  true,  20, 'declaration_modificative'),
  ('changement_gerant',NULL,NULL,'rc_modificatif',         'Demande modificative RC (OMPIC)',               true,  false, 30, 'rc_modificatif'),
  ('changement_gerant',NULL,NULL,'procuration',            'Procuration pour les formalités',               true,  true,  40, 'procuration'),
  ('changement_gerant',NULL,NULL,'cin_nouveau_gerant',     'CIN du nouveau gérant',                        true,  false, 50, 'cin_nouveau_gerant')
ON CONFLICT (modification_code, COALESCE(modification_subtype_code,''), COALESCE(legal_form_code,''), document_type)
DO UPDATE SET document_label = EXCLUDED.document_label, is_required = EXCLUDED.is_required, is_active = true;

-- ── changement_denomination ───────────────────────────────────────────────
INSERT INTO public.formality_document_requirements
  (modification_code, modification_subtype_code, legal_form_code,
   document_type, document_label, is_required, can_be_unchecked, generation_order, merge_key)
VALUES
  ('changement_denomination',NULL,NULL,'pv_age',                'PV d''AGE portant changement de dénomination', true,  false, 10, 'pv_age'),
  ('changement_denomination',NULL,NULL,'certificat_negatif',    'Certificat négatif OMPIC (nouvelle dénomination)',true, false, 15, 'certificat_negatif'),
  ('changement_denomination',NULL,NULL,'statuts_mis_a_jour',    'Statuts mis à jour',                            true,  false, 20, 'statuts_mis_a_jour'),
  ('changement_denomination',NULL,NULL,'declaration_modificative','Déclaration modificative (patente/DGI)',       true,  true,  30, 'declaration_modificative'),
  ('changement_denomination',NULL,NULL,'rc_modificatif',        'Demande modificative RC (OMPIC)',               true,  false, 40, 'rc_modificatif'),
  ('changement_denomination',NULL,NULL,'annonce_legale',        'Annonce légale',                                true,  true,  50, 'annonce_legale')
ON CONFLICT (modification_code, COALESCE(modification_subtype_code,''), COALESCE(legal_form_code,''), document_type)
DO UPDATE SET document_label = EXCLUDED.document_label, is_required = EXCLUDED.is_required, is_active = true;

-- ── extension_objet_social ────────────────────────────────────────────────
INSERT INTO public.formality_document_requirements
  (modification_code, modification_subtype_code, legal_form_code,
   document_type, document_label, is_required, can_be_unchecked, generation_order, merge_key)
VALUES
  ('extension_objet_social',NULL,NULL,'pv_age',              'PV d''AGE portant modification de l''objet social', true,  false, 10, 'pv_age'),
  ('extension_objet_social',NULL,NULL,'statuts_mis_a_jour',  'Statuts mis à jour',                               true,  false, 20, 'statuts_mis_a_jour'),
  ('extension_objet_social',NULL,NULL,'declaration_fiscale', 'Déclaration fiscale de changement d''activité',    true,  true,  30, 'declaration_fiscale'),
  ('extension_objet_social',NULL,NULL,'rc_modificatif',      'Demande modificative RC (OMPIC)',                  true,  false, 40, 'rc_modificatif')
ON CONFLICT (modification_code, COALESCE(modification_subtype_code,''), COALESCE(legal_form_code,''), document_type)
DO UPDATE SET document_label = EXCLUDED.document_label, is_required = EXCLUDED.is_required, is_active = true;

-- ── cession_parts (générique) ──────────────────────────────────────────────
INSERT INTO public.formality_document_requirements
  (modification_code, modification_subtype_code, legal_form_code,
   document_type, document_label, is_required, can_be_unchecked, generation_order, merge_key)
VALUES
  ('cession_parts',NULL,NULL,'acte_cession',           'Acte de cession de parts',                  true,  false, 10, 'acte_cession'),
  ('cession_parts',NULL,NULL,'statuts_mis_a_jour',     'Statuts mis à jour',                        true,  false, 20, 'statuts_mis_a_jour'),
  ('cession_parts',NULL,NULL,'declaration_modificative','Déclaration modificative (patente/DGI)',    true,  true,  30, 'declaration_modificative'),
  ('cession_parts',NULL,NULL,'rc_modificatif',         'Demande modificative RC (OMPIC)',            true,  false, 40, 'rc_modificatif'),
  ('cession_parts',NULL,NULL,'cin_cedant_cessionnaire','CIN cédant et cessionnaire',                 true,  false, 50, 'cin_cedant_cessionnaire')
ON CONFLICT (modification_code, COALESCE(modification_subtype_code,''), COALESCE(legal_form_code,''), document_type)
DO UPDATE SET document_label = EXCLUDED.document_label, is_required = EXCLUDED.is_required, is_active = true;

-- Sous-type : cession_a_tiers et cession_avec_agrement → PV agrément obligatoire
INSERT INTO public.formality_document_requirements
  (modification_code, modification_subtype_code, legal_form_code,
   document_type, document_label, is_required, can_be_unchecked, generation_order, merge_key)
VALUES
  ('cession_parts','cession_a_tiers',     NULL,'pv_agrement','PV d''agrément des associés',             true,  false, 15, 'pv_agrement'),
  ('cession_parts','cession_avec_agrement',NULL,'pv_agrement','PV d''agrément des associés',            true,  false, 15, 'pv_agrement')
ON CONFLICT (modification_code, COALESCE(modification_subtype_code,''), COALESCE(legal_form_code,''), document_type)
DO UPDATE SET document_label = EXCLUDED.document_label, is_required = EXCLUDED.is_required, is_active = true;

-- ── augmentation_capital (générique) ─────────────────────────────────────
INSERT INTO public.formality_document_requirements
  (modification_code, modification_subtype_code, legal_form_code,
   document_type, document_label, is_required, can_be_unchecked, generation_order, merge_key)
VALUES
  ('augmentation_capital',NULL,NULL,'pv_age',               'PV d''AGE portant augmentation de capital', true,  false, 10, 'pv_age'),
  ('augmentation_capital',NULL,NULL,'statuts_mis_a_jour',   'Statuts mis à jour',                        true,  false, 20, 'statuts_mis_a_jour'),
  ('augmentation_capital',NULL,NULL,'rapport_gerance',      'Rapport de gérance',                        true,  true,  30, 'rapport_gerance'),
  ('augmentation_capital',NULL,NULL,'declaration_modificative','Déclaration modificative (DGI)',         true,  true,  40, 'declaration_modificative'),
  ('augmentation_capital',NULL,NULL,'rc_modificatif',       'Demande modificative RC (OMPIC)',           true,  false, 50, 'rc_modificatif')
ON CONFLICT (modification_code, COALESCE(modification_subtype_code,''), COALESCE(legal_form_code,''), document_type)
DO UPDATE SET document_label = EXCLUDED.document_label, is_required = EXCLUDED.is_required, is_active = true;

-- Sous-type compensation_creances
INSERT INTO public.formality_document_requirements
  (modification_code, modification_subtype_code, legal_form_code,
   document_type, document_label, is_required, can_be_unchecked, generation_order, merge_key)
VALUES
  ('augmentation_capital','compensation_creances',NULL,'etat_creances',      'État des créances certaines et exigibles', true, false, 25, 'etat_creances'),
  ('augmentation_capital','apport_nature',        NULL,'rapport_commissaire','Rapport du commissaire aux apports',        true, true,  26, 'rapport_commissaire')
ON CONFLICT (modification_code, COALESCE(modification_subtype_code,''), COALESCE(legal_form_code,''), document_type)
DO UPDATE SET document_label = EXCLUDED.document_label, is_required = EXCLUDED.is_required, is_active = true;

-- ── reduction_capital ─────────────────────────────────────────────────────
INSERT INTO public.formality_document_requirements
  (modification_code, modification_subtype_code, legal_form_code,
   document_type, document_label, is_required, can_be_unchecked, generation_order, merge_key)
VALUES
  ('reduction_capital',NULL,NULL,'pv_age',              'PV d''AGE portant réduction de capital',  true, false, 10, 'pv_age'),
  ('reduction_capital',NULL,NULL,'rapport_commissaire', 'Rapport du commissaire aux comptes',      true, true,  20, 'rapport_commissaire'),
  ('reduction_capital',NULL,NULL,'statuts_mis_a_jour',  'Statuts mis à jour',                      true, false, 30, 'statuts_mis_a_jour'),
  ('reduction_capital',NULL,NULL,'declaration_modificative','Déclaration modificative (DGI)',       true, true,  40, 'declaration_modificative'),
  ('reduction_capital',NULL,NULL,'rc_modificatif',      'Demande modificative RC (OMPIC)',          true, false, 50, 'rc_modificatif')
ON CONFLICT (modification_code, COALESCE(modification_subtype_code,''), COALESCE(legal_form_code,''), document_type)
DO UPDATE SET document_label = EXCLUDED.document_label, is_required = EXCLUDED.is_required, is_active = true;

-- ── mise_a_jour_statuts ───────────────────────────────────────────────────
INSERT INTO public.formality_document_requirements
  (modification_code, modification_subtype_code, legal_form_code,
   document_type, document_label, is_required, can_be_unchecked, generation_order, merge_key)
VALUES
  ('mise_a_jour_statuts',NULL,NULL,'pv_age',             'PV d''AGE approuvant les nouveaux statuts', true, false, 10, 'pv_age'),
  ('mise_a_jour_statuts',NULL,NULL,'statuts_consolides', 'Statuts consolidés (version complète)',      true, false, 20, 'statuts_consolides'),
  ('mise_a_jour_statuts',NULL,NULL,'rc_modificatif',     'Demande modificative RC (OMPIC)',            true, false, 30, 'rc_modificatif')
ON CONFLICT (modification_code, COALESCE(modification_subtype_code,''), COALESCE(legal_form_code,''), document_type)
DO UPDATE SET document_label = EXCLUDED.document_label, is_required = EXCLUDED.is_required, is_active = true;

-- ── pouvoirs_signature ────────────────────────────────────────────────────
INSERT INTO public.formality_document_requirements
  (modification_code, modification_subtype_code, legal_form_code,
   document_type, document_label, is_required, can_be_unchecked, generation_order, merge_key)
VALUES
  ('pouvoirs_signature',NULL,NULL,'pv_designation',   'PV de désignation du signataire autorisé',   true, false, 10, 'pv_designation'),
  ('pouvoirs_signature',NULL,NULL,'procuration_spec',  'Procuration spéciale',                        true, false, 20, 'procuration'),
  ('pouvoirs_signature',NULL,NULL,'specimen_signature','Spécimen de signature',                       false, true, 30, 'specimen_signature')
ON CONFLICT (modification_code, COALESCE(modification_subtype_code,''), COALESCE(legal_form_code,''), document_type)
DO UPDATE SET document_label = EXCLUDED.document_label, is_required = EXCLUDED.is_required, is_active = true;

-- ── dissolution ───────────────────────────────────────────────────────────
INSERT INTO public.formality_document_requirements
  (modification_code, modification_subtype_code, legal_form_code,
   document_type, document_label, is_required, can_be_unchecked, generation_order, merge_key)
VALUES
  ('dissolution',NULL,NULL,'pv_dissolution',   'PV de dissolution',                          true, false, 10, 'pv_dissolution'),
  ('dissolution',NULL,NULL,'bilan_dissolution', 'Bilan de liquidation',                      true, true,  20, 'bilan_dissolution'),
  ('dissolution',NULL,NULL,'annonce_legale',    'Annonce légale (journal)',                   true, true,  30, 'annonce_legale'),
  ('dissolution',NULL,NULL,'rc_modificatif',    'Déclaration de dissolution (OMPIC/RC)',      true, false, 40, 'rc_modificatif')
ON CONFLICT (modification_code, COALESCE(modification_subtype_code,''), COALESCE(legal_form_code,''), document_type)
DO UPDATE SET document_label = EXCLUDED.document_label, is_required = EXCLUDED.is_required, is_active = true;

-- Sous-type dissolution_liquidation_unique
INSERT INTO public.formality_document_requirements
  (modification_code, modification_subtype_code, legal_form_code,
   document_type, document_label, is_required, can_be_unchecked, generation_order, merge_key)
VALUES
  ('dissolution','dissolution_liquidation_unique',NULL,'rapport_liquidateur',
   'Rapport final du liquidateur', true, false, 25, 'rapport_liquidateur'),
  ('dissolution','dissolution_liquidation_unique',NULL,'comptes_liquidation',
   'Comptes de clôture de liquidation', true, true, 26, 'comptes_liquidation')
ON CONFLICT (modification_code, COALESCE(modification_subtype_code,''), COALESCE(legal_form_code,''), document_type)
DO UPDATE SET document_label = EXCLUDED.document_label, is_required = EXCLUDED.is_required, is_active = true;

-- ── liquidation ───────────────────────────────────────────────────────────
INSERT INTO public.formality_document_requirements
  (modification_code, modification_subtype_code, legal_form_code,
   document_type, document_label, is_required, can_be_unchecked, generation_order, merge_key)
VALUES
  ('liquidation',NULL,NULL,'acte_nomination_liquidateur','Acte de nomination du liquidateur',     true, false, 10, 'acte_nomination_liquidateur'),
  ('liquidation',NULL,NULL,'inventaire_actifs',          'Inventaire des actifs',                  true, true,  20, 'inventaire_actifs'),
  ('liquidation',NULL,NULL,'comptes_liquidation',        'Comptes de clôture de liquidation',      true, true,  30, 'comptes_liquidation'),
  ('liquidation',NULL,NULL,'annonce_legale',             'Annonce légale de clôture',              true, true,  40, 'annonce_legale')
ON CONFLICT (modification_code, COALESCE(modification_subtype_code,''), COALESCE(legal_form_code,''), document_type)
DO UPDATE SET document_label = EXCLUDED.document_label, is_required = EXCLUDED.is_required, is_active = true;

-- Radiation RC (clôture)
INSERT INTO public.formality_document_requirements
  (modification_code, modification_subtype_code, legal_form_code,
   document_type, document_label, is_required, can_be_unchecked, generation_order, merge_key)
VALUES
  ('liquidation','cloture_liquidation',NULL,'radiation_rc','Radiation du registre de commerce', true, false, 50, 'radiation_rc'),
  ('liquidation','radiation_rc',       NULL,'radiation_rc','Radiation du registre de commerce', true, false, 50, 'radiation_rc')
ON CONFLICT (modification_code, COALESCE(modification_subtype_code,''), COALESCE(legal_form_code,''), document_type)
DO UPDATE SET document_label = EXCLUDED.document_label, is_required = EXCLUDED.is_required, is_active = true;

-- ── transformation_forme_juridique ────────────────────────────────────────
INSERT INTO public.formality_document_requirements
  (modification_code, modification_subtype_code, legal_form_code,
   document_type, document_label, is_required, can_be_unchecked, generation_order, merge_key)
VALUES
  ('transformation_forme_juridique',NULL,NULL,'rapport_transformation','Rapport sur la transformation', true, false, 10, 'rapport_transformation'),
  ('transformation_forme_juridique',NULL,NULL,'pv_age',               'PV d''AGE approuvant la transformation', true, false, 20, 'pv_age'),
  ('transformation_forme_juridique',NULL,NULL,'nouveaux_statuts',     'Nouveaux statuts (nouvelle forme)', true, false, 30, 'nouveaux_statuts'),
  ('transformation_forme_juridique',NULL,NULL,'annonce_legale',       'Annonce légale',                    true, true,  40, 'annonce_legale'),
  ('transformation_forme_juridique',NULL,NULL,'rc_modificatif',       'Modification RC (OMPIC)',            true, false, 50, 'rc_modificatif')
ON CONFLICT (modification_code, COALESCE(modification_subtype_code,''), COALESCE(legal_form_code,''), document_type)
DO UPDATE SET document_label = EXCLUDED.document_label, is_required = EXCLUDED.is_required, is_active = true;

-- -----------------------------------------------------------------------------
-- 4. Clauses dynamiques pour les modifications
-- -----------------------------------------------------------------------------

INSERT INTO public.dynamic_clause_catalog
  (clause_code, clause_label, modification_code, modification_subtype_code,
   legal_form_code, document_type, clause_text, variables, conditions)
VALUES
  ('clause_transfert_siege',
   'Clause transfert de siège',
   'transfert_siege', NULL, NULL, 'statuts_mis_a_jour',
   'Le siège social est transféré à l''adresse suivante : {{nouveau_siege}}.',
   '["nouveau_siege"]'::jsonb, '{}'::jsonb),

  ('clause_transfert_different_tribunal',
   'Radiation et immatriculation (autre tribunal)',
   'transfert_siege', 'different_tribunal', NULL, 'rc_radiation',
   'La société est radiée du tribunal de {{tribunal_actuel}} et s''immatricule auprès du tribunal de {{nouveau_tribunal}}.',
   '["tribunal_actuel","nouveau_tribunal"]'::jsonb, '{}'::jsonb),

  ('clause_changement_gerant',
   'Clause de changement de gérant',
   'changement_gerant', NULL, NULL, 'pv_nomination_gerant',
   'Monsieur/Madame {{ancien_gerant}} cesse ses fonctions de gérant. Monsieur/Madame {{nouveau_gerant}} est nommé(e) gérant pour une durée {{duree_mandat}}.',
   '["ancien_gerant","nouveau_gerant","duree_mandat"]'::jsonb, '{}'::jsonb),

  ('clause_limitation_pouvoirs_gerant',
   'Limitation des pouvoirs du gérant',
   'changement_gerant', NULL, NULL, 'pv_nomination_gerant',
   'Les pouvoirs du gérant sont limités aux opérations dont la valeur ne dépasse pas {{plafond_pouvoirs}} MAD.',
   '["plafond_pouvoirs"]'::jsonb, '{}'::jsonb),

  ('clause_changement_denomination',
   'Clause de changement de dénomination',
   'changement_denomination', NULL, NULL, 'statuts_mis_a_jour',
   'La dénomination sociale est changée de {{ancienne_denomination}} en {{nouvelle_denomination}}.',
   '["ancienne_denomination","nouvelle_denomination"]'::jsonb, '{}'::jsonb),

  ('clause_agrement_cession',
   'Clause d''agrément à la cession',
   'cession_parts', 'cession_avec_agrement', NULL, 'acte_cession',
   'La cession est subordonnée à l''agrément des associés représentant au moins {{seuil_agrement}} % du capital.',
   '["seuil_agrement"]'::jsonb, '{}'::jsonb),

  ('clause_cession_a_tiers',
   'Droit de préemption sur cession à tiers',
   'cession_parts', 'cession_a_tiers', NULL, 'acte_cession',
   'En cas de cession à un tiers, les associés disposent d''un droit de préemption pendant un délai de {{delai_preemption}} jours.',
   '["delai_preemption"]'::jsonb, '{}'::jsonb),

  ('clause_augmentation_capital',
   'Clause d''augmentation de capital',
   'augmentation_capital', NULL, NULL, 'statuts_mis_a_jour',
   'Le capital social est porté de {{capital_ancien}} MAD à {{capital_nouveau}} MAD, soit une augmentation de {{capital_augmentation}} MAD.',
   '["capital_ancien","capital_nouveau","capital_augmentation"]'::jsonb, '{}'::jsonb),

  ('clause_compensation_creances',
   'Libération par compensation de créances',
   'augmentation_capital', 'compensation_creances', NULL, 'statuts_mis_a_jour',
   'L''augmentation de capital est libérée par compensation avec des créances certaines, liquides et exigibles de {{montant_creances}} MAD.',
   '["montant_creances"]'::jsonb, '{}'::jsonb),

  ('clause_pouvoirs_signataire',
   'Pouvoirs spéciaux du signataire autorisé',
   'pouvoirs_signature', NULL, NULL, 'procuration',
   'Monsieur/Madame {{signataire}} est habilité(e) à représenter la société pour {{portee_pouvoirs}}, pour une durée de {{duree_pouvoirs}}.',
   '["signataire","portee_pouvoirs","duree_pouvoirs"]'::jsonb, '{}'::jsonb),

  ('clause_dissolution',
   'Décision de dissolution anticipée',
   'dissolution', NULL, NULL, 'pv_dissolution',
   'Les associés décident la dissolution anticipée de la société à compter du {{date_dissolution}}.',
   '["date_dissolution"]'::jsonb, '{}'::jsonb),

  ('clause_liquidation',
   'Nomination du liquidateur',
   'liquidation', NULL, NULL, 'acte_nomination_liquidateur',
   'Monsieur/Madame {{liquidateur}} est désigné(e) liquidateur avec les pouvoirs les plus étendus pour réaliser les opérations de liquidation.',
   '["liquidateur"]'::jsonb, '{}'::jsonb),

  ('clause_extension_objet',
   'Extension de l''objet social',
   'extension_objet_social', NULL, NULL, 'statuts_mis_a_jour',
   'L''objet social est modifié comme suit : {{nouvel_objet_social}}.',
   '["nouvel_objet_social"]'::jsonb, '{}'::jsonb)
ON CONFLICT (clause_code) DO UPDATE SET
  clause_label = EXCLUDED.clause_label,
  modification_code = EXCLUDED.modification_code,
  modification_subtype_code = EXCLUDED.modification_subtype_code,
  document_type = EXCLUDED.document_type,
  clause_text = EXCLUDED.clause_text,
  variables = EXCLUDED.variables,
  is_active = true;

-- -----------------------------------------------------------------------------
-- 5. Notification PostgREST
-- -----------------------------------------------------------------------------
NOTIFY pgrst, 'reload schema';
