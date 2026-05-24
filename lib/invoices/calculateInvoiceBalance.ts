import type { SupabaseClient } from "@supabase/supabase-js";

export function computeBalanceDue(total: number, paidAmount: number): number {
  return Math.max(0, Math.round((total - paidAmount) * 100) / 100);
}

export async function recalculateInvoiceBalance(
  admin: SupabaseClient,
  invoiceId: string
): Promise<{ paidAmount: number; balanceDue: number; status: string } | null> {
  const { data: payments } = await admin
    .from("billing_payments")
    .select("amount")
    .eq("invoice_id", invoiceId)
    .eq("status", "completed");

  const paidAmount = (payments ?? []).reduce((s, p) => s + Number(p.amount), 0);

  const { data: invoice } = await admin
    .from("invoices")
    .select("total, status, due_date")
    .eq("id", invoiceId)
    .single();

  if (!invoice) return null;

  const total = Number(invoice.total);
  const balanceDue = computeBalanceDue(total, paidAmount);
  let status = String(invoice.status);

  if (status !== "cancelled") {
    if (balanceDue <= 0 && paidAmount > 0) {
      status = "paid";
    } else if (paidAmount > 0 && balanceDue > 0) {
      status = "partially_paid";
    } else if (paidAmount === 0 && status === "paid") {
      status = "sent";
    } else if (
      paidAmount === 0 &&
      invoice.due_date &&
      new Date(String(invoice.due_date)) < new Date() &&
      ["sent", "reminded", "issued", "viewed"].includes(status)
    ) {
      status = "overdue";
    }
  }

  const updates: Record<string, unknown> = {
    paid_amount: paidAmount,
    balance_due: balanceDue,
    status,
    updated_at: new Date().toISOString(),
  };

  if (status === "paid") {
    updates.paid_at = new Date().toISOString();
    updates.next_reminder_at = null;
    updates.reminders_enabled = false;
  }

  await admin.from("invoices").update(updates).eq("id", invoiceId);

  return { paidAmount, balanceDue, status };
}
