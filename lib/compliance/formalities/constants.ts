import { KANBAN_STATUSES, STATUS_LABELS, PRIORITY_LABELS, CATEGORY_LABELS } from "../constants";
import { COMPLIANCE_CATEGORIES, OBLIGATION_STATUSES } from "../types";
import type { ComplianceCategory, ObligationStatus } from "../types";

export const FORMALITIES_STATUS_FILTER = [
  { value: "all", label: "Tous statuts" },
  ...KANBAN_STATUSES.map((s) => ({ value: s, label: STATUS_LABELS[s] })),
  { value: "annule", label: STATUS_LABELS.annule },
  { value: "rejete", label: STATUS_LABELS.rejete },
];

export const FORMALITIES_PRIORITY_FILTER = [
  { value: "", label: "Toutes priorités" },
  ...(["low", "medium", "high", "urgent", "critical"] as const).map((p) => ({
    value: p,
    label: PRIORITY_LABELS[p],
  })),
];

export const FORMALITIES_PERIOD_FILTER = [
  { value: "all", label: "Toutes périodes" },
  { value: "month", label: "Mois en cours" },
  { value: "quarter", label: "Trimestre en cours" },
  { value: "year", label: "Année en cours" },
] as const;

export const FORMALITIES_CATEGORY_FILTER: { value: ComplianceCategory | ""; label: string }[] = [
  { value: "", label: "Toutes catégories" },
  ...COMPLIANCE_CATEGORIES.map((c) => ({
    value: c,
    label: CATEGORY_LABELS[c],
  })),
];

export { KANBAN_STATUSES, STATUS_LABELS, PRIORITY_LABELS, OBLIGATION_STATUSES };
export type { ObligationStatus };
