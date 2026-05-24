-- CCME Manager — Moteur de modèles juridiques (taxonomie + mappings + clauses)
-- Idempotent : CREATE IF NOT EXISTS + colonnes optionnelles sur document_templates

-- ---------------------------------------------------------------------------
-- A) Formes juridiques
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.legal_forms (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL,
  label text NOT NULL,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT legal_forms_code_unique UNIQUE (code)
);

-- ---------------------------------------------------------------------------
-- B) Opérations juridiques
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.legal_operations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL,
  label text NOT NULL,
  family text NOT NULL,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT legal_operations_code_unique UNIQUE (code)
);

CREATE INDEX IF NOT EXISTS idx_legal_operations_family
  ON public.legal_operations (family);

-- ---------------------------------------------------------------------------
-- C) Sous-types d'opération
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.legal_operation_subtypes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  operation_id uuid NOT NULL REFERENCES public.legal_operations (id) ON DELETE CASCADE,
  code text NOT NULL,
  label text NOT NULL,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT legal_operation_subtypes_op_code_unique UNIQUE (operation_id, code)
);

CREATE INDEX IF NOT EXISTS idx_legal_operation_subtypes_operation
  ON public.legal_operation_subtypes (operation_id);

-- ---------------------------------------------------------------------------
-- D) Mappings modèle ↔ contexte juridique
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.document_template_mappings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL DEFAULT '00000000-0000-4000-8000-000000000001'::uuid,
  template_id uuid NOT NULL REFERENCES public.document_templates (id) ON DELETE CASCADE,
  legal_form_code text NOT NULL,
  operation_code text NOT NULL,
  operation_subtype_code text,
  document_type text NOT NULL,
  is_required boolean NOT NULL DEFAULT true,
  generation_order integer NOT NULL DEFAULT 100,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_document_template_mappings_lookup
  ON public.document_template_mappings (
    organization_id,
    legal_form_code,
    operation_code,
    operation_subtype_code,
    is_active
  );

CREATE INDEX IF NOT EXISTS idx_document_template_mappings_template
  ON public.document_template_mappings (template_id);

-- ---------------------------------------------------------------------------
-- E) Catalogue de clauses dynamiques
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.dynamic_clause_catalog (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  clause_code text NOT NULL,
  clause_label text NOT NULL,
  operation_code text NOT NULL,
  operation_subtype_code text,
  legal_form_code text,
  clause_text text NOT NULL,
  variables jsonb NOT NULL DEFAULT '[]'::jsonb,
  conditions jsonb NOT NULL DEFAULT '{}'::jsonb,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT dynamic_clause_catalog_code_unique UNIQUE (clause_code)
);

CREATE INDEX IF NOT EXISTS idx_dynamic_clause_catalog_lookup
  ON public.dynamic_clause_catalog (operation_code, legal_form_code, is_active);

-- ---------------------------------------------------------------------------
-- F) Règles clause ↔ modèle (placeholder DOCX)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.template_clause_rules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  template_id uuid NOT NULL REFERENCES public.document_templates (id) ON DELETE CASCADE,
  clause_code text NOT NULL,
  placeholder text NOT NULL,
  condition_key text,
  condition_value text,
  is_required boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_template_clause_rules_template
  ON public.template_clause_rules (template_id);

-- ---------------------------------------------------------------------------
-- Extension document_templates (rétrocompatible)
-- ---------------------------------------------------------------------------
ALTER TABLE public.document_templates
  ADD COLUMN IF NOT EXISTS legal_form_code text;

ALTER TABLE public.document_templates
  ADD COLUMN IF NOT EXISTS operation_code text;

ALTER TABLE public.document_templates
  ADD COLUMN IF NOT EXISTS operation_subtype_code text;

ALTER TABLE public.document_templates
  ADD COLUMN IF NOT EXISTS is_active boolean NOT NULL DEFAULT true;

-- version existe souvent déjà dans 001
ALTER TABLE public.document_templates
  ADD COLUMN IF NOT EXISTS version integer NOT NULL DEFAULT 1;

CREATE INDEX IF NOT EXISTS idx_document_templates_taxonomy
  ON public.document_templates (
    organization_id,
    legal_form_code,
    operation_code,
    operation_subtype_code,
    document_type,
    is_active
  );

-- ---------------------------------------------------------------------------
-- RLS (service role côté serveur ; lecture staff via API)
-- ---------------------------------------------------------------------------
ALTER TABLE public.legal_forms ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.legal_operations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.legal_operation_subtypes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.document_template_mappings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.dynamic_clause_catalog ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.template_clause_rules ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE tablename = 'legal_forms' AND policyname = 'legal_forms_read_authenticated'
  ) THEN
    CREATE POLICY legal_forms_read_authenticated ON public.legal_forms
      FOR SELECT TO authenticated USING (true);
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE tablename = 'legal_operations' AND policyname = 'legal_operations_read_authenticated'
  ) THEN
    CREATE POLICY legal_operations_read_authenticated ON public.legal_operations
      FOR SELECT TO authenticated USING (true);
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE tablename = 'legal_operation_subtypes' AND policyname = 'legal_operation_subtypes_read_authenticated'
  ) THEN
    CREATE POLICY legal_operation_subtypes_read_authenticated ON public.legal_operation_subtypes
      FOR SELECT TO authenticated USING (true);
  END IF;
END $$;

COMMENT ON TABLE public.document_template_mappings IS
  'Associe un modèle DOCX à une forme juridique, une opération et un type de document.';

COMMENT ON TABLE public.dynamic_clause_catalog IS
  'Clauses juridiques optionnelles injectées via placeholders {{clause_*}} dans les DOCX.';
