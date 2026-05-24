import type { SupabaseClient } from "@supabase/supabase-js";

const OBLIGATION_TERMINAL = "termine,paye,annule,archive";

export type ExecutiveAlertsBreakdown = {
  total: number;
  overdueObligations: number;
  dueSoonObligations: number;
  unpaidInvoices: number;
  missingDocuments: number;
  blockedFormalities: number;
  rejectedPayments: number;
};

function dateBounds() {
  const now = new Date();
  const today = now.toISOString().slice(0, 10);
  const weekEnd = new Date(now.getTime() + 7 * 86400000).toISOString().slice(0, 10);
  return { today, weekEnd };
}

type CountResult = { count: number | null; error: { message: string } | null };

async function safeCount(run: () => PromiseLike<CountResult>): Promise<number> {
  try {
    const { count, error } = await run();
    if (error) return 0;
    return count ?? 0;
  } catch {
    return 0;
  }
}

/**
 * Aggregates cabinet-wide alert counts for the executive dashboard.
 */
export async function computeExecutiveAlerts(
  admin: SupabaseClient
): Promise<ExecutiveAlertsBreakdown> {
  const { today, weekEnd } = dateBounds();

  const [
    overdueObligations,
    dueSoonObligations,
    unpaidInvoices,
    missingDocuments,
    blockedFormalities,
    rejectedCheques,
    rejectedPayments,
  ] = await Promise.all([
    safeCount(() =>
      admin
        .from("obligations")
        .select("id", { count: "exact", head: true })
        .or(`status.eq.en_retard,and(due_date.lt.${today},status.not.in.(${OBLIGATION_TERMINAL}))`)
    ),
    safeCount(() =>
      admin
        .from("obligations")
        .select("id", { count: "exact", head: true })
        .gte("due_date", today)
        .lte("due_date", weekEnd)
        .not("status", "in", `(${OBLIGATION_TERMINAL})`)
    ),
    safeCount(() =>
      admin
        .from("invoices")
        .select("id", { count: "exact", head: true })
        .not("status", "in", "(paid,cancelled)")
        .neq("document_type", "credit_note")
    ),
    safeCount(() =>
      admin
        .from("obligations")
        .select("id", { count: "exact", head: true })
        .eq("status", "documents_manquants")
    ),
    safeCount(() =>
      admin
        .from("obligations")
        .select("id", { count: "exact", head: true })
        .eq("status", "bloque")
    ),
    safeCount(() =>
      admin
        .from("billing_cheques_lcn")
        .select("id", { count: "exact", head: true })
        .eq("status", "rejected")
    ),
    safeCount(() =>
      admin
        .from("billing_payments")
        .select("id", { count: "exact", head: true })
        .eq("status", "rejected")
    ),
  ]);

  const rejectedTotal = rejectedCheques + rejectedPayments;

  const total =
    overdueObligations +
    dueSoonObligations +
    unpaidInvoices +
    missingDocuments +
    blockedFormalities +
    rejectedTotal;

  return {
    total,
    overdueObligations,
    dueSoonObligations,
    unpaidInvoices,
    missingDocuments,
    blockedFormalities,
    rejectedPayments: rejectedTotal,
  };
}
