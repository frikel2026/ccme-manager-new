-- Seed minimal ERP (config cabinet + portail)
-- npm run db:erp-seed

INSERT INTO public.cabinet_settings (raison_sociale, email, ville, mentions_legales)
SELECT 'CCME Expertise', 'contact@ccme.ma', 'Casablanca', 'Cabinet d''expertise comptable et juridique.'
WHERE NOT EXISTS (SELECT 1 FROM public.cabinet_settings LIMIT 1);

INSERT INTO public.portal_settings (
  portail_client_actif,
  portail_employe_actif,
  timesheet_mode,
  heures_hebdo_cible
)
SELECT false, false, 'manuel', 40
WHERE NOT EXISTS (SELECT 1 FROM public.portal_settings LIMIT 1);

INSERT INTO public.erp_clients (raison_sociale, email, statut, type_client)
SELECT 'Client démo ERP', 'demo@client.ma', 'actif', 'sarl'
WHERE NOT EXISTS (SELECT 1 FROM public.erp_clients WHERE raison_sociale = 'Client démo ERP');

NOTIFY pgrst, 'reload schema';
