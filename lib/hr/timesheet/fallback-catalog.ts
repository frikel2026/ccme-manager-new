import type { TimesheetContextOption } from "./types";

/** IDs alignés sur supabase/044_timesheet_missions_tasks.sql */
export const FALLBACK_MISSIONS: TimesheetContextOption[] = [
  { id: "a1000001-0001-4001-8001-000000000001", label: "Tenue comptable" },
  { id: "a1000001-0001-4001-8001-000000000002", label: "Déclaration TVA" },
  { id: "a1000001-0001-4001-8001-000000000003", label: "Déclaration CNSS" },
  { id: "a1000001-0001-4001-8001-000000000004", label: "Bilan annuel" },
  { id: "std-mission-facturation", label: "Facturation" },
  { id: "a1000001-0001-4001-8001-000000000005", label: "Acte juridique" },
  { id: "a1000001-0001-4001-8001-000000000006", label: "Formalité administrative" },
  { id: "a1000001-0001-4001-8001-000000000007", label: "Modification statutaire" },
  { id: "a1000001-0001-4001-8001-000000000008", label: "Réclamation fiscale" },
  { id: "a1000001-0001-4001-8001-000000000009", label: "Office des Changes" },
  { id: "a1000001-0001-4001-8001-000000000010", label: "Conseil fiscal" },
  { id: "a1000001-0001-4001-8001-000000000011", label: "Suivi client" },
];

export const FALLBACK_TASKS_GENERIC: TimesheetContextOption[] = [
  { id: "std-task-collecte", label: "Collecte documents" },
  { id: "std-task-analyse", label: "Analyse" },
  { id: "std-task-saisie", label: "Saisie" },
  { id: "std-task-preparation", label: "Préparation" },
  { id: "std-task-controle", label: "Contrôle" },
  { id: "std-task-validation", label: "Validation" },
  { id: "std-task-depot", label: "Dépôt" },
  { id: "std-task-paiement", label: "Suivi paiement" },
  { id: "std-task-classement", label: "Classement" },
  { id: "std-task-envoi", label: "Envoi au client" },
];

/** Tâches catalogue par mission seed (044) */
export const FALLBACK_TASKS_BY_MISSION: Record<string, TimesheetContextOption[]> = {
  "a1000001-0001-4001-8001-000000000001": [
    { id: "std-t1-collecte", label: "Collecte documents" },
    { id: "std-t1-analyse", label: "Analyse" },
    { id: "std-t1-saisie", label: "Saisie" },
    { id: "std-t1-controle", label: "Contrôle" },
    { id: "std-t1-validation", label: "Validation" },
  ],
  "a1000001-0001-4001-8001-000000000002": [
    { id: "std-t2-prep", label: "Préparation" },
    { id: "std-t2-controle", label: "Contrôle" },
    { id: "std-t2-depot", label: "Dépôt" },
    { id: "std-t2-paiement", label: "Suivi paiement" },
  ],
};

export function mergeWithFallbackMissions(items: TimesheetContextOption[]): TimesheetContextOption[] {
  if (items.length > 0) return items;
  return [...FALLBACK_MISSIONS];
}

export function mergeWithFallbackTasks(
  missionId: string,
  items: TimesheetContextOption[]
): TimesheetContextOption[] {
  if (items.length > 0) return items;
  return FALLBACK_TASKS_BY_MISSION[missionId] ?? [...FALLBACK_TASKS_GENERIC];
}
