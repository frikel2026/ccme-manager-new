-- ERP — config extra (facturation, intégrations, juridique) sur portal_settings
-- npm run db:erp-config-extra

ALTER TABLE public.portal_settings
  ADD COLUMN IF NOT EXISTS config_extra jsonb NOT NULL DEFAULT '{}'::jsonb;

COMMENT ON COLUMN public.portal_settings.config_extra IS
  'Config ERP étendue : facturation, integrations, juridique (clés API masquées côté UI)';

NOTIFY pgrst, 'reload schema';
