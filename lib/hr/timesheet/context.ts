import { createAdminClient, isSupabaseAdminConfigured } from "@/lib/supabase/admin";
import { parseClientIdForDb } from "./db-helpers";
import { loadTimesheetObligationOptions } from "./obligation-catalog";
import { FALLBACK_MISSIONS } from "./fallback-catalog";
import type {
  TimesheetContextErrors,
  TimesheetContextOption,
  TimesheetContextPayload,
} from "./types";

const OBLIGATION_TERMINAL =
  "termine,paye,annule,archive,cancelled,completed,submitted,paid,late";

const OBLIGATION_CATEGORY_LABELS: Record<string, string> = {
  fiscale: "Fiscal",
  sociale: "Social",
  juridique: "Juridique",
  office_change: "Office des changes",
  admin: "Administratif",
  compta: "Comptabilité",
  autres: "Autres",
  cabinet: "Cabinet",
};

export const TIMESHEET_EMPTY_HINTS = {
  dossiers: "Aucun dossier pour ce client",
  obligations: "Aucune obligation/formalité liée à ce client",
  missions: "Missions types du cabinet (catalogue)",
  tasks: "Tâches types (catalogue)",
} as const;

export type TimesheetContextParams = {
  clientId?: string | null;
  staffId?: string | null;
  dossierId?: string | null;
  obligationId?: string | null;
  missionId?: string | null;
};

export type TimesheetContextResult = TimesheetContextPayload & {
  hints: {
    dossiers: string | null;
    obligations: string | null;
    missions: string | null;
    tasks: string | null;
  };
  errors: TimesheetContextErrors;
};

function mapClientRow(c: Record<string, unknown>): TimesheetContextOption {
  return {
    id: String(c.id),
    label: String(c.raison_sociale ?? c.id),
  };
}

function isArchivedClient(c: Record<string, unknown>): boolean {
  const st = String(c.statut ?? "").toLowerCase();
  return (
    st === "archivé" ||
    st === "archive" ||
    st === "archived" ||
    st === "inactif" ||
    st === "inactive" ||
    st === "suspendu" ||
    st === "suspended"
  );
}

async function loadClients(
  admin: ReturnType<typeof createAdminClient>
): Promise<{ items: TimesheetContextOption[]; error: string | null }> {
  const res = await admin
    .from("clients")
    .select("id, raison_sociale, email, statut, ville")
    .eq("statut", "Actif")
    .order("raison_sociale")
    .limit(500);

  if (res.error) {
    console.error("[loadTimesheetContext] clients select failed:", res.error.message);
    return { items: [], error: "Erreur chargement clients — vérifiez Supabase" };
  }

  const items = ((res.data ?? []) as unknown as Record<string, unknown>[])
    .filter((c) => !isArchivedClient(c))
    .map(mapClientRow);

  return { items, error: items.length === 0 ? "Aucun client trouvé" : null };
}

export async function loadTimesheetContext(
  params: TimesheetContextParams
): Promise<TimesheetContextResult> {
  const emptyErrors: TimesheetContextErrors = {};
  const empty: TimesheetContextResult = {
    clients: [],
    staff: [],
    dossiers: [],
    obligations: [],
    obligationGroups: [],
    obligationOptions: [],
    missions: [],
    tasks: [],
    hints: {
      dossiers: null,
      obligations: null,
      missions: null,
      tasks: null,
    },
    errors: emptyErrors,
  };

  if (!isSupabaseAdminConfigured()) {
    return {
      ...empty,
      missions: [...FALLBACK_MISSIONS],
      errors: { clients: "Supabase non configuré" },
      usingFallbackMissions: true,
    };
  }

  const admin = createAdminClient();
  const errors: TimesheetContextErrors = {};

  const [clientsResult, staffRes] = await Promise.all([
    loadClients(admin),
    admin
      .from("staff_profiles")
      .select("id, first_name, last_name")
      .eq("is_active", true)
      .order("last_name"),
  ]);

  if (clientsResult.error) errors.clients = clientsResult.error;
  if (staffRes.error) console.error("[loadTimesheetContext] staff:", staffRes.error.message);

  const clients = clientsResult.items;
  const staff = (staffRes.data ?? []).map((s) => ({
    id: s.id as string,
    label: `${s.first_name ?? ""} ${s.last_name ?? ""}`.trim() || (s.id as string),
  }));

  if (!params.clientId) {
    return { ...empty, clients, staff, errors };
  }

  const clientDbId = parseClientIdForDb(params.clientId);
  if (clientDbId == null) {
    errors.clients = "Identifiant client invalide";
    return { ...empty, clients, staff, errors };
  }

  const [dossiers, obligationLoad, missionsRaw] = await Promise.all([
    loadDossiers(admin, clientDbId),
    loadTimesheetObligationOptions(clientDbId),
    loadMissions(admin, {
      clientDbId,
      dossierId: params.dossierId,
      obligationId: params.obligationId,
    }),
  ]);

  if (dossiers.error) errors.dossiers = dossiers.error;
  if (obligationLoad.error) errors.obligations = obligationLoad.error;
  if (missionsRaw.error) errors.missions = missionsRaw.error;

  const obligationOptions = obligationLoad.flat;
  const obligationGroups = obligationLoad.groups;
  const obligations = obligationOptions.map((o) => ({ id: o.id, label: o.label }));

  const missionsDb = missionsRaw.items;
  const missions = missionsDb;

  let tasks: TimesheetContextOption[] = [];
  if (params.missionId) {
    const tasksResult = await loadTasksForMission(admin, params.missionId, params.staffId);
    if (tasksResult.error) errors.tasks = tasksResult.error;
    tasks = tasksResult.items;
  }

  return {
    clients,
    staff,
    dossiers: dossiers.items,
    obligations,
    obligationGroups,
    obligationOptions,
    missions,
    tasks,
    usingFallbackMissions: false,
    usingFallbackTasks: false,
    hints: {
      dossiers: dossiers.items.length === 0 ? TIMESHEET_EMPTY_HINTS.dossiers : null,
      obligations: null,
      missions: missions.length === 0 ? TIMESHEET_EMPTY_HINTS.missions : null,
      tasks: params.missionId && tasks.length === 0 ? TIMESHEET_EMPTY_HINTS.tasks : null,
    },
    errors,
  };
}

async function loadDossiers(
  admin: ReturnType<typeof createAdminClient>,
  clientDbId: number | string
): Promise<{ items: TimesheetContextOption[]; error: string | null }> {
  const { data, error } = await admin
    .from("dossiers")
    .select("id, title, reference")
    .eq("client_id", clientDbId)
    .not("status", "in", "(closed,archived)")
    .order("updated_at", { ascending: false })
    .limit(100);

  if (error) {
    const fallback = await admin
      .from("dossiers")
      .select("id, title, reference")
      .eq("client_id", clientDbId)
      .order("updated_at", { ascending: false })
      .limit(100);

    if (fallback.error) {
      console.error("[loadTimesheetContext] dossiers:", fallback.error.message);
      return { items: [], error: fallback.error.message };
    }
    return {
      items: (fallback.data ?? []).map((d) => ({
        id: d.id as string,
        label: String(d.reference ? `${d.reference} — ${d.title}` : d.title ?? d.id),
      })),
      error: null,
    };
  }

  return {
    items: (data ?? []).map((d) => ({
      id: d.id as string,
      label: String(d.reference ? `${d.reference} — ${d.title}` : d.title ?? d.id),
    })),
    error: null,
  };
}

async function loadMissions(
  admin: ReturnType<typeof createAdminClient>,
  opts: {
    clientDbId: number | string;
    dossierId?: string | null;
    obligationId?: string | null;
  }
): Promise<{ items: TimesheetContextOption[]; error: string | null }> {
  const items: TimesheetContextOption[] = [];
  const seen = new Set<string>();

  const add = (id: string, label: string) => {
    if (seen.has(id)) return;
    seen.add(id);
    items.push({ id, label });
  };

  const clientFilter =
    typeof opts.clientDbId === "number"
      ? `client_id.eq.${opts.clientDbId},client_id.is.null`
      : `client_id.eq.${opts.clientDbId},client_id.is.null`;

  const { data: rawMissions, error: tsErr } = await admin
    .from("timesheet_missions")
    .select("id, title, category, dossier_id, obligation_id, client_id")
    .eq("active", true)
    .or(clientFilter)
    .order("sort_order", { ascending: true })
    .limit(120);

  if (tsErr) {
    console.error("[loadTimesheetContext] timesheet_missions:", tsErr.message);
  } else {
    for (const m of rawMissions ?? []) {
      if (opts.dossierId && m.dossier_id && m.dossier_id !== opts.dossierId) continue;
      if (opts.obligationId && m.obligation_id && m.obligation_id !== opts.obligationId) continue;
      const cat = m.category
        ? `[${OBLIGATION_CATEGORY_LABELS[m.category] ?? m.category}] `
        : "";
      add(m.id as string, `${cat}${m.title}`);
    }
  }

  return { items, error: tsErr?.message ?? null };
}

async function loadTasksForMission(
  admin: ReturnType<typeof createAdminClient>,
  missionId: string,
  _staffId?: string | null
): Promise<{ items: TimesheetContextOption[]; error: string | null }> {
  const { data: tsTasks, error: tsErr } = await admin
    .from("timesheet_tasks")
    .select("id, title")
    .eq("mission_id", missionId)
    .eq("active", true)
    .order("sort_order", { ascending: true })
    .limit(50);

  if (tsErr) {
    console.error("[loadTimesheetContext] timesheet_tasks:", tsErr.message);
    return { items: [], error: tsErr.message };
  }

  return {
    items: (tsTasks ?? []).map((t) => ({ id: t.id as string, label: String(t.title) })),
    error: null,
  };
}

