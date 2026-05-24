import { computeNextReminderAt } from "./schedulePaymentReminders";
import type { ReminderScheduleStep } from "./types";

export function buildInvoiceSendFields(body: Record<string, unknown>, dueDate: string) {
  const reminderSchedule = body.reminder_schedule as ReminderScheduleStep[] | undefined;
  const reminderMode = body.reminder_mode ?? "manual";
  const remindersEnabled =
    body.reminders_enabled !== undefined
      ? Boolean(body.reminders_enabled)
      : reminderMode === "automatic";

  let nextReminderAt: string | null = null;
  if (remindersEnabled && dueDate && reminderSchedule) {
    nextReminderAt = computeNextReminderAt(dueDate, reminderSchedule);
  }

  let autoSendAt: string | null = null;
  if (body.auto_send_at) {
    autoSendAt = new Date(String(body.auto_send_at)).toISOString();
  } else if (body.send_mode === "automatic" || body.send_action === "auto_send") {
    autoSendAt = new Date().toISOString();
  }

  return {
    send_mode: body.send_mode ?? "manual",
    send_action: body.send_action ?? null,
    reminder_mode: reminderMode,
    email_to: body.email_to ?? null,
    email_cc: body.email_cc ?? null,
    auto_send_at: autoSendAt,
    reminders_enabled: remindersEnabled,
    reminder_schedule: reminderSchedule ?? null,
    next_reminder_at: nextReminderAt,
    balance_due: body.total != null ? Number(body.total) : undefined,
  };
}
