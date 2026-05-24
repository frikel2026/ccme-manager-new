import { createAdminClient, isSupabaseAdminConfigured } from "@/lib/supabase/admin";
import { parseClientIdForDb } from "./db-helpers";
import { sanitizeTimesheetLinkId } from "./db-helpers";
import { getCategoryByCode } from "./categories";
import { resolveHourlyRate } from "./repository";
import { staffFullName } from "@/lib/auth/staff-roles";
import { lookupFiscalObligationIdByCode, resolveObligationForDb } from "./obligation-db";
import type { TimesheetEntryRow, ValidationStatus } from "./types";

export type TacheHeuresInsertInput = {
  staffId: string;
  clientId?: string | null;
  dossierId?: string | null;
  obligationId?: string | null;
  formalityId?: string | null;
  fiscalObligationId?: string | null;
  obligationCode?: string | null;
  obligationLabel?: string | null;
  obligationCategory?: string | null;
  missionId?: string | null;
  taskId?: string | null;
  categoryCode: string;
  subcategory?: string | null;
  description?: string | null;
  workedOn: string;
  hours: number;
  durationMinutes: number;
  isBillable?: boolean;
  hourlyRate?: number | null;
  startTime?: string | null;
  endTime?: string | null;
  mode?: "chrono" | "manuel";
  note?: string | null;
};

function categoryCodeToCategorie(code: string, isProductive: boolean): string {
  const c = code.toLowerCase();
  if (c.includes("formation")) return "formation";
  if (c.includes("interne") || c.includes("admin") || c.includes("support")) return "administratif";
  if (c.includes("pause") || !isProductive) return "interne";
  if (c.includes("autre")) return "autre";
  return "productif";
}

/** Saisie chronomètre / détail → table tache_heures */
export async function createTacheHeuresEntry(
  input: TacheHeuresInsertInput
): Promise<{ ok: boolean; id?: string; error?: string }> {
  if (!isSupabaseAdminConfigured()) {
    return { ok: false, error: "Supabase non configuré" };
  }

  const category = await getCategoryByCode(input.categoryCode);
  const isBillable = input.isBillable ?? category?.isBillableDefault ?? true;
  const hourlyRate = input.hourlyRate ?? (await resolveHourlyRate(input.staffId));
  const categorie = categoryCodeToCategorie(input.categoryCode, category?.isProductive ?? true);

  const sousCategorie =
    [input.subcategory, input.obligationCategory].filter(Boolean).join(" · ") || null;

  const admin = createAdminClient();
  const resolved = resolveObligationForDb({
    rawObligationId: input.obligationId ?? input.formalityId,
    fiscalObligationId: input.fiscalObligationId,
    obligationCode: input.obligationCode,
    obligationLabel: input.obligationLabel,
    obligationCategory: input.obligationCategory,
  });

  let fiscalObligationId = resolved.fiscalObligationId;
  if (!fiscalObligationId && resolved.obligationCode) {
    fiscalObligationId = await lookupFiscalObligationIdByCode(
      admin,
      resolved.obligationCode,
      parseClientIdForDb(input.clientId)
    );
  }

  const { data, error } = await admin
    .from("tache_heures")
    .insert({
      staff_id: input.staffId,
      admin_client_id: parseClientIdForDb(input.clientId),
      dossier_id: sanitizeTimesheetLinkId(input.dossierId),
      obligation_id: resolved.obligationId,
      fiscal_obligation_id: fiscalObligationId,
      timesheet_mission_id: sanitizeTimesheetLinkId(input.missionId),
      timesheet_task_id: sanitizeTimesheetLinkId(input.taskId),
      date: input.workedOn,
      heures: input.hours,
      mode: input.mode ?? "chrono",
      categorie,
      sous_categorie: sousCategorie,
      category_code: input.categoryCode,
      obligation_code: resolved.obligationCode,
      obligation_label: resolved.obligationLabel ?? input.obligationLabel,
      description: input.description,
      note: input.note,
      facturable: isBillable,
      taux_horaire: hourlyRate ?? 0,
      started_at: input.startTime,
      ended_at: input.endTime,
    })
    .select("id")
    .single();

  if (error) return { ok: false, error: error.message };
  return { ok: true, id: data?.id as string | undefined };
}

function mapTacheHeuresRow(
  row: Record<string, unknown>,
  staff?: { first_name: string; last_name: string },
  client?: { raison_sociale?: string; name?: string }
): TimesheetEntryRow {
  const hours = Number(row.heures ?? 0);
  const durationMinutes = Math.round(hours * 60);
  const categoryCode = String(row.category_code ?? row.categorie ?? "comptabilite");

  return {
    id: String(row.id),
    staffId: String(row.staff_id ?? ""),
    staffName: staff ? staffFullName(staff.first_name, staff.last_name) : undefined,
    clientId: row.admin_client_id != null ? String(row.admin_client_id) : null,
    clientName: client?.raison_sociale || client?.name,
    dossierId: row.dossier_id as string | null,
    obligationId: row.obligation_id as string | null,
    formalityId: row.obligation_id as string | null,
    obligationLabel: row.obligation_label as string | null,
    obligationCategory: row.sous_categorie as string | null,
    missionId: row.timesheet_mission_id as string | null,
    taskId: row.timesheet_task_id as string | null,
    categoryCode,
    subcategory: row.sous_categorie as string | null,
    description: row.description as string | null,
    workedOn: String(row.date ?? ""),
    hours,
    durationMinutes,
    startTime: row.started_at as string | null,
    endTime: row.ended_at as string | null,
    isBillable: Boolean(row.facturable),
    billingStatus: row.facture_statut === "facture" ? "facture" : row.facturable ? "non_facture" : "non_facturable",
    validationStatus: "brouillon" as ValidationStatus,
    hourlyRate: row.taux_horaire != null ? Number(row.taux_horaire) : null,
    billableAmount: row.montant_facturable != null ? Number(row.montant_facturable) : null,
    productivityType: categorieToProductivity(String(row.categorie ?? "productif")),
    isTimerEntry: row.mode === "chrono",
    entrySource: "tache_heures",
    createdAt: row.created_at as string | undefined,
  };
}

function categorieToProductivity(categorie: string): "productive" | "non_productive" {
  return categorie === "interne" || categorie === "formation" ? "non_productive" : "productive";
}

export async function listTacheHeuresEntries(filters: {
  staffId?: string;
  staffIds?: string[];
  clientId?: string;
  from?: string;
  to?: string;
  limit?: number;
}): Promise<TimesheetEntryRow[]> {
  if (!isSupabaseAdminConfigured()) return [];

  const admin = createAdminClient();
  let q = admin
    .from("tache_heures")
    .select("*")
    .not("staff_id", "is", null)
    .order("date", { ascending: false });

  if (filters.staffId) q = q.eq("staff_id", filters.staffId);
  else if (filters.staffIds?.length) q = q.in("staff_id", filters.staffIds);
  if (filters.clientId) {
    const cid = parseClientIdForDb(filters.clientId);
    if (cid != null) q = q.eq("admin_client_id", cid);
  }
  if (filters.from) q = q.gte("date", filters.from);
  if (filters.to) q = q.lte("date", filters.to);

  const { data, error } = await q.limit(filters.limit ?? 100);
  if (error) {
    console.warn("[listTacheHeuresEntries]", error.message);
    return [];
  }

  const rows = (data ?? []) as Record<string, unknown>[];
  const staffIds = [...new Set(rows.map((r) => r.staff_id).filter(Boolean))] as string[];
  const clientIds = [...new Set(rows.map((r) => r.admin_client_id).filter(Boolean))] as number[];

  const staffMap = new Map<string, { first_name: string; last_name: string }>();
  const clientMap = new Map<string, { raison_sociale?: string; name?: string }>();

  if (staffIds.length) {
    const { data: staffRows } = await admin
      .from("staff_profiles")
      .select("id, first_name, last_name")
      .in("id", staffIds);
    for (const s of staffRows ?? []) {
      staffMap.set(String(s.id), s as { first_name: string; last_name: string });
    }
  }

  if (clientIds.length) {
    const { data: clientRows } = await admin
      .from("clients")
      .select("id, raison_sociale, name")
      .in("id", clientIds);
    for (const c of clientRows ?? []) {
      clientMap.set(String(c.id), c as { raison_sociale?: string; name?: string });
    }
  }

  return rows.map((row) =>
    mapTacheHeuresRow(
      row,
      staffMap.get(String(row.staff_id)),
      clientMap.get(String(row.admin_client_id))
    )
  );
}

export async function deleteTacheHeuresEntry(
  entryId: string
): Promise<{ ok: boolean; error?: string }> {
  if (!isSupabaseAdminConfigured()) return { ok: false, error: "Supabase non configuré" };
  const admin = createAdminClient();
  const { error } = await admin.from("tache_heures").delete().eq("id", entryId);
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function getTacheHeuresEntryOwner(entryId: string): Promise<string | null> {
  if (!isSupabaseAdminConfigured()) return null;
  const admin = createAdminClient();
  const { data } = await admin.from("tache_heures").select("staff_id").eq("id", entryId).maybeSingle();
  return (data?.staff_id as string) ?? null;
}
