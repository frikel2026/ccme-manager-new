import type { HrTaskPriority, HrTaskStatus } from "@/lib/hr/types";

export const HR_TASK_TYPES = [
  { value: "rh", label: "RH" },
  { value: "payroll", label: "Paie" },
  { value: "client", label: "Client" },
  { value: "fiscal", label: "Fiscal" },
  { value: "social", label: "Social" },
  { value: "legal", label: "Juridique" },
  { value: "admin", label: "Administratif" },
  { value: "internal", label: "Interne" },
] as const;

export type HrTaskType = (typeof HR_TASK_TYPES)[number]["value"];

export const HR_TASK_TYPE_LABELS: Record<string, string> = Object.fromEntries(
  HR_TASK_TYPES.map((t) => [t.value, t.label])
);

export const HR_PRIORITY_LABELS: Record<HrTaskPriority, string> = {
  low: "Basse",
  medium: "Moyenne",
  high: "Haute",
  urgent: "Urgente",
};

export const HR_STATUS_FILTER_OPTIONS: { value: HrTaskStatus | "all"; label: string }[] = [
  { value: "all", label: "Tous les statuts" },
  { value: "todo", label: "À faire" },
  { value: "in_progress", label: "En cours" },
  { value: "waiting_client", label: "En attente" },
  { value: "blocked", label: "Bloqué" },
  { value: "reviewed", label: "En revue" },
  { value: "completed", label: "Terminé" },
  { value: "cancelled", label: "Annulé" },
];

export const ACTIVE_TASK_STATUSES: HrTaskStatus[] = [
  "todo",
  "in_progress",
  "waiting_client",
  "blocked",
  "reviewed",
];
