-- =============================================================================
-- CCME Manager — Centre de conformité marocain
-- Migration idempotente — étend obligations_catalog & obligations
--
-- npm run db:activate-compliance
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Catégories & sous-catégories
-- -----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.obligation_categories (
  code text PRIMARY KEY,
  label text NOT NULL,
  label_fr text NOT NULL,
  sort_order integer NOT NULL DEFAULT 0,
  icon text,
  is_active boolean NOT NULL DEFAULT true
);

CREATE TABLE IF NOT EXISTS public.obligation_subcategories (
  code text PRIMARY KEY,
  category_code text NOT NULL REFERENCES public.obligation_categories (code) ON DELETE CASCADE,
  label text NOT NULL,
  sort_order integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true
);

INSERT INTO public.obligation_categories (code, label, label_fr, sort_order) VALUES
  ('fiscale', 'Fiscal', 'Obligations fiscales', 1),
  ('sociale', 'Social', 'Obligations sociales', 2),
  ('juridique', 'Legal', 'Obligations juridiques récurrentes', 3),
  ('comptable', 'Accounting', 'Obligations comptables', 4),
  ('administrative', 'Administrative', 'Obligations administratives', 5),
  ('locale', 'Local', 'Taxes locales', 6)
ON CONFLICT (code) DO UPDATE SET label_fr = EXCLUDED.label_fr, sort_order = EXCLUDED.sort_order;

INSERT INTO public.obligation_subcategories (code, category_code, label, sort_order) VALUES
  ('tva', 'fiscale', 'TVA', 1),
  ('is', 'fiscale', 'IS', 2),
  ('ir', 'fiscale', 'IR', 3),
  ('ras', 'fiscale', 'Retenues à la source', 4),
  ('autres_fiscales', 'fiscale', 'Autres déclarations', 5),
  ('cnss_paie', 'sociale', 'CNSS & paie', 1),
  ('contrats_rh', 'sociale', 'Contrats & attestations', 2),
  ('ago_annuel', 'juridique', 'AGO & comptes annuels', 1),
  ('registres', 'juridique', 'Registres & conservation', 2),
  ('tenue', 'comptable', 'Tenue & saisie', 1),
  ('etats_financiers', 'comptable', 'États financiers', 2),
  ('cloture', 'comptable', 'Clôture & contrôle', 3),
  ('attestations', 'administrative', 'Attestations', 1),
  ('identifiants', 'administrative', 'Identifiants & domiciliation', 2),
  ('divers_admin', 'administrative', 'Demandes diverses', 3),
  ('tp', 'locale', 'Taxe professionnelle', 1),
  ('communales', 'locale', 'Taxes communales', 2),
  ('urbanisme', 'locale', 'Taxes urbanisme & publicité', 3)
ON CONFLICT (code) DO UPDATE SET label = EXCLUDED.label, category_code = EXCLUDED.category_code;

-- Extend catalog
ALTER TABLE public.obligations_catalog ADD COLUMN IF NOT EXISTS subcategory_code text REFERENCES public.obligation_subcategories (code);
ALTER TABLE public.obligations_catalog ADD COLUMN IF NOT EXISTS description text;
ALTER TABLE public.obligations_catalog ADD COLUMN IF NOT EXISTS legal_basis text;
ALTER TABLE public.obligations_catalog ADD COLUMN IF NOT EXISTS frequency text;
ALTER TABLE public.obligations_catalog ADD COLUMN IF NOT EXISTS filing_platform text DEFAULT 'DGI / SIMPL';
ALTER TABLE public.obligations_catalog ADD COLUMN IF NOT EXISTS organization_id uuid DEFAULT '00000000-0000-4000-8000-000000000001'::uuid;
ALTER TABLE public.obligations_catalog ADD COLUMN IF NOT EXISTS updated_at timestamptz DEFAULT now();

-- Map legacy category values
UPDATE public.obligations_catalog SET subcategory_code = 'tva' WHERE code LIKE 'tva%' AND subcategory_code IS NULL;
UPDATE public.obligations_catalog SET subcategory_code = 'is' WHERE code LIKE 'is%' AND subcategory_code IS NULL;
UPDATE public.obligations_catalog SET subcategory_code = 'ir' WHERE code LIKE 'ir%' AND subcategory_code IS NULL;
UPDATE public.obligations_catalog SET subcategory_code = 'cnss_paie' WHERE category = 'sociale' AND subcategory_code IS NULL;
UPDATE public.obligations_catalog SET subcategory_code = 'tp' WHERE code = 'taxe_professionnelle' AND subcategory_code IS NULL;

-- Expand category check (migrate legacy)
ALTER TABLE public.obligations_catalog DROP CONSTRAINT IF EXISTS obligations_catalog_category_check;
ALTER TABLE public.obligations_catalog ADD CONSTRAINT obligations_catalog_category_check
  CHECK (category IN ('fiscale','sociale','juridique','comptable','administrative','locale','cabinet','autre'));

-- -----------------------------------------------------------------------------
-- Extend obligations (instances)
-- -----------------------------------------------------------------------------

ALTER TABLE public.obligations ADD COLUMN IF NOT EXISTS subcategory_code text;
ALTER TABLE public.obligations ADD COLUMN IF NOT EXISTS title text;
ALTER TABLE public.obligations ADD COLUMN IF NOT EXISTS description text;
ALTER TABLE public.obligations ADD COLUMN IF NOT EXISTS legal_basis text;
ALTER TABLE public.obligations ADD COLUMN IF NOT EXISTS frequency text;
ALTER TABLE public.obligations ADD COLUMN IF NOT EXISTS fiscal_period text;
ALTER TABLE public.obligations ADD COLUMN IF NOT EXISTS priority text DEFAULT 'medium';
ALTER TABLE public.obligations ADD COLUMN IF NOT EXISTS risk_level text DEFAULT 'medium';
ALTER TABLE public.obligations ADD COLUMN IF NOT EXISTS penalty_estimate numeric(14,2);
ALTER TABLE public.obligations ADD COLUMN IF NOT EXISTS required_documents jsonb NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE public.obligations ADD COLUMN IF NOT EXISTS missing_documents jsonb NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE public.obligations ADD COLUMN IF NOT EXISTS filing_platform text;
ALTER TABLE public.obligations ADD COLUMN IF NOT EXISTS filing_status text DEFAULT 'not_filed';
ALTER TABLE public.obligations ADD COLUMN IF NOT EXISTS payment_status text DEFAULT 'unpaid';
ALTER TABLE public.obligations ADD COLUMN IF NOT EXISTS dossier_id uuid REFERENCES public.dossiers (id) ON DELETE SET NULL;
ALTER TABLE public.obligations ADD COLUMN IF NOT EXISTS validated_by uuid REFERENCES public.staff_profiles (id) ON DELETE SET NULL;
ALTER TABLE public.obligations ADD COLUMN IF NOT EXISTS validated_at timestamptz;
ALTER TABLE public.obligations ADD COLUMN IF NOT EXISTS submitted_at timestamptz;
ALTER TABLE public.obligations ADD COLUMN IF NOT EXISTS internal_comments jsonb NOT NULL DEFAULT '[]'::jsonb;

-- New status workflow (drop old constraint, add new)
ALTER TABLE public.obligations DROP CONSTRAINT IF EXISTS obligations_status_check;
ALTER TABLE public.obligations ADD CONSTRAINT obligations_status_check CHECK (status IN (
  'a_preparer','documents_manquants','en_cours','prepare','a_valider',
  'depose','paye','rejete','en_retard','bloque','termine','archive',
  'pending','in_progress','submitted','paid','late','cancelled'
));

CREATE INDEX IF NOT EXISTS idx_obligations_category ON public.obligations (subcategory_code);
CREATE INDEX IF NOT EXISTS idx_obligations_risk ON public.obligations (risk_level);
CREATE INDEX IF NOT EXISTS idx_obligations_payment ON public.obligations (payment_status);

-- -----------------------------------------------------------------------------
-- Supporting tables
-- -----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.obligation_documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL DEFAULT '00000000-0000-4000-8000-000000000001'::uuid,
  obligation_id uuid NOT NULL REFERENCES public.obligations (id) ON DELETE CASCADE,
  document_type text NOT NULL DEFAULT 'support',
  file_name text NOT NULL,
  file_url text,
  is_required boolean NOT NULL DEFAULT false,
  is_received boolean NOT NULL DEFAULT false,
  uploaded_by uuid REFERENCES public.staff_profiles (id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.obligation_status_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  obligation_id uuid NOT NULL REFERENCES public.obligations (id) ON DELETE CASCADE,
  from_status text,
  to_status text NOT NULL,
  changed_by uuid REFERENCES public.staff_profiles (id) ON DELETE SET NULL,
  comment text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.obligation_payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL DEFAULT '00000000-0000-4000-8000-000000000001'::uuid,
  obligation_id uuid NOT NULL REFERENCES public.obligations (id) ON DELETE CASCADE,
  amount numeric(14,2) NOT NULL,
  currency text NOT NULL DEFAULT 'MAD',
  payment_date date,
  payment_method text,
  reference text,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','completed','failed','refunded')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.obligation_receipts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  obligation_id uuid NOT NULL REFERENCES public.obligations (id) ON DELETE CASCADE,
  receipt_type text NOT NULL DEFAULT 'filing',
  file_name text,
  file_url text,
  uploaded_at timestamptz NOT NULL DEFAULT now(),
  uploaded_by uuid REFERENCES public.staff_profiles (id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS public.obligation_comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  obligation_id uuid NOT NULL REFERENCES public.obligations (id) ON DELETE CASCADE,
  author_id uuid REFERENCES public.staff_profiles (id) ON DELETE SET NULL,
  body text NOT NULL,
  is_internal boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.obligation_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL DEFAULT '00000000-0000-4000-8000-000000000001'::uuid,
  obligation_id uuid NOT NULL REFERENCES public.obligations (id) ON DELETE CASCADE,
  actor_id uuid REFERENCES public.staff_profiles (id) ON DELETE SET NULL,
  action text NOT NULL,
  summary text,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.obligation_assignments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  obligation_id uuid NOT NULL REFERENCES public.obligations (id) ON DELETE CASCADE,
  staff_id uuid NOT NULL REFERENCES public.staff_profiles (id) ON DELETE CASCADE,
  role text NOT NULL DEFAULT 'responsible' CHECK (role IN ('responsible','reviewer','support')),
  assigned_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (obligation_id, staff_id, role)
);

CREATE TABLE IF NOT EXISTS public.obligation_notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL DEFAULT '00000000-0000-4000-8000-000000000001'::uuid,
  obligation_id uuid REFERENCES public.obligations (id) ON DELETE CASCADE,
  recipient_id uuid REFERENCES public.staff_profiles (id) ON DELETE CASCADE,
  notification_type text NOT NULL,
  title text NOT NULL,
  body text,
  is_read boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_obligation_docs_obligation ON public.obligation_documents (obligation_id);
CREATE INDEX IF NOT EXISTS idx_obligation_history_obligation ON public.obligation_status_history (obligation_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_obligation_logs_obligation ON public.obligation_logs (obligation_id, created_at DESC);

-- -----------------------------------------------------------------------------
-- RLS
-- -----------------------------------------------------------------------------

DO $$
DECLARE r record;
BEGIN
  FOR r IN
    SELECT t FROM unnest(ARRAY[
      'obligation_categories','obligation_subcategories',
      'obligation_documents','obligation_status_history','obligation_payments',
      'obligation_receipts','obligation_comments','obligation_logs',
      'obligation_assignments','obligation_notifications'
    ]) AS t
  LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', r.t);
    EXECUTE format('DROP POLICY IF EXISTS %I_read_staff ON public.%I', r.t, r.t);
    EXECUTE format(
      'CREATE POLICY %I_read_staff ON public.%I FOR SELECT TO authenticated USING (public.is_back_office_user())',
      r.t, r.t
    );
    EXECUTE format('DROP POLICY IF EXISTS %I_write_staff ON public.%I', r.t, r.t);
    EXECUTE format(
      'CREATE POLICY %I_write_staff ON public.%I FOR ALL TO authenticated USING (public.is_back_office_user()) WITH CHECK (public.is_back_office_user())',
      r.t, r.t
    );
    EXECUTE format('GRANT SELECT ON public.%I TO authenticated', r.t);
    EXECUTE format('GRANT ALL ON public.%I TO service_role', r.t);
  END LOOP;
END $$;

NOTIFY pgrst, 'reload schema';
