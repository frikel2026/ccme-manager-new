const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

const DATE_KEYS = new Set([
  "cin_expiry_date",
  "birth_date",
  "internship_start_date",
  "internship_end_date",
  "hire_date",
  "seniority_date",
  "contract_start_date",
  "contract_end_date",
  "exit_date",
  "trial_start_date",
  "trial_end_date",
  "effective_date",
  "cnss_affiliation_date",
  "cimr_affiliation_date",
  "issue_date",
  "expiry_date",
  "start_date",
  "end_date",
  "next_reminder_date",
]);

const NUMERIC_KEYS = new Set([
  "hourly_rate",
  "seniority_days",
  "seniority_rate",
  "children_count",
  "adult_children_count",
  "minor_children_count",
  "dependent_children_count",
  "allowance_children_count",
  "tax_deductions",
  "base_salary",
  "net_pay",
  "rounding_amount",
  "fixed_bonus",
  "variable_bonus",
  "allowances",
  "benefits_in_kind",
  "deductions",
  "second_bank_percentage",
  "fixed_ir_rate",
  "percentage",
  "client_id",
]);

const BOOLEAN_KEYS = new Set([
  "is_active",
  "spouse_dependent",
  "zero_balance",
  "has_amo",
  "without_cnss",
  "without_cnss_ceiling",
  "without_amo",
  "without_employer_cnss",
  "without_employer_amo",
  "without_tfp",
  "without_ir",
  "without_employee_amo",
  "without_employee_ippe",
  "without_employer_ippe",
]);

function isEmpty(val: unknown): boolean {
  if (val === null || val === undefined) return true;
  if (typeof val === "string" && val.trim() === "") return true;
  return false;
}

export function sanitizeField(key: string, val: unknown): unknown {
  if (BOOLEAN_KEYS.has(key)) {
    if (isEmpty(val)) return false;
    return val === true || val === "true" || val === 1 || val === "1";
  }

  if (DATE_KEYS.has(key)) {
    if (isEmpty(val)) return null;
    const s = String(val).trim();
    return DATE_RE.test(s) ? s : null;
  }

  if (NUMERIC_KEYS.has(key)) {
    if (isEmpty(val)) return null;
    const n = Number(val);
    return Number.isFinite(n) ? n : null;
  }

  if (typeof val === "string") {
    const t = val.trim();
    return t === "" ? null : t;
  }

  return val;
}

export function pickKeys(
  body: Record<string, unknown>,
  keys: readonly string[]
): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const key of keys) {
    if (body[key] === undefined) continue;
    if (key === "hr_metadata" && body[key] != null && typeof body[key] === "object") {
      out[key] = body[key];
      continue;
    }
    out[key] = sanitizeField(key, body[key]);
  }
  return out;
}

export function normalizeEmployeeStatus(
  employee_status?: string | null,
  is_active?: boolean
): string {
  if (employee_status) return employee_status;
  return is_active === false ? "inactive" : "active";
}
