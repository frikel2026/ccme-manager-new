import { createAdminClient, isSupabaseAdminConfigured } from "@/lib/supabase/admin";

export type BillingConnectionStatus =
  | { mode: "mock"; reason: "unconfigured" }
  | { mode: "mock"; reason: "schema_missing" }
  | { mode: "supabase"; tablesReady: true }
  | { mode: "supabase"; tablesReady: false; reason: "schema_missing" };

const PROBE_TABLE = "billing_quotes";

function isMissingTableError(error: { message?: string } | null): boolean {
  if (!error?.message) return false;
  return /schema cache|does not exist|relation.*does not exist/i.test(error.message);
}

let tablesReadyCache: { value: boolean; at: number } | null = null;
const CACHE_MS = 30_000;

export async function checkBillingTablesReady(force = false): Promise<boolean> {
  if (!isSupabaseAdminConfigured()) return false;
  if (!force && tablesReadyCache && Date.now() - tablesReadyCache.at < CACHE_MS) {
    return tablesReadyCache.value;
  }
  const admin = createAdminClient();
  const { error } = await admin.from(PROBE_TABLE).select("id").limit(1);
  const ready = !error && !isMissingTableError(error);
  tablesReadyCache = { value: ready, at: Date.now() };
  return ready;
}

export async function getBillingConnectionStatus(): Promise<BillingConnectionStatus> {
  if (!isSupabaseAdminConfigured()) {
    return { mode: "mock", reason: "unconfigured" };
  }
  const ready = await checkBillingTablesReady();
  if (!ready) {
    return { mode: "supabase", tablesReady: false, reason: "schema_missing" };
  }
  return { mode: "supabase", tablesReady: true };
}

export function shouldUseMockBilling(connection: BillingConnectionStatus): boolean {
  return connection.mode === "mock" && connection.reason === "unconfigured";
}

export function invalidateBillingTablesCache() {
  tablesReadyCache = null;
}
