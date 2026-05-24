import type {
  AiInsight,
  AttendanceRecord,
  HrNotification,
  HrTask,
  LeaveRequest,
  StaffMember,
  TeamDashboardStats,
  TimesheetEntry,
} from "./types";

export const MOCK_STAFF: StaffMember[] = [
  {
    id: "emp-1",
    first_name: "Sara",
    last_name: "Benali",
    email: "sara.benali@ccme.ma",
    role: "accountant",
    department: "Comptabilité",
    job_title: "Chef comptable",
    hourly_rate: 180,
    is_active: true,
    productivity_score: 92,
    attendance_score: 96,
  },
  {
    id: "emp-2",
    first_name: "Karim",
    last_name: "Alaoui",
    email: "karim.alaoui@ccme.ma",
    role: "accountant",
    department: "Fiscalité",
    job_title: "Expert fiscal",
    hourly_rate: 220,
    is_active: true,
    productivity_score: 88,
    attendance_score: 91,
  },
  {
    id: "emp-3",
    first_name: "Nadia",
    last_name: "Tazi",
    email: "nadia.tazi@ccme.ma",
    role: "assistant",
    department: "Juridique",
    job_title: "Assistante juridique",
    hourly_rate: 95,
    is_active: true,
    productivity_score: 78,
    attendance_score: 89,
  },
  {
    id: "emp-4",
    first_name: "Omar",
    last_name: "Idrissi",
    email: "omar.idrissi@ccme.ma",
    role: "manager",
    department: "Direction",
    job_title: "Manager cabinet",
    hourly_rate: 280,
    is_active: true,
    productivity_score: 95,
    attendance_score: 98,
  },
];

export const MOCK_DASHBOARD: TeamDashboardStats = {
  totalEmployees: 12,
  presentToday: 10,
  absentToday: 1,
  lateToday: 2,
  remoteToday: 3,
  activeDossiers: 148,
  tasksCompletedToday: 34,
  delayedObligations: 7,
  totalTrackedHours: 76.5,
  avgProductivityScore: 86,
};

export const MOCK_TASKS: HrTask[] = [
  {
    id: "t1",
    title: "TVA trimestrielle — Atlas SARL",
    status: "in_progress",
    priority: "urgent",
    assigned_to: "emp-1",
    assignee_name: "Sara Benali",
    dossier_id: "d1",
    due_date: "2026-05-22",
    created_at: new Date().toISOString(),
  },
  {
    id: "t2",
    title: "Bilan 2025 — Médina Holding",
    status: "waiting_client",
    priority: "high",
    assigned_to: "emp-2",
    assignee_name: "Karim Alaoui",
    due_date: "2026-05-28",
    created_at: new Date().toISOString(),
  },
  {
    id: "t3",
    title: "PV AG — Société Nova",
    status: "todo",
    priority: "medium",
    assigned_to: "emp-3",
    assignee_name: "Nadia Tazi",
    due_date: "2026-05-25",
    created_at: new Date().toISOString(),
  },
  {
    id: "t4",
    title: "Déclaration CNSS — GreenTech",
    status: "blocked",
    priority: "high",
    assigned_to: "emp-1",
    assignee_name: "Sara Benali",
    created_at: new Date().toISOString(),
  },
  {
    id: "t5",
    title: "Revue dossier client — Export Plus",
    status: "reviewed",
    priority: "medium",
    assigned_to: "emp-4",
    assignee_name: "Omar Idrissi",
    created_at: new Date().toISOString(),
  },
  {
    id: "t6",
    title: "Clôture mensuelle — Retail Maroc",
    status: "completed",
    priority: "low",
    assigned_to: "emp-2",
    assignee_name: "Karim Alaoui",
    created_at: new Date().toISOString(),
  },
];

export const MOCK_ATTENDANCE: AttendanceRecord[] = MOCK_STAFF.map((s, i) => ({
  id: `att-${i}`,
  staff_id: s.id,
  staff_name: `${s.first_name} ${s.last_name}`,
  attendance_date: new Date().toISOString().slice(0, 10),
  check_in_at: i === 2 ? null : "2026-05-20T08:45:00Z",
  check_out_at: null,
  status: i === 2 ? "absent" : i === 1 ? "late" : i === 3 ? "remote" : "present",
  is_late: i === 1,
  late_minutes: i === 1 ? 22 : 0,
  total_hours: i === 2 ? 0 : 4.5,
}));

export const MOCK_LEAVES: LeaveRequest[] = [
  {
    id: "lv1",
    staff_id: "emp-3",
    staff_name: "Nadia Tazi",
    leave_type: "annual",
    start_date: "2026-06-10",
    end_date: "2026-06-14",
    days_count: 5,
    status: "pending",
    reason: "Congés annuels",
  },
];

export const MOCK_NOTIFICATIONS: HrNotification[] = [
  {
    id: "n1",
    title: "Échéance TVA dans 48h",
    body: "3 dossiers nécessitent une validation manager.",
    notification_type: "deadline",
    severity: "high",
    is_read: false,
    created_at: new Date().toISOString(),
  },
  {
    id: "n2",
    title: "Retard pointage — Karim Alaoui",
    body: "Arrivée enregistrée à 09:07 (+22 min).",
    notification_type: "attendance",
    severity: "normal",
    is_read: false,
    created_at: new Date().toISOString(),
  },
];

export const MOCK_TIMESHEETS: TimesheetEntry[] = [
  {
    id: "ts1",
    staff_id: "emp-1",
    staff_name: "Sara Benali",
    dossier_id: "d1",
    worked_on: new Date().toISOString().slice(0, 10),
    hours: 3.5,
    time_category: "productive",
    billable: true,
    task_type: "tva",
  },
  {
    id: "ts2",
    staff_id: "emp-2",
    staff_name: "Karim Alaoui",
    worked_on: new Date().toISOString().slice(0, 10),
    hours: 2,
    time_category: "meeting",
    billable: false,
    task_type: "internal",
  },
];

export const MOCK_AI_INSIGHTS: AiInsight[] = [
  {
    id: "ai1",
    type: "overload",
    title: "Surcharge détectée — équipe comptabilité",
    description:
      "Sara Benali cumule 52h cette semaine sur 4 dossiers TVA. Redistribution recommandée vers Nadia Tazi.",
    severity: "high",
    actionLabel: "Voir planning",
  },
  {
    id: "ai2",
    type: "delay",
    title: "Risque retard déclarations",
    description: "7 obligations fiscales en retard. Prioriser Atlas SARL et GreenTech.",
    severity: "high",
  },
];

export const MOCK_HOURS_CHART = [
  { day: "Lun", hours: 68, billable: 52 },
  { day: "Mar", hours: 72, billable: 58 },
  { day: "Mer", hours: 76, billable: 61 },
  { day: "Jeu", hours: 71, billable: 55 },
  { day: "Ven", hours: 64, billable: 48 },
];

export const MOCK_PRODUCTIVITY_CHART = [
  { month: "Jan", score: 82 },
  { month: "Fév", score: 85 },
  { month: "Mar", score: 88 },
  { month: "Avr", score: 84 },
  { month: "Mai", score: 86 },
];
