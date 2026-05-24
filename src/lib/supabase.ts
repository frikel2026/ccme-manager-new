import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/src/types/database";

let browserClient: SupabaseClient<Database> | null = null;

function getEnv() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ??
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) {
    throw new Error("Variables Supabase manquantes (URL / clé anon).");
  }
  return { url, key };
}

/** Client Supabase côté navigateur (RLS + session utilisateur). */
export function createBrowserSupabaseClient(): SupabaseClient<Database> {
  if (typeof window === "undefined") {
    throw new Error("createBrowserSupabaseClient() est réservé au client.");
  }
  if (!browserClient) {
    const { url, key } = getEnv();
    browserClient = createClient<Database>(url, key) as SupabaseClient<Database>;
  }
  return browserClient;
}

/** Client sans contraintes strictes (mutations ERP — en attendant gen types Supabase). */
export function createErpClient(): SupabaseClient {
  if (typeof window === "undefined") {
    throw new Error("createErpClient() est réservé au client.");
  }
  const { url, key } = getEnv();
  return createClient(url, key);
}

/** Client Supabase côté serveur (service role — routes API uniquement). */
export function createServerSupabaseClient(): SupabaseClient<Database> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) {
    throw new Error("SUPABASE_SERVICE_ROLE_KEY ou NEXT_PUBLIC_SUPABASE_URL manquant.");
  }
  return createClient<Database>(url, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}
