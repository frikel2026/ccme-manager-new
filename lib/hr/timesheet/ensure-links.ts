import type { SupabaseClient } from "@supabase/supabase-js";
import { parseClientIdForDb, sanitizeTimesheetLinkId } from "./db-helpers";
import { parseTimesheetObligationId } from "./obligation-selection";

export type ResolvedSessionLinks = {
  client_id: number | string | null;
  dossier_id: string | null;
  obligation_id: string | null;
  formality_id: string | null;
  obligation_code: string | null;
  obligation_label: string | null;
  obligation_category: string | null;
  mission_id: string | null;
  mission_label: string | null;
  task_id: string | null;
  task_label: string | null;
  warnings: string[];
};

export type SessionLinkValidationError = {
  ok: false;
  message: string;
  debug: Record<string, unknown>;
};

export type SessionLinkValidationResult =
  | { ok: true; fields: ResolvedSessionLinks }
  | SessionLinkValidationError;

export function isCatalogStubId(id: string): boolean {
  return id.startsWith("std-");
}

function isUuid(id: string): boolean {
  return /^[0-9a-f-]{36}$/i.test(id.trim());
}

/** Vérifie qu'une mission existe dans timesheet_missions (référentiel chronomètre). */
export async function ensureTimesheetMissionExists(
  admin: SupabaseClient,
  missionId: string | null | undefined
): Promise<{ missionId: string | null; missionLabel: string | null }> {
  if (!missionId?.trim() || isCatalogStubId(missionId)) {
    return { missionId: null, missionLabel: null };
  }

  const trimmed = missionId.trim();
  if (!isUuid(trimmed)) {
    return { missionId: null, missionLabel: null };
  }

  const { data } = await admin
    .from("timesheet_missions")
    .select("id, title")
    .eq("id", trimmed)
    .eq("active", true)
    .maybeSingle();

  if (data) {
    return { missionId: String(data.id), missionLabel: String(data.title ?? "") };
  }

  return { missionId: null, missionLabel: null };
}

async function findTimesheetTaskByLabel(
  admin: SupabaseClient,
  missionId: string,
  taskLabel: string
): Promise<{ taskId: string | null; taskLabel: string | null }> {
  const label = taskLabel.trim();
  if (!label) return { taskId: null, taskLabel: null };

  const { data } = await admin
    .from("timesheet_tasks")
    .select("id, title")
    .eq("mission_id", missionId)
    .eq("active", true)
    .ilike("title", label)
    .maybeSingle();

  if (data) {
    return { taskId: String(data.id), taskLabel: String(data.title ?? label) };
  }

  return { taskId: null, taskLabel: null };
}

async function createTimesheetTask(
  admin: SupabaseClient,
  missionId: string,
  taskLabel: string
): Promise<{ taskId: string | null; taskLabel: string | null }> {
  const title = taskLabel.trim();
  if (!title) return { taskId: null, taskLabel: null };

  const { data, error } = await admin
    .from("timesheet_tasks")
    .insert({ mission_id: missionId, title, sort_order: 999, active: true })
    .select("id, title")
    .single();

  if (error || !data) {
    console.error("[ensureTimesheetTaskExists] create failed:", error?.message);
    return { taskId: null, taskLabel: null };
  }

  return { taskId: String(data.id), taskLabel: String(data.title ?? title) };
}

export type EnsureTaskOptions = {
  taskLabel?: string | null;
  /** Crée la tâche dans timesheet_tasks si label + mission valides */
  createIfMissing?: boolean;
};

/** Vérifie / résout / crée une tâche dans timesheet_tasks. */
export async function ensureTimesheetTaskExists(
  admin: SupabaseClient,
  taskId: string | null | undefined,
  missionId?: string | null,
  opts?: EnsureTaskOptions
): Promise<{ taskId: string | null; taskLabel: string | null }> {
  const taskLabel = opts?.taskLabel?.trim() ?? "";

  if (taskId?.trim() && !isCatalogStubId(taskId) && isUuid(taskId.trim())) {
    let query = admin
      .from("timesheet_tasks")
      .select("id, title, mission_id")
      .eq("id", taskId.trim())
      .eq("active", true);

    if (missionId) {
      query = query.eq("mission_id", missionId);
    }

    const { data } = await query.maybeSingle();
    if (data) {
      return { taskId: String(data.id), taskLabel: String(data.title ?? "") };
    }

    const { data: anyMission } = await admin
      .from("timesheet_tasks")
      .select("id, title")
      .eq("id", taskId.trim())
      .eq("active", true)
      .maybeSingle();

    if (anyMission) {
      return { taskId: String(anyMission.id), taskLabel: String(anyMission.title ?? "") };
    }
  }

  if (missionId && taskLabel) {
    const byLabel = await findTimesheetTaskByLabel(admin, missionId, taskLabel);
    if (byLabel.taskId) return byLabel;

    if (opts?.createIfMissing) {
      return createTimesheetTask(admin, missionId, taskLabel);
    }
  }

  if (taskId?.trim() && isCatalogStubId(taskId)) {
    return { taskId: null, taskLabel: taskLabel || null };
  }

  return { taskId: null, taskLabel: taskLabel || null };
}

/** Dernière barrière avant insert/update — remplace les IDs invalides par null. */
export async function coerceSessionLinkFields(
  admin: SupabaseClient,
  fields: ResolvedSessionLinks,
  opts: { createTaskIfMissing?: boolean; strict?: boolean }
): Promise<
  | { ok: true; fields: ResolvedSessionLinks }
  | SessionLinkValidationError
> {
  const warnings = [...fields.warnings];
  const mission = await ensureTimesheetMissionExists(admin, fields.mission_id);

  if (fields.mission_id && !mission.missionId) {
    if (opts.strict) {
      return {
        ok: false,
        message: `Mission introuvable (id: ${fields.mission_id}).`,
        debug: { mission_id: fields.mission_id, task_id: fields.task_id },
      };
    }
    warnings.push("Mission invalide ignorée");
  }

  const task = await ensureTimesheetTaskExists(admin, fields.task_id, mission.missionId, {
    taskLabel: fields.task_label,
    createIfMissing: opts.createTaskIfMissing,
  });

  if (fields.task_id && !task.taskId) {
    if (opts.strict && fields.task_label && mission.missionId) {
      return {
        ok: false,
        message: `Tâche introuvable et impossible à créer (id: ${fields.task_id}, label: ${fields.task_label}).`,
        debug: {
          mission_id: fields.mission_id,
          task_id: fields.task_id,
          task_label: fields.task_label,
        },
      };
    }
    if (opts.strict && fields.task_id && isUuid(String(fields.task_id))) {
      return {
        ok: false,
        message: `Tâche introuvable en base (id: ${fields.task_id}). Resélectionnez la tâche dans la liste.`,
        debug: {
          mission_id: fields.mission_id,
          task_id: fields.task_id,
          task_label: fields.task_label,
        },
      };
    }
    warnings.push("Tâche invalide ignorée — session sans task_id");
  }

  return {
    ok: true,
    fields: {
      ...fields,
      mission_id: mission.missionId,
      mission_label: fields.mission_label ?? mission.missionLabel,
      task_id: task.taskId,
      task_label: fields.task_label ?? task.taskLabel,
      warnings,
    },
  };
}

/**
 * Résout et valide les liens mission/tâche/client avant insert timesheet_sessions.
 * task_id et mission_id sont optionnels ; si fournis, ils doivent exister en base.
 */
export async function resolveAndValidateSessionLinks(
  admin: SupabaseClient,
  body: Record<string, unknown>
): Promise<SessionLinkValidationResult> {
  const warnings: string[] = [];
  const rawTaskId = (body.task_id as string) || null;
  const rawMissionId = (body.mission_id as string) || null;
  const rawTaskLabel = typeof body.task_label === "string" ? body.task_label.trim() : "";
  const rawObl = (body.obligation_id ?? body.formality_id) as string | null;
  const obl = parseTimesheetObligationId(rawObl, {
    label: typeof body.obligation_label === "string" ? body.obligation_label : undefined,
    category: typeof body.obligation_category === "string" ? body.obligation_category : undefined,
    catalogCode: typeof body.obligation_code === "string" ? body.obligation_code : undefined,
  });

  const debug: Record<string, unknown> = {
    staff_id: body.staff_id ?? null,
    client_id: body.client_id ?? null,
    dossier_id: body.dossier_id ?? null,
    mission_id: rawMissionId,
    task_id: rawTaskId,
    task_label: rawTaskLabel || null,
    obligation_id: rawObl,
    obligation_label: body.obligation_label ?? null,
  };

  const mission = await ensureTimesheetMissionExists(admin, rawMissionId);
  if (rawMissionId && !mission.missionId) {
    return {
      ok: false,
      message: `Mission introuvable en base (id: ${rawMissionId}). Sélectionnez une mission du référentiel timesheet.`,
      debug,
    };
  }

  const task = await ensureTimesheetTaskExists(admin, rawTaskId, mission.missionId, {
    taskLabel: rawTaskLabel,
    createIfMissing: Boolean(rawTaskLabel && mission.missionId),
  });

  if (rawTaskId && isCatalogStubId(rawTaskId)) {
    warnings.push("Identifiant tâche catalogue local ignoré (std-*)");
  }

  if (rawTaskId && !task.taskId && isUuid(rawTaskId)) {
    return {
      ok: false,
      message: `Tâche introuvable en base (id: ${rawTaskId}). Resélectionnez la tâche dans la liste.`,
      debug: { ...debug, mission_id_resolved: mission.missionId },
    };
  }

  if (rawTaskLabel && mission.missionId && !task.taskId) {
    return {
      ok: false,
      message: `Impossible de résoudre la tâche « ${rawTaskLabel} » pour cette mission.`,
      debug,
    };
  }

  const dossierId = sanitizeTimesheetLinkId(body.dossier_id as string);
  if (dossierId) {
    const { data: dossier } = await admin.from("dossiers").select("id").eq("id", dossierId).maybeSingle();
    if (!dossier) {
      warnings.push("Dossier introuvable — enregistrement sans dossier");
    }
  }

  const baseFields: ResolvedSessionLinks = {
    client_id: parseClientIdForDb(body.client_id as string | number | null | undefined),
    dossier_id: dossierId,
    obligation_id: sanitizeTimesheetLinkId(obl.obligationId),
    formality_id: sanitizeTimesheetLinkId(obl.formalityId),
    obligation_code:
      (typeof body.obligation_code === "string" ? body.obligation_code : null) ?? obl.catalogCode,
    obligation_label:
      (typeof body.obligation_label === "string" ? body.obligation_label.trim() : "") ||
      obl.obligationLabel ||
      null,
    obligation_category:
      (typeof body.obligation_category === "string" ? body.obligation_category.trim() : "") ||
      obl.obligationCategory ||
      null,
    mission_id: mission.missionId,
    mission_label:
      (typeof body.mission_label === "string" ? body.mission_label : null) ?? mission.missionLabel,
    task_id: task.taskId,
    task_label: rawTaskLabel || task.taskLabel,
    warnings,
  };

  return coerceSessionLinkFields(admin, baseFields, {
    createTaskIfMissing: Boolean(rawTaskLabel && mission.missionId),
    strict: false,
  });
}

export function logSessionLinkDebug(
  action: string,
  body: Record<string, unknown>,
  extra?: Record<string, unknown>
) {
  console.error("[timesheet-session]", action, {
    staff_id: body.staff_id,
    client_id: body.client_id,
    mission_id: body.mission_id,
    task_id: body.task_id,
    task_label: body.task_label,
    obligation_id: body.obligation_id ?? body.formality_id,
    ...extra,
  });
}
