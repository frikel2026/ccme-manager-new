-- =============================================================================
-- CCME Manager — Activation du service Comptabilité en ligne
-- Migration idempotente.
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Helpers de rôle (réutilisés depuis 999_activate_all_ccme_services.sql)
-- is_back_office_user() et touch_updated_at() supposés déjà présents.

-- -----------------------------------------------------------------------------
-- 1. accounting_requests : demandes publiques d'accompagnement comptable
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.accounting_requests (
  id                          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id             uuid NOT NULL DEFAULT '00000000-0000-4000-8000-000000000001'::uuid,
  company_name                text NOT NULL,
  legal_form                  text,
  ice                         text,
  identifiant_fiscal          text,
  rc_number                   text,
  cnss_number                 text,
  city                        text,
  accounting_regime           text,
  vat_regime                  text CHECK (vat_regime IN ('monthly','quarterly','not_subject') OR vat_regime IS NULL),
  payroll                     boolean NOT NULL DEFAULT false,
  number_of_employees         integer,
  estimated_monthly_invoices  integer,
  bank_accounts_count         integer,
  requested_services          jsonb NOT NULL DEFAULT '[]'::jsonb,
  contact_name                text,
  contact_email               text,
  contact_phone               text,
  notes                       text,
  status                      text NOT NULL DEFAULT 'new'
    CHECK (status IN ('new','contacted','converted','rejected','archived')),
  assigned_to                 uuid REFERENCES public.staff_profiles(id) ON DELETE SET NULL,
  created_at                  timestamptz NOT NULL DEFAULT now(),
  updated_at                  timestamptz NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS trg_accounting_requests_updated_at ON public.accounting_requests;
CREATE TRIGGER trg_accounting_requests_updated_at BEFORE UPDATE ON public.accounting_requests
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

CREATE INDEX IF NOT EXISTS idx_accounting_requests_org    ON public.accounting_requests(organization_id);
CREATE INDEX IF NOT EXISTS idx_accounting_requests_status ON public.accounting_requests(status);
CREATE INDEX IF NOT EXISTS idx_accounting_requests_email  ON public.accounting_requests(contact_email);

ALTER TABLE public.accounting_requests ENABLE ROW LEVEL SECURITY;

-- Tout le monde peut déposer une demande (formulaire public)
DROP POLICY IF EXISTS accounting_requests_public_insert ON public.accounting_requests;
CREATE POLICY accounting_requests_public_insert ON public.accounting_requests
  FOR INSERT TO anon, authenticated WITH CHECK (true);

-- Seul le staff peut lire
DROP POLICY IF EXISTS accounting_requests_staff_read ON public.accounting_requests;
CREATE POLICY accounting_requests_staff_read ON public.accounting_requests
  FOR SELECT TO authenticated USING (public.is_back_office_user());

-- Admin peut tout modifier
DROP POLICY IF EXISTS accounting_requests_admin_write ON public.accounting_requests;
CREATE POLICY accounting_requests_admin_write ON public.accounting_requests
  FOR ALL TO authenticated
  USING (public.is_back_office_user())
  WITH CHECK (public.is_back_office_user());

GRANT INSERT ON public.accounting_requests TO anon, authenticated;
GRANT SELECT, UPDATE, DELETE ON public.accounting_requests TO authenticated;
GRANT ALL ON public.accounting_requests TO service_role;

-- -----------------------------------------------------------------------------
-- 2. accounting_dossiers : dossier comptable actif (issu d'une demande convertie)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.accounting_dossiers (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id     uuid NOT NULL DEFAULT '00000000-0000-4000-8000-000000000001'::uuid,
  client_id           uuid REFERENCES public.clients(id) ON DELETE SET NULL,
  request_id          uuid REFERENCES public.accounting_requests(id) ON DELETE SET NULL,
  dossier_ref         text,
  company_name        text,
  status              text NOT NULL DEFAULT 'active'
    CHECK (status IN ('active','suspended','closed')),
  assigned_to         uuid REFERENCES public.staff_profiles(id) ON DELETE SET NULL,
  accounting_period   text,
  vat_regime          text,
  payroll             boolean NOT NULL DEFAULT false,
  metadata            jsonb NOT NULL DEFAULT '{}',
  created_at          timestamptz NOT NULL DEFAULT now(),
  updated_at          timestamptz NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS trg_accounting_dossiers_updated_at ON public.accounting_dossiers;
CREATE TRIGGER trg_accounting_dossiers_updated_at BEFORE UPDATE ON public.accounting_dossiers
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

CREATE INDEX IF NOT EXISTS idx_accounting_dossiers_org    ON public.accounting_dossiers(organization_id);
CREATE INDEX IF NOT EXISTS idx_accounting_dossiers_client ON public.accounting_dossiers(client_id);
CREATE INDEX IF NOT EXISTS idx_accounting_dossiers_status ON public.accounting_dossiers(status);

ALTER TABLE public.accounting_dossiers ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS accounting_dossiers_staff_read ON public.accounting_dossiers;
CREATE POLICY accounting_dossiers_staff_read ON public.accounting_dossiers
  FOR SELECT TO authenticated USING (public.is_back_office_user());
DROP POLICY IF EXISTS accounting_dossiers_admin_write ON public.accounting_dossiers;
CREATE POLICY accounting_dossiers_admin_write ON public.accounting_dossiers
  FOR ALL TO authenticated
  USING (public.is_back_office_user())
  WITH CHECK (public.is_back_office_user());

GRANT SELECT ON public.accounting_dossiers TO authenticated;
GRANT ALL ON public.accounting_dossiers TO service_role;

-- -----------------------------------------------------------------------------
-- 3. accounting_document_requests : pièces demandées par période
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.accounting_document_requests (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  dossier_id          uuid NOT NULL REFERENCES public.accounting_dossiers(id) ON DELETE CASCADE,
  period              text,
  document_type       text NOT NULL,
  document_label      text NOT NULL,
  is_required         boolean NOT NULL DEFAULT true,
  status              text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending','received','incomplete','rejected','waived')),
  due_date            date,
  received_at         timestamptz,
  uploaded_file_path  text,
  uploaded_by         uuid REFERENCES public.staff_profiles(id) ON DELETE SET NULL,
  notes               text,
  created_at          timestamptz NOT NULL DEFAULT now(),
  updated_at          timestamptz NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS trg_accounting_doc_req_updated_at ON public.accounting_document_requests;
CREATE TRIGGER trg_accounting_doc_req_updated_at BEFORE UPDATE ON public.accounting_document_requests
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

CREATE INDEX IF NOT EXISTS idx_accounting_doc_req_dossier ON public.accounting_document_requests(dossier_id);
CREATE INDEX IF NOT EXISTS idx_accounting_doc_req_period  ON public.accounting_document_requests(period);
CREATE INDEX IF NOT EXISTS idx_accounting_doc_req_status  ON public.accounting_document_requests(status);

ALTER TABLE public.accounting_document_requests ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS accounting_doc_req_staff ON public.accounting_document_requests;
CREATE POLICY accounting_doc_req_staff ON public.accounting_document_requests
  FOR ALL TO authenticated USING (public.is_back_office_user()) WITH CHECK (public.is_back_office_user());
GRANT SELECT, INSERT, UPDATE ON public.accounting_document_requests TO authenticated;
GRANT ALL ON public.accounting_document_requests TO service_role;

-- -----------------------------------------------------------------------------
-- 4. accounting_tasks : tâches du dossier comptable
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.accounting_tasks (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  dossier_id   uuid NOT NULL REFERENCES public.accounting_dossiers(id) ON DELETE CASCADE,
  task_type    text NOT NULL,
  task_label   text NOT NULL,
  period       text,
  status       text NOT NULL DEFAULT 'todo'
    CHECK (status IN ('todo','in_progress','done','blocked','cancelled')),
  assigned_to  uuid REFERENCES public.staff_profiles(id) ON DELETE SET NULL,
  due_date     date,
  completed_at timestamptz,
  priority     text NOT NULL DEFAULT 'normal'
    CHECK (priority IN ('low','normal','high','urgent')),
  notes        text,
  created_at   timestamptz NOT NULL DEFAULT now(),
  updated_at   timestamptz NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS trg_accounting_tasks_updated_at ON public.accounting_tasks;
CREATE TRIGGER trg_accounting_tasks_updated_at BEFORE UPDATE ON public.accounting_tasks
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

CREATE INDEX IF NOT EXISTS idx_accounting_tasks_dossier ON public.accounting_tasks(dossier_id);
CREATE INDEX IF NOT EXISTS idx_accounting_tasks_status  ON public.accounting_tasks(status);

ALTER TABLE public.accounting_tasks ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS accounting_tasks_staff ON public.accounting_tasks;
CREATE POLICY accounting_tasks_staff ON public.accounting_tasks
  FOR ALL TO authenticated USING (public.is_back_office_user()) WITH CHECK (public.is_back_office_user());
GRANT SELECT, INSERT, UPDATE ON public.accounting_tasks TO authenticated;
GRANT ALL ON public.accounting_tasks TO service_role;

-- -----------------------------------------------------------------------------
-- 5. accounting_reports : rapports générés
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.accounting_reports (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  dossier_id    uuid NOT NULL REFERENCES public.accounting_dossiers(id) ON DELETE CASCADE,
  period        text,
  report_type   text,
  status        text NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft','ready','sent','archived')),
  file_path     text,
  generated_by  uuid REFERENCES public.staff_profiles(id) ON DELETE SET NULL,
  generated_at  timestamptz,
  metadata      jsonb NOT NULL DEFAULT '{}',
  created_at    timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_accounting_reports_dossier ON public.accounting_reports(dossier_id);

ALTER TABLE public.accounting_reports ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS accounting_reports_staff ON public.accounting_reports;
CREATE POLICY accounting_reports_staff ON public.accounting_reports
  FOR ALL TO authenticated USING (public.is_back_office_user()) WITH CHECK (public.is_back_office_user());
GRANT SELECT, INSERT, UPDATE ON public.accounting_reports TO authenticated;
GRANT ALL ON public.accounting_reports TO service_role;

-- -----------------------------------------------------------------------------
-- 6. accounting_monthly_status : suivi mensuel par dossier
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.accounting_monthly_status (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  dossier_id          uuid NOT NULL REFERENCES public.accounting_dossiers(id) ON DELETE CASCADE,
  period              text NOT NULL,
  documents_status    text NOT NULL DEFAULT 'pending'
    CHECK (documents_status IN ('pending','partial','complete')),
  accounting_status   text NOT NULL DEFAULT 'not_started'
    CHECK (accounting_status IN ('not_started','in_progress','done','reviewed')),
  vat_status          text NOT NULL DEFAULT 'not_applicable'
    CHECK (vat_status IN ('not_applicable','to_prepare','prepared','filed','paid')),
  payroll_status      text NOT NULL DEFAULT 'not_applicable'
    CHECK (payroll_status IN ('not_applicable','to_prepare','prepared','declared','paid')),
  reporting_status    text NOT NULL DEFAULT 'not_started'
    CHECK (reporting_status IN ('not_started','draft','sent')),
  assigned_to         uuid REFERENCES public.staff_profiles(id) ON DELETE SET NULL,
  notes               text,
  created_at          timestamptz NOT NULL DEFAULT now(),
  updated_at          timestamptz NOT NULL DEFAULT now(),
  UNIQUE (dossier_id, period)
);

DROP TRIGGER IF EXISTS trg_accounting_monthly_updated_at ON public.accounting_monthly_status;
CREATE TRIGGER trg_accounting_monthly_updated_at BEFORE UPDATE ON public.accounting_monthly_status
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

CREATE INDEX IF NOT EXISTS idx_accounting_monthly_dossier ON public.accounting_monthly_status(dossier_id);

ALTER TABLE public.accounting_monthly_status ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS accounting_monthly_staff ON public.accounting_monthly_status;
CREATE POLICY accounting_monthly_staff ON public.accounting_monthly_status
  FOR ALL TO authenticated USING (public.is_back_office_user()) WITH CHECK (public.is_back_office_user());
GRANT SELECT, INSERT, UPDATE ON public.accounting_monthly_status TO authenticated;
GRANT ALL ON public.accounting_monthly_status TO service_role;

-- -----------------------------------------------------------------------------
-- 7. Fonction : convert_accounting_request
--    Convertit une demande en dossier + crée docs et tâches par défaut
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.convert_accounting_request(
  p_request_id  uuid,
  p_period      text DEFAULT NULL,
  p_assigned_to uuid DEFAULT NULL
) RETURNS uuid LANGUAGE plpgsql AS $$
DECLARE
  v_req    record;
  v_dos_id uuid;
  v_period text;
  v_docs   text[][] := ARRAY[
    ARRAY['factures_ventes',   'Factures de ventes',              'true'],
    ARRAY['factures_achats',   'Factures d''achats',              'true'],
    ARRAY['releves_bancaires', 'Relevés bancaires',               'true'],
    ARRAY['caisse',            'Journal de caisse',               'false'],
    ARRAY['contrats',          'Contrats (nouveaux ou modifiés)', 'false'],
    ARRAY['paie',              'Bulletins de paie',               'false'],
    ARRAY['cnss',              'Déclaration CNSS',                'false'],
    ARRAY['tva',               'Déclaration TVA',                 'false'],
    ARRAY['autres_pieces',     'Autres pièces',                   'false']
  ];
  v_tasks  text[][] := ARRAY[
    ARRAY['collecte_documents',   'Collecte des documents',          'high'],
    ARRAY['controle_pieces',      'Contrôle des pièces reçues',      'high'],
    ARRAY['saisie_comptable',     'Saisie comptable',                'high'],
    ARRAY['rapprochement_bancaire','Rapprochement bancaire',         'normal'],
    ARRAY['declaration_tva',      'Déclaration TVA',                 'normal'],
    ARRAY['declaration_cnss',     'Déclaration CNSS',                'normal'],
    ARRAY['reporting_mensuel',    'Rapport mensuel client',          'normal'],
    ARRAY['revue_superviseur',    'Revue superviseur',               'high']
  ];
  v_doc    text[];
  v_task   text[];
BEGIN
  SELECT * INTO v_req FROM public.accounting_requests WHERE id = p_request_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Demande % introuvable.', p_request_id;
  END IF;

  v_period := COALESCE(p_period, to_char(now(), 'YYYY-MM'));

  -- Créer le dossier
  INSERT INTO public.accounting_dossiers (
    organization_id, request_id, company_name,
    vat_regime, payroll, assigned_to, accounting_period,
    metadata
  ) VALUES (
    v_req.organization_id, p_request_id, v_req.company_name,
    v_req.vat_regime, v_req.payroll,
    COALESCE(p_assigned_to, v_req.assigned_to),
    v_period,
    jsonb_build_object(
      'legal_form', v_req.legal_form,
      'ice', v_req.ice,
      'rc_number', v_req.rc_number,
      'accounting_regime', v_req.accounting_regime,
      'requested_services', v_req.requested_services
    )
  ) RETURNING id INTO v_dos_id;

  -- Documents par défaut pour la période
  FOREACH v_doc SLICE 1 IN ARRAY v_docs LOOP
    INSERT INTO public.accounting_document_requests (
      dossier_id, period, document_type, document_label, is_required
    ) VALUES (
      v_dos_id, v_period, v_doc[1], v_doc[2], (v_doc[3] = 'true')
    );
  END LOOP;

  -- Tâches par défaut
  FOREACH v_task SLICE 1 IN ARRAY v_tasks LOOP
    INSERT INTO public.accounting_tasks (
      dossier_id, task_type, task_label, period, priority,
      assigned_to
    ) VALUES (
      v_dos_id, v_task[1], v_task[2], v_period, v_task[3],
      COALESCE(p_assigned_to, v_req.assigned_to)
    );
  END LOOP;

  -- Statut mensuel initial
  INSERT INTO public.accounting_monthly_status (
    dossier_id, period,
    vat_status, payroll_status,
    assigned_to
  ) VALUES (
    v_dos_id, v_period,
    CASE WHEN v_req.vat_regime = 'not_subject' THEN 'not_applicable' ELSE 'to_prepare' END,
    CASE WHEN v_req.payroll THEN 'to_prepare' ELSE 'not_applicable' END,
    COALESCE(p_assigned_to, v_req.assigned_to)
  ) ON CONFLICT (dossier_id, period) DO NOTHING;

  -- Marquer la demande comme convertie
  UPDATE public.accounting_requests
  SET status = 'converted', updated_at = now()
  WHERE id = p_request_id;

  RETURN v_dos_id;
END;
$$;

GRANT EXECUTE ON FUNCTION public.convert_accounting_request(uuid, text, uuid) TO service_role;

-- -----------------------------------------------------------------------------
-- Notification PostgREST
-- -----------------------------------------------------------------------------
NOTIFY pgrst, 'reload schema';
