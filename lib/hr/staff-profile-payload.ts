/**
 * Colonnes autorisées sur public.staff_profiles (aligné migration 031).
 * Sanitisation : jamais envoyer "" vers date/numeric/text optionnel.
 */

export const STAFF_PROFILE_COLUMNS = [
  "id",
  "first_name",
  "last_name",
  "email",
  "role",
  "is_active",
  "organization_id",
  "department",
  "job_title",
  "position",
  "phone",
  "hire_date",
  "hourly_rate",
  "avatar_url",
  "manager_id",
  "hr_metadata",
  "created_at",
  "updated_at",
] as const;

const DATE_COLUMNS = new Set(["hire_date"]);
const NUMERIC_COLUMNS = new Set(["hourly_rate"]);
const TEXT_OPTIONAL_COLUMNS = new Set([
  "department",
  "job_title",
  "position",
  "phone",
  "avatar_url",
  "manager_id",
]);

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

const ALLOWED = new Set<string>(STAFF_PROFILE_COLUMNS);

function isEmpty(val: unknown): boolean {
  if (val === null || val === undefined) return true;
  if (typeof val === "string" && val.trim() === "") return true;
  return false;
}

/** Convertit les valeurs vides ; valide les dates (YYYY-MM-DD). */
export function sanitizeStaffFieldValue(
  key: string,
  val: unknown
): unknown {
  if (DATE_COLUMNS.has(key)) {
    if (isEmpty(val)) return null;
    const s = String(val).trim();
    return DATE_RE.test(s) ? s : null;
  }

  if (NUMERIC_COLUMNS.has(key)) {
    if (isEmpty(val)) return null;
    const n = Number(val);
    return Number.isFinite(n) ? n : null;
  }

  if (TEXT_OPTIONAL_COLUMNS.has(key)) {
    if (isEmpty(val)) return null;
    return String(val).trim();
  }

  if (typeof val === "string") {
    return val.trim();
  }

  return val;
}

/** Mappe les alias du formulaire français vers les colonnes DB. */
export function normalizeStaffFormBody(body: Record<string, unknown>): Record<string, unknown> {
  const out = { ...body };

  if (out.service != null && out.department == null) {
    out.department = out.service;
  }
  if (out.poste != null && out.job_title == null) {
    out.job_title = out.poste;
  }
  if (out.position != null && out.job_title == null) {
    out.job_title = out.position;
  }

  delete out.service;
  delete out.poste;
  delete out.temporary_password;
  delete out.cnss_number;
  delete out.cin_number;
  delete out.salary_base;
  delete out.address;
  delete out.emergency_contact;
  delete out.status;

  return out;
}

export function pickStaffProfilePayload(
  body: Record<string, unknown>,
  extra?: Record<string, unknown>
): Record<string, unknown> {
  const normalized = normalizeStaffFormBody(body);
  const payload: Record<string, unknown> = {};

  const sources = [extra ?? {}, normalized];
  for (const source of sources) {
    for (const key of Object.keys(source)) {
      if (!ALLOWED.has(key)) continue;
      const raw = source[key];
      if (raw === undefined) continue;
      payload[key] = sanitizeStaffFieldValue(key, raw);
    }
  }

  if (payload.job_title != null && payload.position == null) {
    payload.position = payload.job_title;
  }

  return payload;
}

/** employee_profiles — champs optionnels + dates contrat */
const EMPLOYEE_PROFILE_DATE_COLUMNS = new Set(["contract_start", "contract_end"]);
const EMPLOYEE_PROFILE_NUMERIC = new Set(["salary_base", "leave_balance_annual", "leave_balance_sick"]);
const EMPLOYEE_PROFILE_TEXT = new Set([
  "cnss_number",
  "cin_number",
  "address",
  "emergency_contact",
  "contract_type",
  "internal_notes",
]);

export function pickEmployeeProfilePayload(
  body: Record<string, unknown>,
  staffId: string
): Record<string, unknown> {
  const payload: Record<string, unknown> = { staff_id: staffId };

  const allKeys = [
    ...EMPLOYEE_PROFILE_DATE_COLUMNS,
    ...EMPLOYEE_PROFILE_NUMERIC,
    ...EMPLOYEE_PROFILE_TEXT,
  ];

  for (const key of allKeys) {
    if (body[key] === undefined) continue;
    let val: unknown = body[key];
    if (EMPLOYEE_PROFILE_DATE_COLUMNS.has(key)) {
      val = isEmpty(val) ? null : DATE_RE.test(String(val).trim()) ? String(val).trim() : null;
    } else if (EMPLOYEE_PROFILE_NUMERIC.has(key)) {
      val = isEmpty(val) ? null : Number(val);
      if (typeof val === "number" && !Number.isFinite(val)) val = null;
    } else if (EMPLOYEE_PROFILE_TEXT.has(key)) {
      val = isEmpty(val) ? null : String(val).trim();
    }
    if (val !== undefined && val !== null) {
      payload[key] = val;
    }
  }

  return payload;
}
