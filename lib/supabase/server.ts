import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { cache } from "react";
import {
  SUPABASE_CONFIG_ERROR_FR,
  validateSupabasePublicConfig,
} from "@/lib/supabase/env";

// React `cache()` memoizes per server request, so multiple Server Components /
// route handlers in the same request reuse a single Supabase client + cookie
// store instead of constructing a new one each time.
export const createClient = cache(async function createClient() {
  const validated = validateSupabasePublicConfig();

  if (!validated.ok) {
    throw new Error(SUPABASE_CONFIG_ERROR_FR);
  }

  const { url, anonKey } = validated.config;
  const cookieStore = await cookies();

  return createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options)
          );
        } catch {
          // Ignoré en Server Component statique
        }
      },
    },
  });
});
