import { NextResponse } from "next/server";
import { getStaffSessionFromRequest } from "@/lib/auth/require-staff";
import {
  BACK_OFFICE_ROLES,
  canManageUsers,
} from "@/lib/auth/staff-roles";
import { createAdminClient, isSupabaseAdminConfigured } from "@/lib/supabase/admin";
import { loadStaffById, loadStaffList } from "@/lib/hr/data";
import { pickKeys } from "@/lib/hr/staff-complete/sanitize";
import { saveStaffCompleteProfile } from "@/lib/hr/staff-complete/repository";

export const runtime = "nodejs";

const PROFILE_INSERT_KEYS = [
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

export async function GET(request: Request) {
  const session = await getStaffSessionFromRequest();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const id = new URL(request.url).searchParams.get("id");
  if (id) {
    const data = await loadStaffById(id);
    return NextResponse.json({ ok: true, ...data });
  }

  const includeInactive = new URL(request.url).searchParams.get("include_inactive") === "true";
  const data = await loadStaffList({ includeInactive });
  return NextResponse.json({ ok: true, ...data });
}

export async function POST(request: Request) {
  const session = await getStaffSessionFromRequest();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!canManageUsers(session.role)) {
    return NextResponse.json({ error: "Accès refusé : admin requis." }, { status: 403 });
  }
  if (!isSupabaseAdminConfigured()) {
    return NextResponse.json({ error: "Supabase non configuré." }, { status: 503 });
  }

  const body = await request.json();
  const first_name = String(body.first_name ?? "").trim();
  const last_name = String(body.last_name ?? "").trim();
  const email = String(body.email ?? "").trim().toLowerCase();
  const role = String(body.role ?? "assistant").trim();
  const temporary_password = String(body.temporary_password ?? "");

  if (!first_name || !last_name) {
    return NextResponse.json({ error: "Prénom et nom obligatoires." }, { status: 400 });
  }
  if (!email) {
    return NextResponse.json({ error: "Email obligatoire." }, { status: 400 });
  }
  if (!(BACK_OFFICE_ROLES as readonly string[]).includes(role)) {
    return NextResponse.json({ error: "Rôle invalide." }, { status: 400 });
  }
  if (temporary_password.length < 8) {
    return NextResponse.json({ error: "Mot de passe temporaire : 8 caractères minimum." }, { status: 400 });
  }

  const admin = createAdminClient();

  const { data: existing } = await admin.from("staff_profiles").select("id").eq("email", email).maybeSingle();
  if (existing) {
    return NextResponse.json({ error: "Email déjà utilisé." }, { status: 409 });
  }

  const { data: authData, error: authError } = await admin.auth.admin.createUser({
    email,
    password: temporary_password,
    email_confirm: true,
    user_metadata: { first_name, last_name, role },
  });

  if (authError || !authData.user) {
    return NextResponse.json({ error: authError?.message ?? "Création Auth impossible." }, { status: 400 });
  }

  const userId = authData.user.id;
  const full_name =
    String(body.full_name ?? "").trim() || `${first_name} ${last_name}`.trim();

  const profilePayload = pickKeys(body, PROFILE_INSERT_KEYS);
  profilePayload.id = userId;
  profilePayload.first_name = first_name;
  profilePayload.last_name = last_name;
  profilePayload.email = email;
  profilePayload.role = role;
  profilePayload.full_name = full_name;
  profilePayload.is_active =
    body.is_active !== false &&
    body.employee_status !== "inactive" &&
    body.employee_status !== "exited";

  if (profilePayload.job_title && !profilePayload.position) {
    profilePayload.position = profilePayload.job_title;
  }

  const { error: profileError } = await admin.from("staff_profiles").insert(profilePayload);

  if (profileError) {
    await admin.auth.admin.deleteUser(userId);
    return NextResponse.json({ error: profileError.message }, { status: 500 });
  }

  const saveResult = await saveStaffCompleteProfile(userId, body, session.userId);
  if (!saveResult.ok) {
    await admin.from("staff_profiles").delete().eq("id", userId);
    await admin.auth.admin.deleteUser(userId);
    return NextResponse.json({ error: saveResult.error }, { status: 500 });
  }

  await admin.from("staff_history").insert({
    staff_id: userId,
    action_type: "employee_created",
    field_name: null,
    old_value: null,
    new_value: full_name,
    changed_by: session.userId,
    notes: "Création collaborateur",
  });

  return NextResponse.json({ ok: true, id: userId }, { status: 201 });
}

export async function PATCH(request: Request) {
  const session = await getStaffSessionFromRequest();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!canManageUsers(session.role)) {
    return NextResponse.json({ error: "Accès refusé : admin requis." }, { status: 403 });
  }
  if (!isSupabaseAdminConfigured()) {
    return NextResponse.json({ error: "Supabase non configuré." }, { status: 503 });
  }

  const body = await request.json();
  const id = body.id as string;
  if (!id) {
    return NextResponse.json({ error: "id requis" }, { status: 400 });
  }

  const saveResult = await saveStaffCompleteProfile(id, body, session.userId);
  if (!saveResult.ok) {
    return NextResponse.json({ error: saveResult.error }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}

export async function DELETE(request: Request) {
  const session = await getStaffSessionFromRequest();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!canManageUsers(session.role)) {
    return NextResponse.json({ error: "Accès refusé : admin requis." }, { status: 403 });
  }

  const id = new URL(request.url).searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "id requis" }, { status: 400 });
  }

  const action = new URL(request.url).searchParams.get("action") ?? "deactivate";

  if (!isSupabaseAdminConfigured()) {
    return NextResponse.json({ error: "Supabase non configuré." }, { status: 503 });
  }

  const admin = createAdminClient();

  if (action === "reactivate") {
    const { error } = await admin
      .from("staff_profiles")
      .update({ is_active: true, employee_status: "active", updated_at: new Date().toISOString() })
      .eq("id", id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true });
  }

  const { error } = await admin
    .from("staff_profiles")
    .update({ is_active: false, employee_status: "inactive", updated_at: new Date().toISOString() })
    .eq("id", id);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
