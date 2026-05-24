import type { SupabaseClient } from "@supabase/supabase-js";
import { sendInvoiceEmail } from "@/lib/email/sendInvoiceEmail";
import { sendPaymentReminderEmail } from "@/lib/email/sendPaymentReminderEmail";
import { loadInvoiceFull } from "./invoice-context";
import { parseReminderSchedule, stepKeyForDate } from "./schedulePaymentReminders";

export async function processAutomaticInvoiceSending(
  admin: SupabaseClient,
  baseUrl: string
): Promise<{ processed: number; errors: string[] }> {
  const now = new Date().toISOString();
  const { data: rows } = await admin
    .from("invoices")
    .select("id")
    .in("send_mode", ["automatic"])
    .lte("auto_send_at", now)
    .neq("status", "paid")
    .neq("status", "cancelled")
    .is("last_sent_at", null)
    .limit(50);

  const errors: string[] = [];
  let processed = 0;

  for (const row of rows ?? []) {
    const invoice = await loadInvoiceFull(admin, String(row.id));
    if (!invoice?.email_to && !invoice?.clients?.billing_email) {
      errors.push(`${row.id}: e-mail manquant`);
      continue;
    }
    const result = await sendInvoiceEmail(admin, invoice, { baseUrl, mode: "automatic" });
    if (result.ok) processed++;
    else errors.push(`${row.id}: ${result.error}`);
  }

  return { processed, errors };
}

export async function processAutomaticPaymentReminders(
  admin: SupabaseClient
): Promise<{ processed: number; errors: string[] }> {
  const now = new Date().toISOString();
  const { data: rows } = await admin
    .from("invoices")
    .select("id")
    .eq("reminder_mode", "automatic")
    .eq("reminders_enabled", true)
    .lte("next_reminder_at", now)
    .gt("balance_due", 0)
    .neq("status", "paid")
    .neq("status", "cancelled")
    .limit(50);

  const errors: string[] = [];
  let processed = 0;

  for (const row of rows ?? []) {
    const invoice = await loadInvoiceFull(admin, String(row.id));
    if (!invoice || !invoice.due_date) continue;

    const schedule = parseReminderSchedule(invoice.reminder_schedule);
    const stepKey = stepKeyForDate(String(invoice.due_date), schedule, new Date());

    if (stepKey) {
      const { data: prior } = await admin
        .from("invoice_email_logs")
        .select("id")
        .eq("invoice_id", invoice.id)
        .eq("type", "payment_reminder")
        .ilike("body_snapshot", `%step:${stepKey}%`)
        .limit(1);
      if (prior && prior.length > 0) continue;
    }

    const result = await sendPaymentReminderEmail(admin, invoice, {
      mode: "automatic",
      stepKey,
    });
    if (result.ok) processed++;
    else errors.push(`${row.id}: ${result.error}`);
  }

  return { processed, errors };
}
