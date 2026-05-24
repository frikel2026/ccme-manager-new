import { createAdminClient } from "@/lib/supabase/admin";
import { createFormality } from "./repository";
import { loadCatalogTypes } from "./catalog-db";

function periodKey(d = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export async function generateClientObligations(input: {
  clientId: string;
  profile?: { hasEmployees?: boolean; legalForm?: string; vatMonthly?: boolean };
  period?: string;
}): Promise<{ created: number; skipped: number }> {
  const admin = createAdminClient();
  const pk = input.period ?? periodKey();

  const { data: enabledRows } = await admin
    .from("client_obligations")
    .select("obligation_code")
    .eq("client_id", input.clientId)
    .eq("enabled", true);

  const enabledCodes = new Set(
    (enabledRows ?? []).map((r: { obligation_code: string }) => r.obligation_code)
  );

  const allCatalog = await loadCatalogTypes({ activeOnly: true });
  const catalog = allCatalog.filter((entry) => {
    const freq = entry.frequency ?? entry.periodicity ?? "";
    if (freq === "one_off") return false;
    if (enabledCodes.size > 0 && !enabledCodes.has(entry.code)) return false;
    if (entry.code.includes("cnss") || entry.code.includes("paie")) {
      if (!input.profile?.hasEmployees && enabledCodes.size === 0) return false;
    }
    return true;
  });

  let created = 0;
  let skipped = 0;

  for (const entry of catalog) {

    const { data: existing } = await admin
      .from("obligations")
      .select("id")
      .eq("client_id", input.clientId)
      .eq("obligation_code", entry.code)
      .eq("fiscal_period", pk)
      .not("status", "in", '("termine","annule","archive")')
      .limit(1);

    if (existing?.length) {
      skipped += 1;
      continue;
    }

    const due = new Date(`${pk}-01`);
    if (entry.due_day) due.setDate(Math.min(entry.due_day, 28));

    const freq = entry.frequency ?? entry.periodicity ?? "monthly";
    const res = await createFormality({
      obligation_code: entry.code,
      title: `${entry.label} — ${pk}`,
      subcategory_code: entry.subcategory_code,
      client_id: input.clientId,
      due_date: due.toISOString().slice(0, 10),
      fiscal_period: pk,
      frequency: freq,
      status: "a_preparer",
      priority: entry.default_priority ?? (freq === "monthly" ? "high" : "medium"),
      source: "auto_generate",
      required_documents: [],
    });
    if (res.id) created += 1;
    else skipped += 1;
  }
  return { created, skipped };
}
