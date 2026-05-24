import type { TimesheetSession, TimerStatus } from "../types";

export function formatDuration(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function getElapsedSeconds(session: TimesheetSession): number {
  let total = session.accumulated_seconds;
  if (session.status === "running" && session.started_at) {
    const started = new Date(session.paused_at ?? session.started_at).getTime();
    total += Math.floor((Date.now() - started) / 1000);
  }
  return total;
}

export function hoursFromSeconds(seconds: number): number {
  return Math.round((seconds / 3600) * 100) / 100;
}

export function canStartTimer(existing?: TimesheetSession | null): boolean {
  return !existing || existing.status === "stopped";
}

export function nextTimerStatus(action: "start" | "pause" | "stop"): TimerStatus {
  if (action === "start") return "running";
  if (action === "pause") return "paused";
  return "stopped";
}

export type TimesheetCreatePayload = {
  staff_id: string;
  client_id?: string | null;
  dossier_id?: string | null;
  obligation_id?: string | null;
  mission_id?: string | null;
  procedure_code?: string | null;
  legal_formality_id?: string | null;
  worked_on?: string;
  hours: number;
  task_type?: string;
  time_category?: string;
  description?: string | null;
  billable?: boolean;
  is_timer_entry?: boolean;
  started_at?: string;
  ended_at?: string;
};
