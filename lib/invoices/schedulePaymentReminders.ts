import { DEFAULT_REMINDER_SCHEDULE, type ReminderScheduleStep } from "./types";

export function parseReminderSchedule(raw: unknown): ReminderScheduleStep[] {
  if (!raw) return DEFAULT_REMINDER_SCHEDULE;
  if (Array.isArray(raw)) {
    return raw.map((s) => ({
      key: String((s as ReminderScheduleStep).key),
      label: String((s as ReminderScheduleStep).label ?? ""),
      offsetDays: Number((s as ReminderScheduleStep).offsetDays ?? 0),
      enabled: (s as ReminderScheduleStep).enabled !== false,
    }));
  }
  return DEFAULT_REMINDER_SCHEDULE;
}

export function reminderDateForStep(dueDate: string, offsetDays: number): Date {
  const d = new Date(dueDate);
  d.setHours(9, 0, 0, 0);
  d.setDate(d.getDate() + offsetDays);
  return d;
}

export function computeNextReminderAt(
  dueDate: string,
  schedule: ReminderScheduleStep[],
  after?: Date
): string | null {
  const now = after ?? new Date();
  const enabled = schedule.filter((s) => s.enabled);
  const candidates = enabled
    .map((s) => reminderDateForStep(dueDate, s.offsetDays))
    .filter((d) => d > now)
    .sort((a, b) => a.getTime() - b.getTime());

  return candidates[0]?.toISOString() ?? null;
}

export function stepKeyForDate(dueDate: string, schedule: ReminderScheduleStep[], at: Date): string | null {
  const enabled = schedule.filter((s) => s.enabled);
  for (const step of enabled) {
    const stepDate = reminderDateForStep(dueDate, step.offsetDays);
    const sameDay =
      stepDate.getFullYear() === at.getFullYear() &&
      stepDate.getMonth() === at.getMonth() &&
      stepDate.getDate() === at.getDate();
    if (sameDay) return step.key;
  }
  return null;
}
