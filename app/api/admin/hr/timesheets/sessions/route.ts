import { NextResponse } from "next/server";
import { getStaffSessionFromRequest } from "@/lib/auth/require-staff";
import { createAdminClient, isSupabaseAdminConfigured } from "@/lib/supabase/admin";
import { hoursFromSeconds } from "@/lib/hr/engines/timesheet";
import { createTacheHeuresEntry } from "@/lib/hr/timesheet/tache-heures-repository";
import { apiBodyToTacheHeuresInput } from "@/lib/hr/timesheet/tache-heures-mapper";
import { canManageTimesheets } from "@/lib/hr/timesheet/permissions";
import { canAccessStaff, resolveTimesheetAccess } from "@/lib/hr/timesheet/team";
import { getCategoryByCode } from "@/lib/hr/timesheet/categories";
import {
  coerceSessionLinkFields,
  logSessionLinkDebug,
  resolveAndValidateSessionLinks,
  type ResolvedSessionLinks,
} from "@/lib/hr/timesheet/ensure-links";

export const runtime = "nodejs";

async function buildSessionInsertFields(
  admin: ReturnType<typeof createAdminClient>,
  body: Record<string, unknown>,
  opts: { strict: boolean }
) {
  const categoryCode = (body.category_code as string) ?? "comptabilite";
  const category = await getCategoryByCode(categoryCode);
  const isBillable = body.is_billable ?? body.billable ?? category?.isBillableDefault ?? true;

  const resolved = await resolveAndValidateSessionLinks(admin, body);
  if (!resolved.ok) {
    if (opts.strict) return { error: resolved };
    return { fields: null, error: resolved };
  }

  return {
    fields: {
      ...resolved.fields,
      category_code: categoryCode,
      subcategory: (body.subcategory as string) || null,
      description: (body.description as string) || null,
      billable: Boolean(isBillable),
      billing_status:
        (body.billing_status as string) ?? (isBillable ? "non_facture" : "non_facturable"),
    },
    warnings: resolved.fields.warnings,
  };
}

export async function GET(request: Request) {
  const session = await getStaffSessionFromRequest();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!canManageTimesheets(session.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  if (!isSupabaseAdminConfigured()) {
    return NextResponse.json({ ok: true, session: null, source: "unconfigured" });
  }

  const staffId =
    new URL(request.url).searchParams.get("staff_id") ??
    (session.userId !== "dev-bypass" ? session.userId : null);

  if (!staffId) return NextResponse.json({ ok: true, session: null });

  const admin = createAdminClient();
  const { data } = await admin
    .from("timesheet_sessions")
    .select("*")
    .eq("staff_id", staffId)
    .in("status", ["running", "paused"])
    .maybeSingle();

  return NextResponse.json({ ok: true, session: data });
}

export async function POST(request: Request) {
  const session = await getStaffSessionFromRequest();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!canManageTimesheets(session.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await request.json();
  const action = body.action as "start" | "pause" | "resume" | "stop";

  if (!isSupabaseAdminConfigured()) {
    return NextResponse.json({ ok: true, session: null, source: "unconfigured" });
  }

  const scope = await resolveTimesheetAccess(session.userId, session.role);
  const staffId = body.staff_id ?? session.userId;

  if (!staffId || staffId === "dev-bypass") {
    return NextResponse.json({ error: "staff_id requis" }, { status: 400 });
  }
  if (!canAccessStaff(scope, staffId)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const admin = createAdminClient();
  const category = await getCategoryByCode(body.category_code ?? "comptabilite");
  const isBillable = body.is_billable ?? body.billable ?? category?.isBillableDefault ?? true;

  if (action === "start") {
    if (isBillable && !body.client_id) {
      return NextResponse.json(
        { error: "Un client est requis pour un temps facturable." },
        { status: 400 }
      );
    }

    const built = await buildSessionInsertFields(admin, body, { strict: true });
    if (built.error) {
      logSessionLinkDebug("start rejected", body, built.error.debug);
      return NextResponse.json(
        { error: built.error.message, debug: built.error.debug },
        { status: 400 }
      );
    }

    const {
      category_code,
      subcategory,
      description,
      billable,
      billing_status,
      warnings: _builtWarnings,
      ...linkOnly
    } = built.fields!;

    const coerced = await coerceSessionLinkFields(
      admin,
      { ...linkOnly, warnings: _builtWarnings ?? [] },
      {
        createTaskIfMissing: true,
        strict: true,
      }
    );
    if (!coerced.ok) {
      logSessionLinkDebug("start coerce rejected", body, coerced.debug);
      return NextResponse.json(
        { error: coerced.message, debug: coerced.debug },
        { status: 400 }
      );
    }

    const { warnings, ...safeLinks } = coerced.fields;
    const { task_id, mission_id, mission_label, task_label, ...linkFields } = safeLinks;

    await admin
      .from("timesheet_sessions")
      .update({ status: "stopped", stopped_at: new Date().toISOString() })
      .eq("staff_id", staffId)
      .in("status", ["running", "paused"]);

    const { data, error } = await admin
      .from("timesheet_sessions")
      .insert({
        staff_id: staffId,
        status: "running",
        ...linkFields,
        mission_id,
        task_id,
        mission_label,
        task_label,
        category_code,
        subcategory,
        description,
        billable,
        billing_status,
        task_type: body.task_type ?? "general",
        time_category: category?.isProductive ? "productive" : "non_productive",
      })
      .select("*")
      .single();

    if (error) {
      logSessionLinkDebug("start insert failed", body, {
        mission_id,
        task_id,
        pg_error: error.message,
      });
      return NextResponse.json({ error: error.message, debug: { mission_id, task_id } }, { status: 500 });
    }

    return NextResponse.json({ ok: true, session: data, warnings });
  }

  const { data: existing } = await admin
    .from("timesheet_sessions")
    .select("*")
    .eq("staff_id", staffId)
    .in("status", ["running", "paused"])
    .maybeSingle();

  if (!existing) {
    return NextResponse.json({ error: "Aucune session active" }, { status: 404 });
  }

  const now = new Date();
  let accumulated = existing.accumulated_seconds;
  if (existing.status === "running") {
    const ref = new Date(existing.paused_at ?? existing.started_at);
    accumulated += Math.floor((now.getTime() - ref.getTime()) / 1000);
  }

  const bodySeconds = Number(body.accumulated_seconds);
  if (Number.isFinite(bodySeconds) && bodySeconds > accumulated) {
    accumulated = Math.floor(bodySeconds);
  }

  const mergedBody = {
    ...existing,
    ...body,
    client_id: body.client_id ?? existing.client_id,
    mission_id: body.mission_id ?? existing.mission_id,
    task_id: body.task_id ?? existing.task_id,
  };

  const built = await buildSessionInsertFields(admin, mergedBody, { strict: action === "pause" });

  const sessionMeta = {
    category_code:
      (built.fields?.category_code as string) ??
      (existing.category_code as string) ??
      (body.category_code as string) ??
      "comptabilite",
    subcategory: (built.fields?.subcategory ?? existing.subcategory ?? null) as string | null,
    description: (built.fields?.description ?? existing.description ?? null) as string | null,
    billable: Boolean(built.fields?.billable ?? existing.billable ?? true),
    billing_status: (built.fields?.billing_status ??
      existing.billing_status ??
      "non_facture") as string,
  };

  const baseLinkFields: ResolvedSessionLinks = built.fields
    ? {
        client_id: built.fields.client_id,
        dossier_id: built.fields.dossier_id,
        obligation_id: built.fields.obligation_id,
        formality_id: built.fields.formality_id,
        obligation_code: built.fields.obligation_code,
        obligation_label: built.fields.obligation_label,
        obligation_category: built.fields.obligation_category,
        mission_id: built.fields.mission_id,
        mission_label: built.fields.mission_label,
        task_id: built.fields.task_id,
        task_label: built.fields.task_label,
        warnings: built.fields.warnings,
      }
    : {
        client_id: existing.client_id as number | string | null,
        dossier_id: existing.dossier_id as string | null,
        obligation_id: existing.obligation_id as string | null,
        formality_id: existing.formality_id as string | null,
        obligation_code: existing.obligation_code as string | null,
        obligation_label: existing.obligation_label as string | null,
        obligation_category: existing.obligation_category as string | null,
        mission_id: existing.mission_id as string | null,
        mission_label: existing.mission_label as string | null,
        task_id: existing.task_id as string | null,
        task_label: existing.task_label as string | null,
        warnings: [],
      };

  const coerced = await coerceSessionLinkFields(admin, baseLinkFields, {
    createTaskIfMissing: false,
    strict: false,
  });
  const { warnings: _sessionWarnings, ...safeLinks } = coerced.ok ? coerced.fields : baseLinkFields;
  const linkFields = { ...safeLinks, ...sessionMeta };

  if (action === "pause") {
    const { data, error } = await admin
      .from("timesheet_sessions")
      .update({
        status: "paused",
        paused_at: now.toISOString(),
        accumulated_seconds: accumulated,
        ...linkFields,
      })
      .eq("id", existing.id)
      .select("*")
      .single();
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true, session: data });
  }

  if (action === "resume") {
    const { data, error } = await admin
      .from("timesheet_sessions")
      .update({
        status: "running",
        paused_at: null,
        accumulated_seconds: accumulated,
      })
      .eq("id", existing.id)
      .select("*")
      .single();
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true, session: data });
  }

  const durationMinutes = Math.max(1, Math.round(accumulated / 60));
  const hours = hoursFromSeconds(accumulated);

  const entryResult = await createTacheHeuresEntry({
    ...apiBodyToTacheHeuresInput(
      {
        ...body,
        client_id: linkFields.client_id,
        dossier_id: linkFields.dossier_id,
        obligation_id: body.obligation_id ?? linkFields.obligation_id,
        formality_id: linkFields.formality_id ?? linkFields.obligation_id,
        fiscal_obligation_id:
          (body.fiscal_obligation_id as string) ?? undefined,
        obligation_code: linkFields.obligation_code,
        obligation_label: linkFields.obligation_label,
        obligation_category: linkFields.obligation_category,
        mission_id: linkFields.mission_id,
        task_id: linkFields.task_id,
        category_code: linkFields.category_code,
        subcategory: linkFields.subcategory,
        description: linkFields.description,
        is_billable: linkFields.billable,
        worked_on: now.toISOString().slice(0, 10),
        hours,
        duration_minutes: durationMinutes,
        started_at: existing.started_at,
        ended_at: now.toISOString(),
        is_timer_entry: true,
      },
      staffId
    ),
    startTime: existing.started_at as string,
    endTime: now.toISOString(),
    mode: "chrono",
  });

  if (!entryResult.ok) {
    logSessionLinkDebug("stop entry failed", body, { error: entryResult.error });
    return NextResponse.json({ error: entryResult.error }, { status: 500 });
  }

  const { data: stopped } = await admin
    .from("timesheet_sessions")
    .update({
      status: "stopped",
      stopped_at: now.toISOString(),
      accumulated_seconds: accumulated,
      tache_heures_id: entryResult.id,
    })
    .eq("id", existing.id)
    .select("*")
    .single();

  return NextResponse.json({
    ok: true,
    session: stopped,
    timesheet: { id: entryResult.id, hours, durationMinutes },
  });
}
