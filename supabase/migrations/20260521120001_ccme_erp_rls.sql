-- CCME ERP — RLS (staff cabinet via is_back_office_user)
-- npm run db:erp-rls

ALTER TABLE public.cabinet_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.portal_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.erp_clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.erp_factures ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.paiements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.documents_ged ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.employes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.missions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.taches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tache_heures ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tache_commentaires ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.employe_timesheets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pointages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conges ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.actes_juridiques ENABLE ROW LEVEL SECURITY;

DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'cabinet_settings','portal_settings','erp_clients','erp_factures','paiements',
    'documents_ged','employes','missions','taches','tache_heures','tache_commentaires',
    'employe_timesheets','pointages','conges','actes_juridiques'
  ] LOOP
    EXECUTE format('DROP POLICY IF EXISTS erp_staff_all ON public.%I', t);
    EXECUTE format(
      'CREATE POLICY erp_staff_all ON public.%I FOR ALL TO authenticated USING (public.is_back_office_user()) WITH CHECK (public.is_back_office_user())',
      t
    );
  END LOOP;
END $$;

-- Portail client : factures ERP liées au clerk_user_id (JWT sub)
DROP POLICY IF EXISTS erp_client_own_factures ON public.erp_factures;
CREATE POLICY erp_client_own_factures ON public.erp_factures
  FOR SELECT TO authenticated
  USING (
    client_id IN (
      SELECT id FROM public.erp_clients
      WHERE clerk_user_id = COALESCE(auth.jwt() ->> 'sub', '')
    )
  );

DROP POLICY IF EXISTS erp_client_own_docs ON public.documents_ged;
CREATE POLICY erp_client_own_docs ON public.documents_ged
  FOR SELECT TO authenticated
  USING (
    partage_client = true
    AND client_id IN (
      SELECT id FROM public.erp_clients
      WHERE clerk_user_id = COALESCE(auth.jwt() ->> 'sub', '')
    )
  );

-- Portail employé : ses propres données RH
DROP POLICY IF EXISTS erp_employe_own_ts ON public.employe_timesheets;
CREATE POLICY erp_employe_own_ts ON public.employe_timesheets
  FOR ALL TO authenticated
  USING (
    employe_id IN (
      SELECT id FROM public.employes
      WHERE clerk_user_id = COALESCE(auth.jwt() ->> 'sub', '')
    )
  )
  WITH CHECK (
    employe_id IN (
      SELECT id FROM public.employes
      WHERE clerk_user_id = COALESCE(auth.jwt() ->> 'sub', '')
    )
  );

DROP POLICY IF EXISTS erp_employe_own_pt ON public.pointages;
CREATE POLICY erp_employe_own_pt ON public.pointages
  FOR ALL TO authenticated
  USING (
    employe_id IN (
      SELECT id FROM public.employes
      WHERE clerk_user_id = COALESCE(auth.jwt() ->> 'sub', '')
    )
  )
  WITH CHECK (
    employe_id IN (
      SELECT id FROM public.employes
      WHERE clerk_user_id = COALESCE(auth.jwt() ->> 'sub', '')
    )
  );

DROP POLICY IF EXISTS erp_employe_own_th ON public.tache_heures;
CREATE POLICY erp_employe_own_th ON public.tache_heures
  FOR ALL TO authenticated
  USING (
    employe_id IN (
      SELECT id FROM public.employes
      WHERE clerk_user_id = COALESCE(auth.jwt() ->> 'sub', '')
    )
  )
  WITH CHECK (
    employe_id IN (
      SELECT id FROM public.employes
      WHERE clerk_user_id = COALESCE(auth.jwt() ->> 'sub', '')
    )
  );

DROP POLICY IF EXISTS erp_missions_assigned ON public.missions;
CREATE POLICY erp_missions_assigned ON public.missions
  FOR SELECT TO authenticated
  USING (
    public.is_back_office_user()
    OR responsable_id IN (
      SELECT id FROM public.employes
      WHERE clerk_user_id = COALESCE(auth.jwt() ->> 'sub', '')
    )
    OR (
      SELECT id FROM public.employes
      WHERE clerk_user_id = COALESCE(auth.jwt() ->> 'sub', '')
    ) = ANY (equipe)
  );

NOTIFY pgrst, 'reload schema';
