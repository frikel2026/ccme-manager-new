-- =============================================================================
-- CCME Manager — hr_notifications (extension idempotente)
-- Compatible avec le schéma existant (020) : recipient_id, body, notification_type…
-- Ajoute les colonnes demandées : message, type, priority, user_id, updated_at…
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.hr_notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  message text,
  type text DEFAULT 'info',
  priority text DEFAULT 'normal',
  target_role text,
  user_id uuid REFERENCES auth.users (id) ON DELETE SET NULL,
  is_read boolean DEFAULT false,
  action_url text,
  metadata jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Colonnes legacy (020) — conservées si la table existait déjà
ALTER TABLE public.hr_notifications ADD COLUMN IF NOT EXISTS organization_id uuid DEFAULT '00000000-0000-4000-8000-000000000001'::uuid;
ALTER TABLE public.hr_notifications ADD COLUMN IF NOT EXISTS recipient_id uuid REFERENCES public.staff_profiles (id) ON DELETE CASCADE;
ALTER TABLE public.hr_notifications ADD COLUMN IF NOT EXISTS body text;
ALTER TABLE public.hr_notifications ADD COLUMN IF NOT EXISTS notification_type text DEFAULT 'info';
ALTER TABLE public.hr_notifications ADD COLUMN IF NOT EXISTS severity text DEFAULT 'normal';
ALTER TABLE public.hr_notifications ADD COLUMN IF NOT EXISTS channels jsonb DEFAULT '{"in_app":true}'::jsonb;

-- Nouvelles colonnes (schéma cible)
ALTER TABLE public.hr_notifications ADD COLUMN IF NOT EXISTS message text;
ALTER TABLE public.hr_notifications ADD COLUMN IF NOT EXISTS type text DEFAULT 'info';
ALTER TABLE public.hr_notifications ADD COLUMN IF NOT EXISTS priority text DEFAULT 'normal';
ALTER TABLE public.hr_notifications ADD COLUMN IF NOT EXISTS target_role text;
ALTER TABLE public.hr_notifications ADD COLUMN IF NOT EXISTS user_id uuid REFERENCES auth.users (id) ON DELETE SET NULL;
ALTER TABLE public.hr_notifications ADD COLUMN IF NOT EXISTS is_read boolean DEFAULT false;
ALTER TABLE public.hr_notifications ADD COLUMN IF NOT EXISTS action_url text;
ALTER TABLE public.hr_notifications ADD COLUMN IF NOT EXISTS metadata jsonb DEFAULT '{}'::jsonb;
ALTER TABLE public.hr_notifications ADD COLUMN IF NOT EXISTS created_at timestamptz DEFAULT now();
ALTER TABLE public.hr_notifications ADD COLUMN IF NOT EXISTS updated_at timestamptz DEFAULT now();

CREATE INDEX IF NOT EXISTS idx_hr_notifications_created_at
  ON public.hr_notifications (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_hr_notifications_user_id
  ON public.hr_notifications (user_id);

CREATE INDEX IF NOT EXISTS idx_hr_notifications_recipient
  ON public.hr_notifications (recipient_id, is_read, created_at DESC);

-- updated_at trigger
CREATE OR REPLACE FUNCTION public.touch_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_hr_notifications_updated_at ON public.hr_notifications;
CREATE TRIGGER trg_hr_notifications_updated_at
  BEFORE UPDATE ON public.hr_notifications
  FOR EACH ROW
  EXECUTE FUNCTION public.touch_updated_at();

ALTER TABLE public.hr_notifications ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.hr_notifications TO authenticated;
GRANT ALL ON public.hr_notifications TO service_role;

DROP POLICY IF EXISTS "Authenticated users can read hr notifications" ON public.hr_notifications;
CREATE POLICY "Authenticated users can read hr notifications"
  ON public.hr_notifications
  FOR SELECT
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS "Authenticated users can create hr notifications" ON public.hr_notifications;
CREATE POLICY "Authenticated users can create hr notifications"
  ON public.hr_notifications
  FOR INSERT
  TO authenticated
  WITH CHECK (true);

DROP POLICY IF EXISTS "Authenticated users can update hr notifications" ON public.hr_notifications;
CREATE POLICY "Authenticated users can update hr notifications"
  ON public.hr_notifications
  FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

NOTIFY pgrst, 'reload schema';
