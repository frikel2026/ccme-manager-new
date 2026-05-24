/** HR & Productivity Center — shared types */

export const HR_TASK_STATUSES = [
  "todo",
  "in_progress",
  "waiting_client",
  "blocked",
  "reviewed",
  "completed",
  "cancelled",
  "archived",
] as const;

export type HrTaskStatus = (typeof HR_TASK_STATUSES)[number];

export const HR_TASK_PRIORITIES = ["low", "medium", "high", "urgent"] as const;
export type HrTaskPriority = (typeof HR_TASK_PRIORITIES)[number];

export const TIME_CATEGORIES = [
  "productive",
  "non_productive",
  "meeting",
  "waiting",
  "rework",
  "internal",
] as const;

export type TimeCategory = (typeof TIME_CATEGORIES)[number];

export const ATTENDANCE_STATUSES = [
  "present",
  "late",
  "absent",
  "remote",
  "half_day",
  "on_leave",
] as const;

export type AttendanceStatus = (typeof ATTENDANCE_STATUSES)[number];

export const LEAVE_TYPES = [
  "annual",
  "sick",
  "remote",
  "unpaid",
  "maternity",
  "other",
] as const;

export type LeaveType = (typeof LEAVE_TYPES)[number];

export const LEAVE_STATUSES = ["pending", "approved", "rejected", "cancelled"] as const;
export type LeaveStatus = (typeof LEAVE_STATUSES)[number];

export const TIMER_STATUSES = ["running", "paused", "stopped"] as const;
export type TimerStatus = (typeof TIMER_STATUSES)[number];

export type StaffMember = {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  role: string;
  department?: string | null;
  job_title?: string | null;
  phone?: string | null;
  hire_date?: string | null;
  hourly_rate?: number | null;
  is_active: boolean;
  productivity_score?: number | null;
  attendance_score?: number | null;
  cnss_number?: string | null;
  cin_number?: string | null;
  salary_base?: number | null;
  address?: string | null;
  emergency_contact?: string | null;
};

/** Affiche un score calculé ou « Non calculé » — jamais de valeur inventée. */
export function formatHrScore(score?: number | null): string {
  if (score == null || Number.isNaN(score)) return "Non calculé";
  return `${Math.round(score)}%`;
}

export type TeamDashboardStats = {
  totalEmployees: number;
  presentToday: number;
  absentToday: number;
  lateToday: number;
  remoteToday: number;
  activeDossiers: number;
  tasksCompletedToday: number;
  delayedObligations: number;
  totalTrackedHours: number;
  avgProductivityScore: number;
};

export type TimesheetEntry = {
  id: string;
  staff_id: string;
  client_id?: string | null;
  dossier_id?: string | null;
  obligation_id?: string | null;
  mission_id?: string | null;
  worked_on: string;
  hours: number;
  task_type?: string;
  time_category: TimeCategory;
  description?: string | null;
  billable: boolean;
  staff_name?: string;
};

export type TimesheetSession = {
  id: string;
  staff_id: string;
  status: TimerStatus;
  started_at: string;
  paused_at?: string | null;
  accumulated_seconds: number;
  client_id?: string | null;
  dossier_id?: string | null;
  obligation_id?: string | null;
  mission_id?: string | null;
  task_type?: string;
  time_category: TimeCategory;
  description?: string | null;
  billable: boolean;
};

export type HrTask = {
  id: string;
  title: string;
  description?: string | null | undefined;
  status: HrTaskStatus;
  priority: HrTaskPriority;
  assigned_to?: string | null;
  assignee_name?: string;
  dossier_id?: string | null;
  client_id?: string | null;
  due_date?: string | null;
  mission_id?: string | null;
  created_at: string;
};

export type AttendanceRecord = {
  id: string;
  staff_id: string;
  staff_name?: string;
  attendance_date: string;
  check_in_at?: string | null;
  check_out_at?: string | null;
  status: AttendanceStatus;
  is_late: boolean;
  late_minutes: number;
  total_hours?: number | null;
};

export type LeaveRequest = {
  id: string;
  staff_id: string;
  staff_name?: string;
  leave_type: LeaveType;
  start_date: string;
  end_date: string;
  days_count: number;
  status: LeaveStatus;
  reason?: string | null;
};

export type HrNotification = {
  id: string;
  title: string;
  body?: string | null;
  notification_type: string;
  severity: string;
  is_read: boolean;
  created_at: string;
};

export type AiInsight = {
  id: string;
  type: "overload" | "delay" | "redistribution" | "anomaly" | "process" | "summary";
  title: string;
  description: string;
  severity: "low" | "medium" | "high";
  actionLabel?: string;
};

export type ProductivityMetrics = {
  staffId: string;
  staffName: string;
  tasksCompleted: number;
  totalHours: number;
  billableHours: number;
  efficiencyScore: number;
  delays: number;
  attendanceScore: number;
  profitabilityScore: number;
};
