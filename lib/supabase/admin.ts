import { createClient } from "@supabase/supabase-js";
import { validateSupabaseAdminConfig } from "@/lib/supabase/env";

/**
 * Supabase client with service role — server-only (API routes, scripts).
 * Never import this module from client components.
 */
export function createAdminClient() {
  const validated = validateSupabaseAdminConfig();

  if (!validated.ok) {
    throw new Error(validated.reason);
  }

  const { url, serviceRoleKey } = validated.config;

  return createClient(url, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}

export { isSupabaseAdminConfigured } from "@/lib/supabase/env";
