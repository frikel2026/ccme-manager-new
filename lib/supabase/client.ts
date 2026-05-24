import { createBrowserClient } from "@supabase/ssr";
import {
  SUPABASE_CONFIG_ERROR_FR,
  validateSupabasePublicConfig,
} from "@/lib/supabase/env";

export {
  isSupabasePublicConfigured as isSupabaseConfigured,
  SUPABASE_CONFIG_ERROR_FR,
  formatSupabaseAuthError,
} from "@/lib/supabase/env";

export function createClient() {
  const validated = validateSupabasePublicConfig();

  if (!validated.ok) {
    throw new Error(SUPABASE_CONFIG_ERROR_FR);
  }

  const { url, anonKey } = validated.config;

  return createBrowserClient(url, anonKey);
}
