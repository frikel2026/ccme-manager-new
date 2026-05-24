export type InvoiceSendMode = "manual" | "automatic" | "disabled";
export type PaymentReminderMode = "manual" | "automatic" | "disabled";
export type InvoiceSendAction = "save_only" | "send_later" | "send_now" | "auto_send";

export type ReminderScheduleStep = {
  key: string;
  label: string;
  offsetDays: number;
  enabled: boolean;
};

export const DEFAULT_REMINDER_SCHEDULE: ReminderScheduleStep[] = [
  { key: "before_7", label: "7 jours avant échéance", offsetDays: -7, enabled: true },
  { key: "due_day", label: "Jour de l'échéance", offsetDays: 0, enabled: true },
  { key: "after_7", label: "7 jours après échéance", offsetDays: 7, enabled: true },
  { key: "after_15", label: "15 jours après échéance", offsetDays: 15, enabled: true },
  { key: "after_30", label: "30 jours après échéance", offsetDays: 30, enabled: true },
];

export type InvoiceEmailLogType =
  | "invoice_send"
  | "payment_reminder"
  | "payment_receipt"
  | "payment_confirmation"
  | "failed_send"
  | "simulated_send";

export type InvoiceRecord = {
  id: string;
  number: string;
  client_id: number | null;
  issue_date: string;
  due_date: string | null;
  status: string;
  subtotal: number;
  vat_amount: number;
  total: number;
  paid_amount: number;
  balance_due?: number;
  pdf_url?: string | null;
  send_mode?: string | null;
  reminder_mode?: string | null;
  email_to?: string | null;
  email_cc?: string | null;
  payment_link?: string | null;
  payment_reference?: string | null;
  payment_method?: string | null;
  reminder_schedule?: ReminderScheduleStep[] | null;
  reminders_enabled?: boolean;
  next_reminder_at?: string | null;
  last_sent_at?: string | null;
  last_reminder_at?: string | null;
  receipt_sent_at?: string | null;
  clients?: { name?: string; raison_sociale?: string; billing_email?: string; email?: string } | null;
};
