import { createAdminClient, isSupabaseAdminConfigured } from "@/lib/supabase/admin";
import { parseClientIdForDb } from "./db-helpers";
import { sanitizeTimesheetLinkId } from "./db-helpers";
import { ensureTimesheetMissionExists, ensureTimesheetTaskExists } from "./ensure-links";
import { parseTimesheetObligationId } from "./obligation-selection";
import { staffFullName } from "@/lib/auth/staff-roles";
import { getCategoryByCode } from "./categories";
import { listTacheHeuresEntries } from "./tache-heures-repository";
import type {
  BillingStatus,
  TimesheetEntryRow,
  ValidationStatus,
} from "./types";

const OBLIGATION_TERMINAL = ["termine", "paye", "annule", "archive"];

function staffName(
  joined: { first_name: string; last_name: string } | { first_name: string; last_name: string }[] | null | undefined
): string | undefined {
  if (!joined) return undefined;
  const sp = Array.isArray(joined) ? joined[0] : joined;
  if (!sp) return undefined;
  return staffFullName(sp.first_name, sp.last_name);
}

function clientLabel(c: { raison_sociale?: string; name?: string } | null): string | undefined {
  if (!c) return undefined;
  return c.raison_sociale || c.name;
}

export function hoursToMinutes(hours: number): number {
  return Math.round(hours * 60);
}

export function minutesToHours(minutes: number): number {
  return Math.round((minutes / 60) * 100) / 100;
}

export async function resolveHourlyRate(staffId: string): Promise<number | null> {
  if (!isSupabaseAdminConfigured()) return null;
  const admin = createAdminClient();
  const { data } = await admin.from("staff_profiles").select("hourly_rate").eq("id", staffId).maybeSingle();
  return data?.hourly_rate != null ? Number(data.hourly_rate) : null;
}

export function computeBillableAmount(
  minutes: number,
  hourlyRate: number | null,
  isBillable: boolean
): number | null {
  if (!isBillable || !hourlyRate || minutes <= 0) return null;
  return Math.round((minutes / 60) * hourlyRate * 100) / 100;
}

type TimesheetRelationMaps = {
  staff: Map<string, Record<string, unknown>>;
  clients: Map<string, Record<string, unknown>>;
  dossiers: Map<string, Record<string, unknown>>;
  obligations: Map<string, Record<string, unknown>>;
  missions: Map<string, Record<string, unknown>>;
  tasks: Map<string, Record<string, unknown>>;
};

async function loadRelationMaps(
  admin: ReturnType<typeof createAdminClient>,
  rows: Record<string, unknown>[]
): Promise<TimesheetRelationMaps> {
  const staffIds = [...new Set(rows.map((r) => r.staff_id).filter(Boolean))] as string[];
  const clientIds = [
    ...new Set(rows.map((r) => r.client_id).filter((id) => id != null && id !== "")),
  ] as (string | number)[];
  const dossierIds = [...new Set(rows.map((r) => r.dossier_id).filter(Boolean))] as string[];
  const oblIds = [
    ...new Set(
      rows.flatMap((r) => [r.obligation_id, r.formality_id].filter(Boolean))
    ),
  ] as string[];
  const missionIds = [...new Set(rows.map((r) => r.mission_id).filter(Boolean))] as string[];
  const taskIds = [...new Set(rows.map((r) => r.task_id).filter(Boolean))] as string[];

  const maps: TimesheetRelationMaps = {
    staff: new Map(),
    clients: new Map(),
    dossiers: new Map(),
    obligations: new Map(),
    missions: new Map(),
    tasks: new Map(),
  };

  const load = async (
    table: string,
    ids: (string | number)[],
    select: string,
    target: Map<string, Record<string, unknown>>
  ) => {
    if (ids.length === 0) return;
    const { data } = await admin.from(table).select(select).in("id", ids);
    const rows = (data ?? []) as unknown as Array<{ id: string } & Record<string, unknown>>;
    for (const row of rows) {
      const { id, ...rest } = row;
      target.set(String(id), rest);
    }
  };

  await Promise.all([
    load("staff_profiles", staffIds, "id, first_name, last_name", maps.staff),
    load("clients", clientIds, "id, raison_sociale, name", maps.clients),
    load("dossiers", dossierIds, "id, title", maps.dossiers),
    load("obligations", oblIds, "id, title", maps.obligations),
    load("timesheet_missions", missionIds, "id, title", maps.missions),
    load("timesheet_tasks", taskIds, "id, title", maps.tasks),
    load("hr_tasks", taskIds, "id, title", maps.tasks),
  ]);

  return maps;
}

function mapEntry(row: Record<string, unknown>, maps?: TimesheetRelationMaps): TimesheetEntryRow {
  const hours = Number(row.hours ?? 0);
  const durationMinutes = row.duration_minutes != null ? Number(row.duration_minutes) : hoursToMinutes(hours);
  const catCode = String(row.category_code ?? row.time_category ?? "productive");

  const staffId = String(row.staff_id);
  const clientId = row.client_id != null ? String(row.client_id) : null;
  const dossierId = row.dossier_id as string | null;
  const obligationId = row.obligation_id as string | null;
  const formalityId = (row.formality_id ?? row.obligation_id) as string | null;
  const missionId = row.mission_id as string | null;
  const taskId = row.task_id as string | null;

  const staffFromJoin = row.staff_profiles as Parameters<typeof staffName>[0];
  const clientFromJoin = row.clients as { raison_sociale?: string; name?: string } | null;
  const sp = maps?.staff.get(staffId) as { first_name: string; last_name: string } | undefined;
  const cl =
    (maps?.clients.get(clientId ?? "") as { raison_sociale?: string; name?: string } | undefined) ??
    (clientFromJoin as { raison_sociale?: string; name?: string } | null | undefined);

  return {
    id: String(row.id),
    staffId,
    staffName:
      staffName(staffFromJoin) ??
      (sp ? staffFullName(sp.first_name, sp.last_name) : undefined),
    clientId,
    clientName: clientLabel(cl ?? null),
    dossierId,
    dossierTitle:
      (maps?.dossiers.get(dossierId ?? "") as { title?: string } | undefined)?.title ??
      (row.dossiers as { title?: string } | null)?.title,
    obligationId,
    formalityId,
    obligationTitle:
      (row.obligation_label as string | null) ??
      (maps?.obligations.get(obligationId ?? "") as { title?: string } | undefined)?.title ??
      (maps?.obligations.get(formalityId ?? "") as { title?: string } | undefined)?.title ??
      (row.obligations as { title?: string } | null)?.title,
    obligationLabel: row.obligation_label as string | null,
    obligationCategory:
      (row.obligation_category as string | null) ??
      ((row.metadata as Record<string, unknown> | undefined)?.obligation_category as string | null),
    missionId,
    missionTitle: maps?.missions.get(missionId ?? "")?.title as string | undefined,
    taskId,
    taskTitle:
      (maps?.tasks.get(taskId ?? "") as { title?: string } | undefined)?.title ??
      (row.timesheet_tasks as { title?: string } | null)?.title ??
      (row.hr_tasks as { title?: string } | null)?.title,
    categoryCode: catCode,
    subcategory: row.subcategory as string | null,
    description: row.description as string | null,
    workedOn: String(row.worked_on ?? row.work_date ?? ""),
    hours,
    durationMinutes,
    startTime: row.started_at as string | null,
    endTime: row.ended_at as string | null,
    isBillable: Boolean(row.billable),
    billingStatus: (row.billing_status as BillingStatus) ?? "non_facture",
    validationStatus: (row.validation_status as ValidationStatus) ?? "brouillon",
    validatedBy: row.validated_by as string | null,
    validatedAt: row.validated_at as string | null,
    hourlyRate: row.hourly_rate != null ? Number(row.hourly_rate) : null,
    billableAmount: row.billable_amount != null ? Number(row.billable_amount) : null,
    productivityType: (row.productivity_type as "productive" | "non_productive") ?? "productive",
    isTimerEntry: Boolean(row.is_timer_entry),
    entrySource: "timesheets",
    invoiceId: row.invoice_id as string | null,
    createdAt: row.created_at as string | undefined,
  };
}

/** Colonnes timesheets uniquement — relations chargées via loadRelationMaps (évite erreurs schema cache). */
const ENTRY_SELECT_BASE = `
  id, staff_id, client_id, dossier_id, obligation_id, formality_id, mission_id, task_id,
  category_code, subcategory, description, worked_on, hours, duration_minutes,
  started_at, ended_at, billable, billing_status, validation_status, validated_by, validated_at,
  hourly_rate, billable_amount, productivity_type, is_timer_entry, invoice_id, time_category, created_at
`;

/** Avec FK explicites — utilisé si le schema cache PostgREST est à jour. */
const ENTRY_SELECT_EMBEDDED = `
  ${ENTRY_SELECT_BASE.trim()},
  staff_profiles!timesheets_staff_id_fkey(first_name, last_name),
  clients!timesheets_client_id_fkey(raison_sociale, name),
  dossiers!timesheets_dossier_id_fkey(title),
  obligations!timesheets_obligation_id_fkey(title),
  hr_tasks!timesheets_task_id_fkey(title)
`;

export type TimesheetListFilters = {
  staffId?: string;
  staffIds?: string[];
  clientId?: string;
  from?: string;
  to?: string;
  limit?: number;
};

export async function listTimesheetEntries(
  filters: TimesheetListFilters = {}
): Promise<{ entries: TimesheetEntryRow[]; source: "supabase" | "unconfigured" }> {
  if (!isSupabaseAdminConfigured()) {
    return { source: "unconfigured", entries: [] };
  }
  const admin = createAdminClient();

  const buildQuery = (select: string) => {
    let q = admin.from("timesheets").select(select).order("worked_on", { ascending: false });
    if (filters.staffId) q = q.eq("staff_id", filters.staffId);
    else if (filters.staffIds?.length) q = q.in("staff_id", filters.staffIds);
    if (filters.clientId) {
      const cid = parseClientIdForDb(filters.clientId);
      if (cid != null) q = q.eq("client_id", cid);
    }
    if (filters.from) q = q.gte("worked_on", filters.from);
    if (filters.to) q = q.lte("worked_on", filters.to);
    return q.limit(filters.limit ?? 100);
  };

  let data: Record<string, unknown>[] | null = null;
  let relationMaps: TimesheetRelationMaps | undefined;

  const embedded = await buildQuery(ENTRY_SELECT_EMBEDDED);
  if (!embedded.error && embedded.data) {
    data = embedded.data as unknown as Record<string, unknown>[];
  } else {
    if (embedded.error) {
      console.warn("[listTimesheetEntries] embedded select failed, using manual join:", embedded.error.message);
    }
    const base = await buildQuery(ENTRY_SELECT_BASE);
    if (base.error) {
      console.error("[listTimesheetEntries]", base.error.message);
      return { source: "supabase", entries: [] };
    }
    data = (base.data ?? []) as unknown as Record<string, unknown>[];
    relationMaps = await loadRelationMaps(admin, data);
  }

  const catCodes = [...new Set((data ?? []).map((r) => r.category_code ?? r.time_category).filter(Boolean))];
  const labelMap: Record<string, string> = {};
  if (catCodes.length > 0) {
    const { data: cats } = await admin
      .from("timesheet_categories")
      .select("code, label")
      .in("code", catCodes as string[]);
    for (const c of cats ?? []) {
      labelMap[c.code as string] = c.label as string;
    }
  }

  return {
    source: "supabase",
    entries: [
      ...(data ?? []).map((r) => {
        const entry = mapEntry(r, relationMaps);
        entry.categoryLabel = labelMap[entry.categoryCode] ?? entry.categoryCode;
        return entry;
      }),
      ...(await listTacheHeuresEntries(filters)),
    ]
      .sort((a, b) => b.workedOn.localeCompare(a.workedOn))
      .slice(0, filters.limit ?? 100),
  };
}

export type TimesheetInsertInput = {
  staffId: string;
  createdBy?: string;
  clientId?: string | null;
  dossierId?: string | null;
  obligationId?: string | null;
  formalityId?: string | null;
  obligationCode?: string | null;
  obligationLabel?: string | null;
  obligationCategory?: string | null;
  missionId?: string | null;
  taskId?: string | null;
  missionLabel?: string | null;
  taskLabel?: string | null;
  categoryCode: string;
  subcategory?: string | null;
  description?: string | null;
  workedOn?: string;
  hours?: number;
  durationMinutes?: number;
  startTime?: string | null;
  endTime?: string | null;
  isBillable?: boolean;
  billingStatus?: BillingStatus;
  validationStatus?: ValidationStatus;
  isTimerEntry?: boolean;
};

export type TimesheetUpdateInput = Partial<TimesheetInsertInput>;

export async function createTimesheetEntry(
  input: TimesheetInsertInput
): Promise<{ ok: boolean; id?: string; error?: string }> {
  if (!isSupabaseAdminConfigured()) {
    return { ok: false, error: "Supabase non configuré" };
  }

  const category = await getCategoryByCode(input.categoryCode);
  const durationMinutes =
    input.durationMinutes ?? (input.hours != null ? hoursToMinutes(input.hours) : 0);
  const hours = input.hours ?? minutesToHours(durationMinutes);
  const isBillable = input.isBillable ?? category?.isBillableDefault ?? true;
  const productivityType = category?.isProductive ? "productive" : "non_productive";
  const hourlyRate = await resolveHourlyRate(input.staffId);
  const billableAmount = computeBillableAmount(durationMinutes, hourlyRate, isBillable);
  const oblParsed = parseTimesheetObligationId(input.obligationId ?? input.formalityId);
  let catalogCode = input.obligationCode ?? oblParsed.catalogCode;
  let oblLabel = input.obligationLabel ?? oblParsed.obligationLabel;
  let oblCategory = input.obligationCategory ?? oblParsed.obligationCategory;

  const admin = createAdminClient();

  if (oblParsed.clientObligationId && !catalogCode) {
    const { data: co } = await admin
      .from("client_obligations")
      .select("obligation_code, notes")
      .eq("id", oblParsed.clientObligationId)
      .maybeSingle();
    if (co) {
      catalogCode = String(co.obligation_code);
      if (!oblLabel) oblLabel = String(co.notes ?? co.obligation_code);
    }
  }

  if (catalogCode && (!oblLabel || !oblCategory)) {
    const { data: cat } = await admin
      .from("obligations_catalog")
      .select("label, category")
      .eq("code", catalogCode)
      .maybeSingle();
    if (cat) {
      if (!oblLabel) oblLabel = String(cat.label);
      if (!oblCategory) oblCategory = String(cat.category);
    }
  }

  const obligationId = sanitizeTimesheetLinkId(oblParsed.obligationId);
  const formalityId = sanitizeTimesheetLinkId(oblParsed.formalityId ?? oblParsed.obligationId);

  const mission = await ensureTimesheetMissionExists(admin, input.missionId);
  if (input.missionId?.trim() && !mission.missionId) {
    return {
      ok: false,
      error: `Mission introuvable en base (id: ${input.missionId}).`,
    };
  }

  const task = await ensureTimesheetTaskExists(admin, input.taskId, mission.missionId, {
    taskLabel: input.taskLabel,
    createIfMissing: Boolean(input.taskLabel && mission.missionId),
  });
  if (input.taskId?.trim() && !task.taskId && /^[0-9a-f-]{36}$/i.test(input.taskId.trim())) {
    return {
      ok: false,
      error: `Tâche introuvable en base (id: ${input.taskId}).`,
    };
  }

  const { data, error } = await admin
    .from("timesheets")
    .insert({
      staff_id: input.staffId,
      created_by: input.createdBy ?? input.staffId,
      client_id: parseClientIdForDb(input.clientId),
      dossier_id: sanitizeTimesheetLinkId(input.dossierId),
      obligation_id: obligationId,
      formality_id: formalityId,
      mission_id: mission.missionId,
      task_id: task.taskId,
      category_code: input.categoryCode,
      subcategory: input.subcategory,
      description: input.description,
      worked_on: input.workedOn ?? new Date().toISOString().slice(0, 10),
      hours,
      duration_minutes: durationMinutes,
      started_at: input.startTime,
      ended_at: input.endTime,
      billable: isBillable,
      billing_status: input.billingStatus ?? (isBillable ? "non_facture" : "non_facturable"),
      validation_status: input.validationStatus ?? "brouillon",
      productivity_type: productivityType,
      time_category: productivityType === "productive" ? "productive" : "non_productive",
      hourly_rate: hourlyRate,
      billable_amount: billableAmount,
      is_timer_entry: input.isTimerEntry ?? false,
      metadata: {
        ...(catalogCode || oblLabel || oblCategory
          ? {
              obligation_code: catalogCode,
              obligation_label: oblLabel,
              obligation_category: oblCategory,
            }
          : {}),
      },
    })
    .select("id")
    .single();

  if (error) return { ok: false, error: error.message };
  return { ok: true, id: data?.id };
}

export async function updateTimesheetValidation(
  entryId: string,
  status: ValidationStatus,
  validatedBy: string | null
): Promise<{ ok: boolean; error?: string }> {
  if (!isSupabaseAdminConfigured()) return { ok: false, error: "Supabase non configuré" };
  const admin = createAdminClient();
  const patch: Record<string, unknown> = { validation_status: status };
  if (status === "valide" || status === "rejete") {
    patch.validated_by = validatedBy;
    patch.validated_at = new Date().toISOString();
  }
  if (status === "soumis" || status === "brouillon") {
    patch.validated_by = null;
    patch.validated_at = null;
  }
  const { error } = await admin.from("timesheets").update(patch).eq("id", entryId);
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function updateTimesheetEntry(
  entryId: string,
  input: Partial<TimesheetInsertInput>
): Promise<{ ok: boolean; error?: string }> {
  if (!isSupabaseAdminConfigured()) return { ok: false, error: "Supabase non configuré" };
  const admin = createAdminClient();

  const patch: Record<string, unknown> = {};
  if (input.staffId !== undefined) patch.staff_id = input.staffId;
  if (input.clientId !== undefined) patch.client_id = parseClientIdForDb(input.clientId);
  if (input.dossierId !== undefined) patch.dossier_id = sanitizeTimesheetLinkId(input.dossierId);
  if (input.obligationId !== undefined) {
    const oblParsed = parseTimesheetObligationId(input.obligationId);
    patch.obligation_id = sanitizeTimesheetLinkId(oblParsed.obligationId);
    patch.formality_id = sanitizeTimesheetLinkId(oblParsed.formalityId ?? oblParsed.obligationId);
    if (
      input.obligationCode !== undefined ||
      input.obligationLabel !== undefined ||
      input.obligationCategory !== undefined
    ) {
      patch.metadata = {
        ...(input.obligationCode !== undefined ? { obligation_code: input.obligationCode } : {}),
        ...(input.obligationLabel !== undefined ? { obligation_label: input.obligationLabel } : {}),
        ...(input.obligationCategory !== undefined
          ? { obligation_category: input.obligationCategory }
          : {}),
      };
    }
  }
  if (input.formalityId !== undefined) patch.formality_id = sanitizeTimesheetLinkId(input.formalityId);
  if (input.missionId !== undefined) patch.mission_id = sanitizeTimesheetLinkId(input.missionId);
  if (input.taskId !== undefined) patch.task_id = sanitizeTimesheetLinkId(input.taskId);
  if (input.categoryCode !== undefined) patch.category_code = input.categoryCode;
  if (input.subcategory !== undefined) patch.subcategory = input.subcategory;
  if (input.description !== undefined) patch.description = input.description;
  if (input.workedOn !== undefined) patch.worked_on = input.workedOn;
  if (input.startTime !== undefined) patch.started_at = input.startTime;
  if (input.endTime !== undefined) patch.ended_at = input.endTime;

  let durationMinutes: number | undefined;
  if (input.durationMinutes !== undefined) {
    durationMinutes = input.durationMinutes;
    patch.duration_minutes = durationMinutes;
    patch.hours = minutesToHours(durationMinutes);
  } else if (input.hours !== undefined) {
    durationMinutes = hoursToMinutes(input.hours);
    patch.hours = input.hours;
    patch.duration_minutes = durationMinutes;
  }

  if (input.isBillable !== undefined) {
    patch.billable = input.isBillable;
    if (input.billingStatus === undefined) {
      patch.billing_status = input.isBillable ? "non_facture" : "non_facturable";
    }
  }
  if (input.billingStatus !== undefined) patch.billing_status = input.billingStatus;
  if (input.validationStatus !== undefined) {
    patch.validation_status = input.validationStatus;
    if (input.validationStatus === "brouillon" || input.validationStatus === "soumis") {
      patch.validated_by = null;
      patch.validated_at = null;
    }
  }

  if (input.categoryCode !== undefined || input.isBillable !== undefined || durationMinutes !== undefined) {
    const { data: existing } = await admin
      .from("timesheets")
      .select("staff_id, category_code, billable, duration_minutes")
      .eq("id", entryId)
      .maybeSingle();

    const staffId = (input.staffId ?? existing?.staff_id) as string;
    const categoryCode = (input.categoryCode ?? existing?.category_code) as string;
    const category = await getCategoryByCode(categoryCode);
    const isBillable = input.isBillable ?? Boolean(existing?.billable);
    const mins = durationMinutes ?? Number(existing?.duration_minutes ?? 0);
    const hourlyRate = await resolveHourlyRate(staffId);
    patch.billable_amount = computeBillableAmount(mins, hourlyRate, isBillable);
    if (input.categoryCode !== undefined && category) {
      patch.productivity_type = category.isProductive ? "productive" : "non_productive";
      patch.time_category = category.isProductive ? "productive" : "non_productive";
    }
  }

  const { error } = await admin.from("timesheets").update(patch).eq("id", entryId);
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function updateTimesheetBillingStatus(
  entryId: string,
  billingStatus: BillingStatus
): Promise<{ ok: boolean; error?: string }> {
  if (!isSupabaseAdminConfigured()) return { ok: false, error: "Supabase non configuré" };
  const admin = createAdminClient();
  const { error } = await admin.from("timesheets").update({ billing_status: billingStatus }).eq("id", entryId);
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function deleteTimesheetEntry(entryId: string): Promise<{ ok: boolean; error?: string }> {
  if (!isSupabaseAdminConfigured()) return { ok: false, error: "Supabase non configuré" };
  const admin = createAdminClient();
  const { error } = await admin.from("timesheets").delete().eq("id", entryId);
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function getTimesheetEntryOwner(entryId: string): Promise<string | null> {
  if (!isSupabaseAdminConfigured()) return null;
  const admin = createAdminClient();
  const { data } = await admin.from("timesheets").select("staff_id").eq("id", entryId).maybeSingle();
  return (data?.staff_id as string) ?? null;
}

export async function countCompletedObligationsForStaff(
  staffId: string,
  from: string,
  to: string
): Promise<number> {
  if (!isSupabaseAdminConfigured()) return 0;
  const admin = createAdminClient();
  const { count } = await admin
    .from("obligations")
    .select("id", { count: "exact", head: true })
    .eq("assigned_to", staffId)
    .in("status", ["termine", "paye"])
    .gte("updated_at", `${from}T00:00:00`)
    .lte("updated_at", `${to}T23:59:59`);
  return count ?? 0;
}

export async function countLateObligationsForStaff(staffId: string): Promise<number> {
  if (!isSupabaseAdminConfigured()) return 0;
  const today = new Date().toISOString().slice(0, 10);
  const admin = createAdminClient();
  const { count } = await admin
    .from("obligations")
    .select("id", { count: "exact", head: true })
    .eq("assigned_to", staffId)
    .or(`status.eq.en_retard,and(due_date.lt.${today},status.not.in.(${OBLIGATION_TERMINAL.join(",")}))`);
  return count ?? 0;
}
