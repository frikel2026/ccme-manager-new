import type { TacheHeuresInsertInput } from "./tache-heures-repository";

/** Convertit un payload API timesheet/chrono vers tache_heures (sans colonnes timesheets). */
export function apiBodyToTacheHeuresInput(
  body: Record<string, unknown>,
  staffId: string
): TacheHeuresInsertInput {
  const durationMinutes =
    body.duration_minutes != null
      ? Number(body.duration_minutes)
      : body.hours != null
        ? Math.round(Number(body.hours) * 60)
        : 0;
  const hours =
    body.hours != null ? Number(body.hours) : Math.round((durationMinutes / 60) * 100) / 100;

  return {
    staffId,
    clientId: body.client_id != null ? String(body.client_id) : null,
    dossierId: (body.dossier_id as string) ?? null,
    obligationId: (body.obligation_id as string) ?? null,
    formalityId: (body.formality_id as string) ?? (body.obligation_id as string) ?? null,
    fiscalObligationId: (body.fiscal_obligation_id as string) ?? null,
    obligationCode: (body.obligation_code as string) ?? null,
    obligationLabel: (body.obligation_label as string) ?? null,
    obligationCategory: (body.obligation_category as string) ?? null,
    missionId: (body.mission_id as string) ?? null,
    taskId: (body.task_id as string) ?? null,
    categoryCode: (body.category_code as string) ?? "comptabilite",
    subcategory: (body.subcategory as string) ?? null,
    description: (body.description as string) ?? null,
    workedOn: (body.worked_on as string) ?? new Date().toISOString().slice(0, 10),
    hours,
    durationMinutes,
    isBillable: Boolean(body.is_billable ?? body.billable ?? true),
    startTime: (body.start_time as string) ?? (body.started_at as string) ?? null,
    endTime: (body.end_time as string) ?? (body.ended_at as string) ?? null,
    mode: body.is_timer_entry ? "chrono" : "manuel",
  };
}
