import { createAdminClient, isSupabaseAdminConfigured } from "@/lib/supabase/admin";
import {
  getReferentialConfig,
  HR_REFERENTIAL_TABS,
  type ReferentialConfig,
  EMPLOYEE_FORM_REFERENTIALS,
} from "./config";

function sanitizePayload(
  body: Record<string, unknown>,
  fields: ReferentialConfig["fields"]
): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const f of fields) {
    if (body[f.key] === undefined) continue;
    let val = body[f.key];
    if (f.type === "boolean") {
      val = val === true || val === "true" || val === 1;
    } else if (f.type === "number") {
      if (val === "" || val === null) val = null;
      else {
        const n = Number(val);
        val = Number.isFinite(n) ? n : null;
      }
    } else if (f.type === "date") {
      if (val === "" || val === null) val = null;
      else val = String(val).trim();
    } else if (typeof val === "string") {
      const t = val.trim();
      val = t === "" ? null : t;
    }
    if (val !== undefined) out[f.key] = val;
  }
  if (body.code != null) out.code = String(body.code).trim();
  if (body.name != null) out.name = String(body.name).trim();
  if (body.account_number != null) out.account_number = String(body.account_number).trim();
  if (body.account_name != null) out.account_name = String(body.account_name).trim();
  return out;
}

export async function listReferential(
  resourceId: string,
  opts?: { activeOnly?: boolean; search?: string }
) {
  const config = getReferentialConfig(resourceId);
  if (!config || !isSupabaseAdminConfigured()) {
    return { items: [], error: config ? "Supabase non configuré" : "Référentiel inconnu" };
  }

  const admin = createAdminClient();
  let q = admin.from(config.table).select("*").order("sort_order", { ascending: true });

  if (opts?.activeOnly) q = q.eq("is_active", true);

  const { data, error } = await q;
  if (error) return { items: [], error: error.message };

  let items = (data ?? []) as Record<string, unknown>[];
  const search = opts?.search?.trim().toLowerCase();
  if (search) {
    items = items.filter((row) => {
      const code = String(row[config.codeKey] ?? "").toLowerCase();
      const name = String(row[config.nameKey] ?? "").toLowerCase();
      return code.includes(search) || name.includes(search);
    });
  }

  return { items, config };
}

export async function createReferential(resourceId: string, body: Record<string, unknown>) {
  const config = getReferentialConfig(resourceId);
  if (!config || !isSupabaseAdminConfigured()) {
    return { ok: false, error: "Référentiel inconnu ou Supabase non configuré" };
  }

  const payload = sanitizePayload(body, config.fields);
  const codeVal = payload[config.codeKey];
  const nameVal = payload[config.nameKey];
  if (!codeVal || !nameVal) {
    return { ok: false, error: "Code et libellé obligatoires." };
  }

  const admin = createAdminClient();
  const { data, error } = await admin.from(config.table).insert(payload).select().single();
  if (error) return { ok: false, error: error.message };
  return { ok: true, item: data };
}

export async function updateReferential(
  resourceId: string,
  id: string,
  body: Record<string, unknown>
) {
  const config = getReferentialConfig(resourceId);
  if (!config || !isSupabaseAdminConfigured()) {
    return { ok: false, error: "Référentiel inconnu" };
  }

  const payload = sanitizePayload(body, config.fields);
  const admin = createAdminClient();
  const { error } = await admin.from(config.table).update(payload).eq("id", id);
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function deleteReferential(resourceId: string, id: string) {
  const config = getReferentialConfig(resourceId);
  if (!config || !isSupabaseAdminConfigured()) {
    return { ok: false, error: "Référentiel inconnu" };
  }

  const admin = createAdminClient();
  const { error } = await admin.from(config.table).delete().eq("id", id);
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function loadEmployeeFormReferentials() {
  if (!isSupabaseAdminConfigured()) {
    return { options: {} as Record<string, { value: string; label: string }[]>, error: "unconfigured" };
  }

  const options: Record<string, { value: string; label: string }[]> = {};

  await Promise.all(
    EMPLOYEE_FORM_REFERENTIALS.map(async (resId) => {
      const { items, config } = await listReferential(resId, { activeOnly: true });
      if (!config) return;
      options[resId] = items.map((row) => ({
        value: String(row[config.nameKey] ?? row[config.codeKey] ?? ""),
        label: `${row[config.codeKey] ?? ""} — ${row[config.nameKey] ?? ""}`.replace(/^ — | — $/g, "").trim(),
      }));
    })
  );

  return { options };
}

/** Options avec id comme value (formulaires paramétrage FK) */
export async function loadSettingsLookups() {
  if (!isSupabaseAdminConfigured()) {
    return {} as Record<string, { value: string; label: string }[]>;
  }

  const idResources = ["departments", "categories", "projects"] as const;
  const lookups: Record<string, { value: string; label: string }[]> = {};

  for (const resId of idResources) {
    const { items, config } = await listReferential(resId, { activeOnly: true });
    if (!config) continue;
    lookups[resId] = items.map((row) => ({
      value: String(row.id),
      label: `${row[config.codeKey]} — ${row[config.nameKey]}`,
    }));
  }

  return lookups;
}

export async function loadAllReferentialsForSettings() {
  const bundle: Record<string, Record<string, unknown>[]> = {};
  for (const tab of HR_REFERENTIAL_TABS) {
    const { items } = await listReferential(tab.id, { activeOnly: false });
    bundle[tab.id] = items;
  }
  return bundle;
}
