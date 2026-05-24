import type { StaffCompleteProfile } from "./types";
import { formToCompensation } from "./repository";

export const SOCIAL_FLAGS = [
  { key: "has_amo", label: "AMO" },
  { key: "without_cnss", label: "Sans CNSS" },
  { key: "without_cnss_ceiling", label: "Sans plafond CNSS" },
  { key: "without_amo", label: "Sans AMO" },
  { key: "without_employer_cnss", label: "Sans part patronale CNSS" },
  { key: "without_employer_amo", label: "Sans part patronale AMO" },
  { key: "without_tfp", label: "Sans TFP" },
  { key: "without_ir", label: "Sans IR" },
  { key: "without_employee_amo", label: "Sans participation AMO" },
  { key: "without_employee_ippe", label: "Sans participation IPPE" },
  { key: "without_employer_ippe", label: "Sans part patronale IPPE" },
] as const;

export function createEmptyGeneralState(): Record<string, string> {
  return {
    first_name: "",
    last_name: "",
    full_name: "",
    email: "",
    role: "assistant",
    employee_code: "",
    matricule: "",
    tax_identifier: "",
    cin: "",
    cin_expiry_date: "",
    personal_email: "",
    phone: "",
    mobile: "",
    home_phone: "",
    address: "",
    city: "",
    postal_code: "",
    country: "Maroc",
    employee_status: "active",
    employee_type: "employee",
    birth_date: "",
    birth_place: "",
    internship_start_date: "",
    internship_end_date: "",
    hire_date: "",
    seniority_date: "",
    seniority_days: "",
    seniority_rate: "",
    contract_start_date: "",
    contract_end_date: "",
    exit_date: "",
    exit_reason: "",
    trial_start_date: "",
    trial_end_date: "",
    contract_type: "",
    department: "",
    section: "",
    job_title: "",
    position: "",
    category: "",
    group_name: "",
    manager_id: "",
    leave_type: "",
    payroll_type: "",
    assigned_clients: "",
    assigned_dossiers: "",
    assigned_obligations: "",
    gender: "",
    nationality: "Marocaine",
    marital_status: "",
    children_count: "",
    adult_children_count: "",
    minor_children_count: "",
    dependent_children_count: "",
    allowance_children_count: "",
    tax_deductions: "",
    spouse_dependent: "false",
    temporary_password: "",
  };
}

export function profileToGeneralState(p: StaffCompleteProfile): Record<string, string> {
  const s = (v: unknown) => (v == null ? "" : String(v));
  const meta = p.hr_metadata;
  return {
    ...createEmptyGeneralState(),
    first_name: s(p.first_name),
    last_name: s(p.last_name),
    full_name: s(p.full_name),
    email: s(p.email),
    role: s(p.role),
    employee_code: s(p.employee_code),
    matricule: s(p.matricule),
    tax_identifier: s(p.tax_identifier),
    cin: s(p.cin),
    cin_expiry_date: s(p.cin_expiry_date),
    personal_email: s(p.personal_email),
    phone: s(p.phone),
    mobile: s(p.mobile),
    home_phone: s(p.home_phone),
    address: s(p.address),
    city: s(p.city),
    postal_code: s(p.postal_code),
    country: s(p.country ?? "Maroc"),
    employee_status: s(p.employee_status ?? (p.is_active ? "active" : "inactive")),
    employee_type: s(p.employee_type ?? "employee"),
    birth_date: s(p.birth_date),
    birth_place: s(p.birth_place),
    internship_start_date: s(p.internship_start_date),
    internship_end_date: s(p.internship_end_date),
    hire_date: s(p.hire_date),
    seniority_date: s(p.seniority_date),
    seniority_days: s(p.seniority_days),
    seniority_rate: s(p.seniority_rate),
    contract_start_date: s(p.contract_start_date),
    contract_end_date: s(p.contract_end_date),
    exit_date: s(p.exit_date),
    exit_reason: s(p.exit_reason),
    trial_start_date: s(p.trial_start_date),
    trial_end_date: s(p.trial_end_date),
    contract_type: s(p.contract_type),
    department: s(p.department),
    section: s(p.section),
    job_title: s(p.job_title),
    position: s(p.position ?? p.job_title),
    category: s(p.category),
    group_name: s(p.group_name),
    manager_id: s(p.manager_id),
    leave_type: s(p.leave_type),
    assigned_clients: s(meta?.assigned_clients),
    assigned_dossiers: s(meta?.assigned_dossiers),
    assigned_obligations: s(meta?.assigned_obligations),
    payroll_type: s(meta?.payroll_type),
    gender: s(p.gender),
    nationality: s(p.nationality ?? "Marocaine"),
    marital_status: s(p.marital_status),
    children_count: s(p.children_count),
    adult_children_count: s(p.adult_children_count),
    minor_children_count: s(p.minor_children_count),
    dependent_children_count: s(p.dependent_children_count),
    allowance_children_count: s(p.allowance_children_count),
    tax_deductions: s(p.tax_deductions),
    spouse_dependent: p.spouse_dependent ? "true" : "false",
    temporary_password: "",
  };
}

export function socialToForm(s: StaffCompleteProfile["social"]): Record<string, string> {
  const base: Record<string, string> = {
    cnss_number: "",
    cnss_affiliation_date: "",
    cimr_number: "",
    cimr_affiliation_date: "",
    fixed_ir_rate: "",
    social_regime: "",
    retirement_fund: "",
    work_accident_insurance: "",
    has_amo: "true",
    without_cnss: "false",
    without_cnss_ceiling: "false",
    without_amo: "false",
    without_employer_cnss: "false",
    without_employer_amo: "false",
    without_tfp: "false",
    without_ir: "false",
    without_employee_amo: "false",
    without_employee_ippe: "false",
    without_employer_ippe: "false",
  };
  if (!s) return base;
  for (const [k, v] of Object.entries(s)) {
    if (v == null) continue;
    base[k] = typeof v === "boolean" ? (v ? "true" : "false") : String(v);
  }
  return base;
}

export function socialFormToPayload(form: Record<string, string>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(form)) {
    if (k.startsWith("without_") || k === "has_amo") {
      out[k] = v === "true";
    } else {
      out[k] = v === "" ? null : v;
    }
  }
  return out;
}

export function arabicToForm(a: StaffCompleteProfile["arabic"]): Record<string, string> {
  const keys = [
    "arabic_last_name",
    "arabic_first_name",
    "arabic_address",
    "arabic_city",
    "arabic_cin",
    "arabic_phone",
    "arabic_email",
    "arabic_marital_status",
    "arabic_birth_date",
    "arabic_birth_place",
    "arabic_hire_date",
    "arabic_position",
    "arabic_salary",
    "arabic_cnss_number",
  ];
  const out: Record<string, string> = {};
  for (const k of keys) out[k] = a?.[k as keyof typeof a] != null ? String(a[k as keyof typeof a]) : "";
  return out;
}

export function arabicFormToPayload(form: Record<string, string>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(form)) {
    out[k] = v.trim() === "" ? null : v.trim();
  }
  return out;
}

export function notesToForm(n: StaffCompleteProfile["notes"]): Record<string, string> {
  const keys = [
    "internal_notes",
    "observations",
    "alerts",
    "next_reminder_date",
    "internal_evaluation",
    "disciplinary_history",
    "training_history",
  ];
  const out: Record<string, string> = {};
  for (const k of keys) out[k] = n?.[k as keyof typeof n] != null ? String(n[k as keyof typeof n]) : "";
  return out;
}

export function notesFormToPayload(form: Record<string, string>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(form)) {
    out[k] = k === "next_reminder_date" ? (v === "" ? null : v) : v.trim() === "" ? null : v.trim();
  }
  return out;
}

export function buildEmployeeSavePayload(input: {
  general: Record<string, string>;
  compForm: Record<string, string>;
  socialForm: Record<string, string>;
  arabicForm: Record<string, string>;
  notesForm: Record<string, string>;
  documents: unknown[];
  allocations: unknown[];
  canEditSensitive: boolean;
}): Record<string, unknown> {
  const g = input.general;
  const fullName =
    g.full_name?.trim() ||
    `${g.first_name ?? ""} ${g.last_name ?? ""}`.trim() ||
    null;

  const hr_metadata: Record<string, unknown> = {};
  if (g.assigned_clients?.trim()) hr_metadata.assigned_clients = g.assigned_clients.trim();
  if (g.assigned_dossiers?.trim()) hr_metadata.assigned_dossiers = g.assigned_dossiers.trim();
  if (g.assigned_obligations?.trim()) hr_metadata.assigned_obligations = g.assigned_obligations.trim();
  if (g.payroll_type?.trim()) hr_metadata.payroll_type = g.payroll_type.trim();

  const body: Record<string, unknown> = {
    ...g,
    full_name: fullName,
    is_active: g.employee_status !== "inactive" && g.employee_status !== "exited",
    hr_metadata: Object.keys(hr_metadata).length > 0 ? hr_metadata : undefined,
    arabic: arabicFormToPayload(input.arabicForm),
    notes: notesFormToPayload(input.notesForm),
    documents: input.documents,
    allocations: input.allocations,
  };

  delete body.temporary_password;
  delete body.assigned_clients;
  delete body.assigned_dossiers;
  delete body.assigned_obligations;
  delete body.payroll_type;

  if (input.canEditSensitive) {
    body.compensation = formToCompensation(input.compForm);
    body.social = socialFormToPayload(input.socialForm);
  }

  return body;
}
