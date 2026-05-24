import type { ReminderScheduleStep } from "@/lib/invoices/types";
import { DEFAULT_REMINDER_SCHEDULE } from "@/lib/invoices/types";

export type ClientSendPrefs = {
  invoice_send_mode: "manual" | "automatic" | "disabled";
  payment_reminder_mode: "manual" | "automatic" | "disabled";
  billing_email: string;
  billing_cc_email: string;
  preferred_invoice_channel: "email" | "whatsapp_future" | "email_and_whatsapp_future";
  default_payment_delay_days: number;
  allow_automatic_payment_reminders: boolean;
  payment_reminder_schedule: ReminderScheduleStep[];
};

export const EMPTY_CLIENT_SEND_PREFS: ClientSendPrefs = {
  invoice_send_mode: "manual",
  payment_reminder_mode: "manual",
  billing_email: "",
  billing_cc_email: "",
  preferred_invoice_channel: "email",
  default_payment_delay_days: 30,
  allow_automatic_payment_reminders: false,
  payment_reminder_schedule: DEFAULT_REMINDER_SCHEDULE,
};

export function validateClientSendPrefs(prefs: ClientSendPrefs): string | null {
  const needsEmail =
    prefs.invoice_send_mode === "automatic" || prefs.payment_reminder_mode === "automatic";
  if (needsEmail && !prefs.billing_email?.trim()) {
    return "Veuillez renseigner un e-mail de facturation pour activer l'envoi automatique.";
  }
  return null;
}

export function clientSendPrefsFromRow(row: Record<string, unknown> | null): ClientSendPrefs {
  if (!row) return { ...EMPTY_CLIENT_SEND_PREFS };
  return {
    invoice_send_mode: (row.invoice_send_mode as ClientSendPrefs["invoice_send_mode"]) || "manual",
    payment_reminder_mode:
      (row.payment_reminder_mode as ClientSendPrefs["payment_reminder_mode"]) || "manual",
    billing_email: String(row.billing_email ?? ""),
    billing_cc_email: String(row.billing_cc_email ?? ""),
    preferred_invoice_channel:
      (row.preferred_invoice_channel as ClientSendPrefs["preferred_invoice_channel"]) || "email",
    default_payment_delay_days: Number(row.default_payment_delay_days ?? 30),
    allow_automatic_payment_reminders: Boolean(row.allow_automatic_payment_reminders),
    payment_reminder_schedule: Array.isArray(row.payment_reminder_schedule)
      ? (row.payment_reminder_schedule as ReminderScheduleStep[])
      : DEFAULT_REMINDER_SCHEDULE,
  };
}

export function clientSendPrefsPayload(prefs: ClientSendPrefs): Record<string, unknown> {
  return {
    invoice_send_mode: prefs.invoice_send_mode,
    payment_reminder_mode: prefs.payment_reminder_mode,
    billing_email: prefs.billing_email?.trim() || null,
    billing_cc_email: prefs.billing_cc_email?.trim() || null,
    preferred_invoice_channel: prefs.preferred_invoice_channel,
    default_payment_delay_days: prefs.default_payment_delay_days,
    allow_automatic_payment_reminders: prefs.allow_automatic_payment_reminders,
    payment_reminder_schedule: prefs.payment_reminder_schedule,
  };
}
