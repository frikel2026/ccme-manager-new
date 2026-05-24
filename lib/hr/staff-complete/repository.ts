import { createAdminClient, isSupabaseAdminConfigured } from "@/lib/supabase/admin";
import type {
  StaffCompleteProfile,
  StaffCompensation,
  StaffSocialContributions,
  StaffArabicProfile,
  StaffHrNotes,
  StaffDocumentRow,
  StaffCostAllocationRow,
  StaffHistoryRow,
} from "./types";
import { pickKeys, sanitizeField } from "./sanitize";

const PROFILE_KEYS = [
  "first_name",
  "last_name",
  "full_name",
  "email",
  "personal_email",
  "role",
  "is_active",
  "employee_code",
  "matricule",
  "tax_identifier",
  "phone",
  "mobile",
  "home_phone",
  "address",
  "city",
  "country",
  "postal_code",
  "cin",
  "cin_expiry_date",
  "avatar_url",
  "employee_status",
  "employee_type",
  "department",
  "section",
  "job_title",
  "position",
  "category",
  "group_name",
  "manager_id",
  "contract_type",
  "primary_dossier_id",
  "leave_type",
  "birth_date",
  "birth_place",
  "internship_start_date",
  "internship_end_date",
  "hire_date",
  "seniority_date",
  "seniority_days",
  "seniority_rate",
  "contract_start_date",
  "contract_end_date",
  "exit_date",
  "exit_reason",
  "trial_start_date",
  "trial_end_date",
  "gender",
  "nationality",
  "marital_status",
  "children_count",
  "adult_children_count",
  "minor_children_count",
  "dependent_children_count",
  "allowance_children_count",
  "tax_deductions",
  "spouse_dependent",
  "hourly_rate",
  "hr_metadata",
] as const;

function mapProfileRow(
  row: Record<string, unknown>,
  extras: {
    compensation?: StaffCompensation | null;
    social?: StaffSocialContributions | null;
    documents: StaffDocumentRow[];
    allocations: StaffCostAllocationRow[];
    arabic?: StaffArabicProfile | null;
    notes?: StaffHrNotes | null;
    history: StaffHistoryRow[];
    scores?: { productivity: number | null; attendance: number | null };
  }
): StaffCompleteProfile {
  return {
    id: String(row.id),
    first_name: String(row.first_name ?? ""),
    last_name: String(row.last_name ?? ""),
    full_name: (row.full_name as string) ?? null,
    email: String(row.email ?? ""),
    personal_email: (row.personal_email as string) ?? null,
    role: String(row.role ?? "assistant"),
    is_active: row.is_active !== false,
    employee_code: (row.employee_code as string) ?? null,
    matricule: (row.matricule as string) ?? null,
    tax_identifier: (row.tax_identifier as string) ?? null,
    phone: (row.phone as string) ?? null,
    mobile: (row.mobile as string) ?? null,
    home_phone: (row.home_phone as string) ?? null,
    address: (row.address as string) ?? null,
    city: (row.city as string) ?? null,
    country: (row.country as string) ?? null,
    postal_code: (row.postal_code as string) ?? null,
    cin: (row.cin as string) ?? null,
    cin_expiry_date: (row.cin_expiry_date as string) ?? null,
    avatar_url: (row.avatar_url as string) ?? null,
    employee_status: (row.employee_status as string) ?? null,
    employee_type: (row.employee_type as string) ?? null,
    department: (row.department as string) ?? null,
    section: (row.section as string) ?? null,
    job_title: (row.job_title as string) ?? null,
    position: (row.position as string) ?? null,
    category: (row.category as string) ?? null,
    group_name: (row.group_name as string) ?? null,
    manager_id: (row.manager_id as string) ?? null,
    contract_type: (row.contract_type as string) ?? null,
    primary_dossier_id: (row.primary_dossier_id as string) ?? null,
    leave_type: (row.leave_type as string) ?? null,
    birth_date: (row.birth_date as string) ?? null,
    birth_place: (row.birth_place as string) ?? null,
    internship_start_date: (row.internship_start_date as string) ?? null,
    internship_end_date: (row.internship_end_date as string) ?? null,
    hire_date: (row.hire_date as string) ?? null,
    seniority_date: (row.seniority_date as string) ?? null,
    seniority_days: row.seniority_days != null ? Number(row.seniority_days) : null,
    seniority_rate: row.seniority_rate != null ? Number(row.seniority_rate) : null,
    contract_start_date: (row.contract_start_date as string) ?? null,
    contract_end_date: (row.contract_end_date as string) ?? null,
    exit_date: (row.exit_date as string) ?? null,
    exit_reason: (row.exit_reason as string) ?? null,
    trial_start_date: (row.trial_start_date as string) ?? null,
    trial_end_date: (row.trial_end_date as string) ?? null,
    gender: (row.gender as string) ?? null,
    nationality: (row.nationality as string) ?? null,
    marital_status: (row.marital_status as string) ?? null,
    children_count: row.children_count != null ? Number(row.children_count) : null,
    adult_children_count:
      row.adult_children_count != null ? Number(row.adult_children_count) : null,
    minor_children_count:
      row.minor_children_count != null ? Number(row.minor_children_count) : null,
    dependent_children_count:
      row.dependent_children_count != null ? Number(row.dependent_children_count) : null,
    allowance_children_count:
      row.allowance_children_count != null ? Number(row.allowance_children_count) : null,
    tax_deductions: row.tax_deductions != null ? Number(row.tax_deductions) : null,
    spouse_dependent: row.spouse_dependent === true,
    hourly_rate: row.hourly_rate != null ? Number(row.hourly_rate) : null,
    hr_metadata:
      row.hr_metadata && typeof row.hr_metadata === "object"
        ? (row.hr_metadata as Record<string, unknown>)
        : null,
    productivity_score: extras.scores?.productivity ?? null,
    attendance_score: extras.scores?.attendance ?? null,
    compensation: extras.compensation ?? null,
    social: extras.social ?? null,
    documents: extras.documents,
    allocations: extras.allocations,
    arabic: extras.arabic ?? null,
    notes: extras.notes ?? null,
    history: extras.history,
  };
}

export async function loadStaffCompleteProfile(
  id: string
): Promise<{ profile: StaffCompleteProfile | null; error?: string }> {
  if (!isSupabaseAdminConfigured()) {
    return { profile: null, error: "Supabase non configuré" };
  }

  const admin = createAdminClient();
  const { data: row, error } = await admin.from("staff_profiles").select("*").eq("id", id).maybeSingle();

  if (error || !row) {
    return { profile: null, error: error?.message };
  }

  const [
    compRes,
    socialRes,
    docsRes,
    allocRes,
    arabicRes,
    notesRes,
    histRes,
    epRes,
  ] = await Promise.all([
    admin.from("staff_compensation").select("*").eq("staff_id", id).maybeSingle(),
    admin.from("staff_social_contributions").select("*").eq("staff_id", id).maybeSingle(),
    admin.from("staff_documents").select("*").eq("staff_id", id).order("created_at", { ascending: false }),
    admin.from("staff_cost_allocations").select("*").eq("staff_id", id).order("created_at", { ascending: false }),
    admin.from("staff_arabic_profile").select("*").eq("staff_id", id).maybeSingle(),
    admin.from("staff_hr_notes").select("*").eq("staff_id", id).maybeSingle(),
    admin
      .from("staff_history")
      .select("id, action_type, field_name, old_value, new_value, changed_by, changed_at, notes")
      .eq("staff_id", id)
      .order("changed_at", { ascending: false })
      .limit(100),
    admin
      .from("employee_profiles")
      .select("productivity_score, attendance_score, cnss_number, cin_number, salary_base, address")
      .eq("staff_id", id)
      .maybeSingle(),
  ]);

  const history = (histRes.data ?? []) as StaffHistoryRow[];

  const profile = mapProfileRow(row as Record<string, unknown>, {
    compensation: compRes.data as StaffCompensation | null,
    social: socialRes.data
      ? ({
          ...(socialRes.data as StaffSocialContributions),
          cnss_number:
            (socialRes.data as { cnss_number?: string }).cnss_number ??
            (epRes.data?.cnss_number as string | undefined) ??
            null,
        } as StaffSocialContributions)
      : epRes.data?.cnss_number
        ? ({ cnss_number: epRes.data.cnss_number as string } as StaffSocialContributions)
        : null,
    documents: (docsRes.data ?? []) as StaffDocumentRow[],
    allocations: (allocRes.data ?? []) as StaffCostAllocationRow[],
    arabic: arabicRes.data as StaffArabicProfile | null,
    notes: notesRes.data as StaffHrNotes | null,
    history,
    scores: {
      productivity: epRes.data?.productivity_score != null ? Number(epRes.data.productivity_score) : null,
      attendance: epRes.data?.attendance_score != null ? Number(epRes.data.attendance_score) : null,
    },
  });

  if (!profile.cin && epRes.data?.cin_number) {
    profile.cin = String(epRes.data.cin_number);
  }
  if (!profile.address && epRes.data?.address) {
    profile.address = String(epRes.data.address);
  }
  if (!profile.compensation?.base_salary && epRes.data?.salary_base) {
    profile.compensation = {
      ...(profile.compensation ?? {}),
      base_salary: Number(epRes.data.salary_base),
    };
  }

  return { profile };
}

async function logHistory(
  admin: ReturnType<typeof createAdminClient>,
  staffId: string,
  action: string,
  field: string | null,
  oldVal: string | null,
  newVal: string | null,
  changedBy: string | null
) {
  if (oldVal === newVal) return;
  await admin.from("staff_history").insert({
    staff_id: staffId,
    action_type: action,
    field_name: field,
    old_value: oldVal,
    new_value: newVal,
    changed_by: changedBy,
  });
}

export async function saveStaffCompleteProfile(
  id: string,
  body: Record<string, unknown>,
  changedBy: string | null
): Promise<{ ok: boolean; error?: string }> {
  if (!isSupabaseAdminConfigured()) {
    return { ok: false, error: "Supabase non configuré" };
  }

  const admin = createAdminClient();
  const { data: existing } = await admin.from("staff_profiles").select("*").eq("id", id).maybeSingle();
  if (!existing) return { ok: false, error: "Collaborateur introuvable" };

  const profilePayload = pickKeys(body, PROFILE_KEYS);
  if (profilePayload.first_name && profilePayload.last_name && !profilePayload.full_name) {
    profilePayload.full_name = `${profilePayload.first_name} ${profilePayload.last_name}`;
  }
  if (profilePayload.job_title && !profilePayload.position) {
    profilePayload.position = profilePayload.job_title;
  }

  if (body.hr_metadata && typeof body.hr_metadata === "object") {
    const existingMeta =
      existing.hr_metadata && typeof existing.hr_metadata === "object"
        ? (existing.hr_metadata as Record<string, unknown>)
        : {};
    profilePayload.hr_metadata = {
      ...existingMeta,
      ...(body.hr_metadata as Record<string, unknown>),
    };
  }

  if (Object.keys(profilePayload).length > 0) {
    const { error } = await admin.from("staff_profiles").update(profilePayload).eq("id", id);
    if (error) return { ok: false, error: error.message };

    for (const key of Object.keys(profilePayload)) {
      const oldV = existing[key] != null ? String(existing[key]) : null;
      const newV = profilePayload[key] != null ? String(profilePayload[key]) : null;
      await logHistory(admin, id, "profile_update", key, oldV, newV, changedBy);
    }
  }

  if (body.compensation && typeof body.compensation === "object") {
    const comp = pickKeys(body.compensation as Record<string, unknown>, [
      "salary_type",
      "base_salary",
      "hourly_rate",
      "payment_method",
      "bank_name",
      "rib_iban",
      "bank_domiciliation",
      "second_bank_name",
      "second_rib_iban",
      "second_bank_percentage",
      "net_pay",
      "rounding_amount",
      "fixed_bonus",
      "variable_bonus",
      "allowances",
      "benefits_in_kind",
      "deductions",
      "zero_balance",
      "effective_date",
    ]);
    const { error } = await admin.from("staff_compensation").upsert({ staff_id: id, ...comp });
    if (error) return { ok: false, error: error.message };
    await logHistory(admin, id, "compensation_update", "compensation", null, "mis à jour", changedBy);
  }

  if (body.social && typeof body.social === "object") {
    const social = pickKeys(body.social as Record<string, unknown>, [
      "cnss_number",
      "cnss_affiliation_date",
      "cimr_number",
      "cimr_affiliation_date",
      "has_amo",
      "fixed_ir_rate",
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
      "social_regime",
      "retirement_fund",
      "work_accident_insurance",
    ]);
    const { error } = await admin.from("staff_social_contributions").upsert({ staff_id: id, ...social });
    if (error) return { ok: false, error: error.message };
    await logHistory(admin, id, "social_update", "social", null, "mis à jour", changedBy);
  }

  if (body.arabic && typeof body.arabic === "object") {
    const arabic = pickKeys(body.arabic as Record<string, unknown>, [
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
    ]);
    const { error } = await admin.from("staff_arabic_profile").upsert({ staff_id: id, ...arabic });
    if (error) return { ok: false, error: error.message };
  }

  if (body.notes && typeof body.notes === "object") {
    const notes = pickKeys(body.notes as Record<string, unknown>, [
      "internal_notes",
      "observations",
      "alerts",
      "next_reminder_date",
      "internal_evaluation",
      "disciplinary_history",
      "training_history",
    ]);
    const { error } = await admin.from("staff_hr_notes").upsert({ staff_id: id, ...notes });
    if (error) return { ok: false, error: error.message };
  }

  if (Array.isArray(body.documents)) {
    for (const doc of body.documents as Record<string, unknown>[]) {
      const payload = pickKeys(doc, [
        "document_type",
        "document_name",
        "file_url",
        "issue_date",
        "expiry_date",
        "status",
        "notes",
      ]);
      if (!payload.document_type || !payload.document_name) continue;
      if (doc.id) {
        await admin.from("staff_documents").update(payload).eq("id", String(doc.id));
      } else {
        await admin.from("staff_documents").insert({ staff_id: id, ...payload });
        await logHistory(admin, id, "document_add", "document", null, String(payload.document_name), changedBy);
      }
    }
  }

  if (Array.isArray(body.allocations)) {
    await admin.from("staff_cost_allocations").delete().eq("staff_id", id);
    for (const row of body.allocations as Record<string, unknown>[]) {
      const payload = pickKeys(row, [
        "client_id",
        "dossier_id",
        "department",
        "mission",
        "obligation_id",
        "project_name",
        "percentage",
        "start_date",
        "end_date",
        "notes",
      ]);
      if (payload.percentage == null) continue;
      await admin.from("staff_cost_allocations").insert({ staff_id: id, ...payload });
    }
    await logHistory(admin, id, "allocation_update", "allocations", null, "répartition mise à jour", changedBy);
  }

  return { ok: true };
}

export function profileToFormStrings(p: StaffCompleteProfile): Record<string, string> {
  const str = (v: unknown) => (v == null ? "" : String(v));
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(p)) {
    if (k === "compensation" || k === "social" || k === "arabic" || k === "notes" || k === "documents" || k === "allocations" || k === "history") continue;
    if (typeof v === "boolean") out[k] = v ? "true" : "false";
    else out[k] = str(v);
  }
  return out;
}

export function emptyCompensationForm(): Record<string, string> {
  return {
    salary_type: "monthly",
    base_salary: "",
    hourly_rate: "",
    payment_method: "bank_transfer",
    bank_name: "",
    rib_iban: "",
    bank_domiciliation: "",
    second_bank_name: "",
    second_rib_iban: "",
    second_bank_percentage: "",
    net_pay: "",
    rounding_amount: "",
    fixed_bonus: "",
    variable_bonus: "",
    allowances: "",
    benefits_in_kind: "",
    deductions: "",
    zero_balance: "false",
    effective_date: "",
  };
}

export function compensationToForm(c: StaffCompensation | null | undefined): Record<string, string> {
  const base = emptyCompensationForm();
  if (!c) return base;
  for (const k of Object.keys(base)) {
    const v = c[k as keyof StaffCompensation];
    if (v == null) continue;
    base[k] = typeof v === "boolean" ? (v ? "true" : "false") : String(v);
  }
  return base;
}

export function formToCompensation(form: Record<string, string>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(form)) {
    out[k] = sanitizeField(k, v);
  }
  return out;
}
