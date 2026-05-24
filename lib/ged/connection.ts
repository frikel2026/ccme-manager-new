import { createAdminClient, isSupabaseAdminConfigured } from "@/lib/supabase/admin";
import type { GedConnectionStatus } from "./types";

const PROBE_TABLE = "documents_repository_list";

function isMissingTableError(error: { message?: string } | null): boolean {
  if (!error?.message) return false;
  return /schema cache|does not exist|relation.*does not exist/i.test(error.message);
}

let cache: { ready: boolean; at: number } | null = null;
const CACHE_MS = 30_000;

export async function checkGedTablesReady(force = false): Promise<boolean> {
  if (!isSupabaseAdminConfigured()) return false;
  if (!force && cache && Date.now() - cache.at < CACHE_MS) return cache.ready;
  const admin = createAdminClient();
  const { error } = await admin.from(PROBE_TABLE).select("id").limit(1);
  const ready = !error && !isMissingTableError(error);
  cache = { ready, at: Date.now() };
  return ready;
}

export async function getGedConnectionStatus(): Promise<GedConnectionStatus> {
  if (!isSupabaseAdminConfigured()) {
    return { mode: "mock", reason: "unconfigured" };
  }
  const ready = await checkGedTablesReady();
  if (!ready) {
    return { mode: "supabase", tablesReady: false, reason: "schema_missing" };
  }
  return { mode: "supabase", tablesReady: true };
}

export function shouldUseMockGed(connection: GedConnectionStatus): boolean {
  return connection.mode === "mock";
}
