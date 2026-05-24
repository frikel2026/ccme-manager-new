import { createClient as createSupabaseJsClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";

/**
 * Client Supabase pour les Route Handlers.
 * - Priorité au cookie de session (navigateur)
 * - Sinon Authorization: Bearer <access_token> (curl / Postman)
 */
export async function createClientFromRequest(request: Request) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey) {
    throw new Error("Supabase non configuré dans .env.local");
  }

  const authHeader = request.headers.get("Authorization");
  if (authHeader?.startsWith("Bearer ")) {
    const token = authHeader.slice(7);
    return createSupabaseJsClient(url, anonKey, {
      global: {
        headers: { Authorization: `Bearer ${token}` },
      },
    });
  }

  return createClient();
}
