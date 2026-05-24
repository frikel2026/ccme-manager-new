-- =============================================================================
-- Obligations catalogue — schema extensions (obligations_catalog = catalogue types)
-- =============================================================================

ALTER TABLE public.obligation_categories ADD COLUMN IF NOT EXISTS description text;
ALTER TABLE public.obligation_categories ADD COLUMN IF NOT EXISTS created_at timestamptz NOT NULL DEFAULT now();
ALTER TABLE public.obligation_categories ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

ALTER TABLE public.obligation_subcategories ADD COLUMN IF NOT EXISTS description text;
ALTER TABLE public.obligation_subcategories ADD COLUMN IF NOT EXISTS created_at timestamptz NOT NULL DEFAULT now();
ALTER TABLE public.obligation_subcategories ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

ALTER TABLE public.obligations_catalog ADD COLUMN IF NOT EXISTS frequency text;
ALTER TABLE public.obligations_catalog ADD COLUMN IF NOT EXISTS due_month integer;
ALTER TABLE public.obligations_catalog ADD COLUMN IF NOT EXISTS applicable_client_types jsonb NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE public.obligations_catalog ADD COLUMN IF NOT EXISTS recurrence_rule text;
ALTER TABLE public.obligations_catalog ADD COLUMN IF NOT EXISTS updated_at timestamptz DEFAULT now();

UPDATE public.obligations_catalog SET frequency = periodicity WHERE frequency IS NULL AND periodicity IS NOT NULL;

ALTER TABLE public.obligations_catalog DROP CONSTRAINT IF EXISTS obligations_catalog_category_check;
ALTER TABLE public.obligations_catalog ADD CONSTRAINT obligations_catalog_category_check
  CHECK (category IN (
    'fiscale','sociale','juridique','comptable','administrative','locale',
    'office_changes','cabinet','autre'
  ));

NOTIFY pgrst, 'reload schema';
