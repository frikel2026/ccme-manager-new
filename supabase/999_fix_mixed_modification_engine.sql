-- =============================================================================
-- CCME Manager — Moteur de modification légale (simple + mixte)
-- Migration idempotente. Pré-requis : 999_activate_all_ccme_services.sql
--
-- Ce fichier :
--   1. Supprime les vues créées par 999_activate_modification_services.sql
--      (legal_modification_types, legal_modification_subtypes, legal_dossiers)
--      et crée de vraies tables à la place.
--   2. Crée legal_dossier_modifications, formality_document_requirements,
--      dossier_selected_documents.
--   3. Étend document_template_mappings et dynamic_clause_catalog avec
--      les colonnes modification_code et modification_subtype_code.
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- -----------------------------------------------------------------------------
-- Supprimer les vues précédentes (elles seront remplacées par des vraies tables)
-- -----------------------------------------------------------------------------
DROP VIEW IF EXISTS public.legal_modification_types CASCADE;
DROP VIEW IF EXISTS public.legal_modification_subtypes CASCADE;
DROP VIEW IF EXISTS public.legal_dossiers CASCADE;

-- -----------------------------------------------------------------------------
-- 1. legal_modification_types
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.legal_modification_types (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text UNIQUE NOT NULL,
  label text NOT NULL,
  description text,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS trg_legal_mod_types_updated_at ON public.legal_modification_types;
CREATE TRIGGER trg_legal_mod_types_updated_at BEFORE UPDATE ON public.legal_modification_types
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

CREATE INDEX IF NOT EXISTS idx_legal_mod_types_active ON public.legal_modification_types (is_active);

ALTER TABLE public.legal_modification_types ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS legal_mod_types_read_all ON public.legal_modification_types;
CREATE POLICY legal_mod_types_read_all ON public.legal_modification_types
  FOR SELECT TO authenticated, anon USING (is_active = true);
DROP POLICY IF EXISTS legal_mod_types_write_staff ON public.legal_modification_types;
CREATE POLICY legal_mod_types_write_staff ON public.legal_modification_types
  FOR ALL TO authenticated
  USING (public.is_back_office_user())
  WITH CHECK (public.is_back_office_user());
GRANT SELECT ON public.legal_modification_types TO anon, authenticated;
GRANT ALL ON public.legal_modification_types TO service_role;

-- -----------------------------------------------------------------------------
-- 2. legal_modification_subtypes
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.legal_modification_subtypes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  modification_code text NOT NULL,
  subtype_code text NOT NULL,
  label text NOT NULL,
  description text,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (modification_code, subtype_code)
);

CREATE INDEX IF NOT EXISTS idx_legal_mod_subtypes_code
  ON public.legal_modification_subtypes (modification_code);

ALTER TABLE public.legal_modification_subtypes ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS legal_mod_subtypes_read_all ON public.legal_modification_subtypes;
CREATE POLICY legal_mod_subtypes_read_all ON public.legal_modification_subtypes
  FOR SELECT TO authenticated, anon USING (is_active = true);
GRANT SELECT ON public.legal_modification_subtypes TO anon, authenticated;
GRANT ALL ON public.legal_modification_subtypes TO service_role;

-- -----------------------------------------------------------------------------
-- 3. legal_dossiers (vraie table dédiée aux dossiers de modification)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.legal_dossiers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL DEFAULT '00000000-0000-4000-8000-000000000001'::uuid,
  client_id uuid REFERENCES public.clients (id) ON DELETE SET NULL,
  dossier_ref text,
  dossier_type text NOT NULL DEFAULT 'modification',
  legal_form_code text,
  company_name text,
  status text NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft','demande','documents','redaction','validation','depot','cloture')),
  is_mixed_modification boolean NOT NULL DEFAULT false,
  created_by uuid REFERENCES public.staff_profiles (id) ON DELETE SET NULL,
  assigned_to uuid REFERENCES public.staff_profiles (id) ON DELETE SET NULL,
  metadata jsonb NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS trg_legal_dossiers_updated_at ON public.legal_dossiers;
CREATE TRIGGER trg_legal_dossiers_updated_at BEFORE UPDATE ON public.legal_dossiers
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

CREATE INDEX IF NOT EXISTS idx_legal_dossiers_org ON public.legal_dossiers (organization_id);
CREATE INDEX IF NOT EXISTS idx_legal_dossiers_client ON public.legal_dossiers (client_id);
CREATE INDEX IF NOT EXISTS idx_legal_dossiers_status ON public.legal_dossiers (status);
CREATE INDEX IF NOT EXISTS idx_legal_dossiers_ref ON public.legal_dossiers (dossier_ref);

ALTER TABLE public.legal_dossiers ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS legal_dossiers_read_staff ON public.legal_dossiers;
CREATE POLICY legal_dossiers_read_staff ON public.legal_dossiers
  FOR SELECT TO authenticated USING (public.is_back_office_user());
DROP POLICY IF EXISTS legal_dossiers_write_staff ON public.legal_dossiers;
CREATE POLICY legal_dossiers_write_staff ON public.legal_dossiers
  FOR ALL TO authenticated
  USING (public.is_back_office_user())
  WITH CHECK (public.is_back_office_user());
GRANT SELECT ON public.legal_dossiers TO authenticated;
GRANT ALL ON public.legal_dossiers TO service_role;

-- -----------------------------------------------------------------------------
-- 4. legal_dossier_modifications : une ligne par modification dans le dossier
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.legal_dossier_modifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  dossier_id uuid NOT NULL REFERENCES public.legal_dossiers (id) ON DELETE CASCADE,
  modification_code text NOT NULL,
  modification_subtype_code text,
  label text,
  is_primary boolean NOT NULL DEFAULT false,
  generation_order integer NOT NULL DEFAULT 100,
  variables jsonb NOT NULL DEFAULT '{}',
  selected_clauses jsonb NOT NULL DEFAULT '[]',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS trg_legal_dossier_mods_updated_at ON public.legal_dossier_modifications;
CREATE TRIGGER trg_legal_dossier_mods_updated_at BEFORE UPDATE ON public.legal_dossier_modifications
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

CREATE INDEX IF NOT EXISTS idx_legal_dossier_mods_dossier
  ON public.legal_dossier_modifications (dossier_id);
CREATE INDEX IF NOT EXISTS idx_legal_dossier_mods_code
  ON public.legal_dossier_modifications (modification_code);

ALTER TABLE public.legal_dossier_modifications ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS legal_dossier_mods_read_staff ON public.legal_dossier_modifications;
CREATE POLICY legal_dossier_mods_read_staff ON public.legal_dossier_modifications
  FOR SELECT TO authenticated USING (public.is_back_office_user());
DROP POLICY IF EXISTS legal_dossier_mods_write_staff ON public.legal_dossier_modifications;
CREATE POLICY legal_dossier_mods_write_staff ON public.legal_dossier_modifications
  FOR ALL TO authenticated
  USING (public.is_back_office_user())
  WITH CHECK (public.is_back_office_user());
GRANT SELECT ON public.legal_dossier_modifications TO authenticated;
GRANT ALL ON public.legal_dossier_modifications TO service_role;

-- -----------------------------------------------------------------------------
-- 5. formality_document_requirements : liste de documents par modification
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.formality_document_requirements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  modification_code text NOT NULL,
  modification_subtype_code text,
  legal_form_code text,
  document_type text NOT NULL,
  document_label text NOT NULL,
  is_required boolean NOT NULL DEFAULT true,
  is_default_checked boolean NOT NULL DEFAULT true,
  can_be_unchecked boolean NOT NULL DEFAULT true,
  generation_order integer NOT NULL DEFAULT 100,
  requires_template boolean NOT NULL DEFAULT true,
  merge_key text,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_formality_doc_req_unique
  ON public.formality_document_requirements (
    modification_code,
    COALESCE(modification_subtype_code, ''),
    COALESCE(legal_form_code, ''),
    document_type
  );

CREATE INDEX IF NOT EXISTS idx_formality_doc_req_lookup
  ON public.formality_document_requirements (modification_code, modification_subtype_code, legal_form_code);

ALTER TABLE public.formality_document_requirements ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS formality_doc_req_read ON public.formality_document_requirements;
CREATE POLICY formality_doc_req_read ON public.formality_document_requirements
  FOR SELECT TO authenticated, anon USING (is_active = true);
DROP POLICY IF EXISTS formality_doc_req_write ON public.formality_document_requirements;
CREATE POLICY formality_doc_req_write ON public.formality_document_requirements
  FOR ALL TO authenticated
  USING (public.is_back_office_user())
  WITH CHECK (public.is_back_office_user());
GRANT SELECT ON public.formality_document_requirements TO anon, authenticated;
GRANT ALL ON public.formality_document_requirements TO service_role;

-- -----------------------------------------------------------------------------
-- 6. dossier_selected_documents : checklist fusionnée par dossier
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.dossier_selected_documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  dossier_id uuid NOT NULL REFERENCES public.legal_dossiers (id) ON DELETE CASCADE,
  document_type text NOT NULL,
  document_label text NOT NULL,
  template_id uuid REFERENCES public.document_templates (id) ON DELETE SET NULL,
  source_modifications jsonb NOT NULL DEFAULT '[]',
  is_required boolean NOT NULL DEFAULT true,
  is_selected boolean NOT NULL DEFAULT true,
  can_be_unchecked boolean NOT NULL DEFAULT true,
  generation_order integer NOT NULL DEFAULT 100,
  generation_status text NOT NULL DEFAULT 'pending'
    CHECK (generation_status IN ('pending','generating','generated','failed','skipped')),
  generated_document_id uuid,
  metadata jsonb NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (dossier_id, document_type)
);

DROP TRIGGER IF EXISTS trg_dossier_selected_docs_updated_at ON public.dossier_selected_documents;
CREATE TRIGGER trg_dossier_selected_docs_updated_at BEFORE UPDATE ON public.dossier_selected_documents
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

CREATE INDEX IF NOT EXISTS idx_dossier_selected_docs_dossier
  ON public.dossier_selected_documents (dossier_id);

ALTER TABLE public.dossier_selected_documents ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS dossier_selected_docs_read_staff ON public.dossier_selected_documents;
CREATE POLICY dossier_selected_docs_read_staff ON public.dossier_selected_documents
  FOR SELECT TO authenticated USING (public.is_back_office_user());
DROP POLICY IF EXISTS dossier_selected_docs_write_staff ON public.dossier_selected_documents;
CREATE POLICY dossier_selected_docs_write_staff ON public.dossier_selected_documents
  FOR ALL TO authenticated
  USING (public.is_back_office_user())
  WITH CHECK (public.is_back_office_user());
GRANT SELECT ON public.dossier_selected_documents TO authenticated;
GRANT ALL ON public.dossier_selected_documents TO service_role;

-- -----------------------------------------------------------------------------
-- 7. Étendre document_template_mappings avec colonnes modification
-- -----------------------------------------------------------------------------
ALTER TABLE public.document_template_mappings
  ADD COLUMN IF NOT EXISTS modification_code text,
  ADD COLUMN IF NOT EXISTS modification_subtype_code text;

CREATE INDEX IF NOT EXISTS idx_dtm_modification_lookup
  ON public.document_template_mappings (modification_code, modification_subtype_code, legal_form_code, document_type, is_active);

-- Rétro-remplissage : copier operation_code → modification_code pour les opérations de modification
UPDATE public.document_template_mappings
SET modification_code = operation_code
WHERE modification_code IS NULL
  AND operation_code IN (
    'transfert_siege','changement_gerant','changement_denomination',
    'extension_objet_social','cession_parts','augmentation_capital',
    'reduction_capital','dissolution','liquidation',
    'mise_a_jour_statuts','pouvoirs_signature','transformation_forme_juridique'
  );

UPDATE public.document_template_mappings
SET modification_subtype_code = operation_subtype_code
WHERE modification_subtype_code IS NULL AND operation_subtype_code IS NOT NULL
  AND modification_code IS NOT NULL;

-- -----------------------------------------------------------------------------
-- 8. Étendre dynamic_clause_catalog avec colonnes modification + document_type
-- -----------------------------------------------------------------------------
ALTER TABLE public.dynamic_clause_catalog
  ADD COLUMN IF NOT EXISTS modification_code text,
  ADD COLUMN IF NOT EXISTS modification_subtype_code text,
  ADD COLUMN IF NOT EXISTS document_type text;

CREATE INDEX IF NOT EXISTS idx_dcc_modification_lookup
  ON public.dynamic_clause_catalog (modification_code, modification_subtype_code, legal_form_code, is_active);

-- Rétro-remplissage
UPDATE public.dynamic_clause_catalog
SET modification_code = operation_code
WHERE modification_code IS NULL AND operation_code IS NOT NULL;

UPDATE public.dynamic_clause_catalog
SET modification_subtype_code = operation_subtype_code
WHERE modification_subtype_code IS NULL AND operation_subtype_code IS NOT NULL;

-- -----------------------------------------------------------------------------
-- 9. Fonction utilitaire : construire la checklist fusionnée d'un dossier
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.build_dossier_checklist(p_dossier_id uuid)
RETURNS void LANGUAGE plpgsql AS $$
DECLARE
  v_dossier record;
  v_mod record;
  v_req record;
  v_existing record;
BEGIN
  SELECT * INTO v_dossier FROM public.legal_dossiers WHERE id = p_dossier_id;
  IF NOT FOUND THEN RETURN; END IF;

  FOR v_mod IN
    SELECT * FROM public.legal_dossier_modifications WHERE dossier_id = p_dossier_id
  LOOP
    FOR v_req IN
      SELECT * FROM public.formality_document_requirements
      WHERE modification_code = v_mod.modification_code
        AND (modification_subtype_code IS NULL
             OR modification_subtype_code = v_mod.modification_subtype_code)
        AND (legal_form_code IS NULL OR legal_form_code = v_dossier.legal_form_code)
        AND is_active = true
    LOOP
      SELECT * INTO v_existing FROM public.dossier_selected_documents
      WHERE dossier_id = p_dossier_id
        AND document_type = COALESCE(v_req.merge_key, v_req.document_type);

      IF NOT FOUND THEN
        INSERT INTO public.dossier_selected_documents (
          dossier_id, document_type, document_label,
          source_modifications, is_required, is_selected,
          can_be_unchecked, generation_order
        ) VALUES (
          p_dossier_id,
          COALESCE(v_req.merge_key, v_req.document_type),
          v_req.document_label,
          jsonb_build_array(v_mod.modification_code),
          v_req.is_required, v_req.is_default_checked,
          v_req.can_be_unchecked, v_req.generation_order
        );
      ELSE
        UPDATE public.dossier_selected_documents SET
          is_required = v_existing.is_required OR v_req.is_required,
          source_modifications = v_existing.source_modifications || jsonb_build_array(v_mod.modification_code),
          generation_order = LEAST(v_existing.generation_order, v_req.generation_order)
        WHERE dossier_id = p_dossier_id
          AND document_type = COALESCE(v_req.merge_key, v_req.document_type);
      END IF;
    END LOOP;
  END LOOP;

  -- Si dossier mixte : remplacer PV individuels par un PV mixte
  IF v_dossier.is_mixed_modification AND
     (SELECT COUNT(*) FROM public.legal_dossier_modifications WHERE dossier_id = p_dossier_id) > 1
  THEN
    -- Supprimer les PV individuels, insérer PV mixte
    IF EXISTS (
      SELECT 1 FROM public.dossier_selected_documents
      WHERE dossier_id = p_dossier_id AND document_type = 'pv_age'
    ) THEN
      INSERT INTO public.dossier_selected_documents (
        dossier_id, document_type, document_label,
        source_modifications, is_required, is_selected,
        can_be_unchecked, generation_order
      )
      SELECT
        p_dossier_id, 'pv_mixed_modification',
        'PV AGE — modification mixte combinée',
        jsonb_agg(DISTINCT src.val), true, true, false, 5
      FROM public.dossier_selected_documents d,
           jsonb_array_elements_text(d.source_modifications) src(val)
      WHERE d.dossier_id = p_dossier_id AND d.document_type = 'pv_age'
      ON CONFLICT (dossier_id, document_type) DO NOTHING;
    END IF;

    -- Statuts mixtes
    IF EXISTS (
      SELECT 1 FROM public.dossier_selected_documents
      WHERE dossier_id = p_dossier_id AND document_type = 'statuts_mis_a_jour'
    ) THEN
      INSERT INTO public.dossier_selected_documents (
        dossier_id, document_type, document_label,
        source_modifications, is_required, is_selected,
        can_be_unchecked, generation_order
      )
      SELECT
        p_dossier_id, 'statuts_mis_a_jour_mixed',
        'Statuts mis à jour (modification mixte)',
        jsonb_agg(DISTINCT src.val), true, true, false, 25
      FROM public.dossier_selected_documents d,
           jsonb_array_elements_text(d.source_modifications) src(val)
      WHERE d.dossier_id = p_dossier_id AND d.document_type = 'statuts_mis_a_jour'
      ON CONFLICT (dossier_id, document_type) DO NOTHING;
    END IF;

    -- RC modificatif mixte
    IF EXISTS (
      SELECT 1 FROM public.dossier_selected_documents
      WHERE dossier_id = p_dossier_id AND document_type = 'rc_modificatif'
    ) THEN
      INSERT INTO public.dossier_selected_documents (
        dossier_id, document_type, document_label,
        source_modifications, is_required, is_selected,
        can_be_unchecked, generation_order
      )
      SELECT
        p_dossier_id, 'rc_modificatif_mixed',
        'RC modificatif (modification mixte)',
        jsonb_agg(DISTINCT src.val), true, true, false, 55
      FROM public.dossier_selected_documents d,
           jsonb_array_elements_text(d.source_modifications) src(val)
      WHERE d.dossier_id = p_dossier_id AND d.document_type = 'rc_modificatif'
      ON CONFLICT (dossier_id, document_type) DO NOTHING;
    END IF;
  END IF;
END;
$$;

-- -----------------------------------------------------------------------------
-- Notification PostgREST
-- -----------------------------------------------------------------------------
NOTIFY pgrst, 'reload schema';
