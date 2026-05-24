import { NextResponse } from "next/server";
import { getStaffSessionFromRequest } from "@/lib/auth/require-staff";
import {
  createTimesheetEntry,
  deleteTimesheetEntry,
  getTimesheetEntryOwner,
  listTimesheetEntries,
  updateTimesheetBillingStatus,
  updateTimesheetEntry,
  updateTimesheetValidation,
} from "@/lib/hr/timesheet/repository";
import {
  createTacheHeuresEntry,
  deleteTacheHeuresEntry,
  getTacheHeuresEntryOwner,
} from "@/lib/hr/timesheet/tache-heures-repository";
import { apiBodyToTacheHeuresInput } from "@/lib/hr/timesheet/tache-heures-mapper";
import { timesheetHasRequiredClient } from "@/lib/hr/timesheet/client-rules";
import {
  canManageTimesheets,
  canValidateTimesheets,
  canViewAllTimesheets,
} from "@/lib/hr/timesheet/permissions";
import { canAccessStaff, resolveTimesheetAccess } from "@/lib/hr/timesheet/team";
import type { BillingStatus, ValidationStatus } from "@/lib/hr/timesheet/types";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const session = await getStaffSessionFromRequest();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!canManageTimesheets(session.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const scope = await resolveTimesheetAccess(session.userId, session.role);
  const { searchParams } = new URL(request.url);
  const limit = Math.min(parseInt(searchParams.get("limit") ?? "50", 10), 200);
  const staffIdParam = searchParams.get("staff_id");
  const from = searchParams.get("from") ?? undefined;
  const to = searchParams.get("to") ?? undefined;

  let staffId: string | undefined;
  let staffIds: string[] | undefined;

  if (staffIdParam) {
    if (!canAccessStaff(scope, staffIdParam)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    staffId = staffIdParam;
  } else if (scope.mode === "self") {
    staffId = scope.userId;
  } else if (scope.mode === "team") {
    staffIds = scope.staffIds ?? undefined;
  }

  const { entries, source } = await listTimesheetEntries({
    staffId,
    staffIds,
    from,
    to,
    limit,
  });

  return NextResponse.json({ ok: true, source, entries, scope: scope.mode });
}

export async function POST(request: Request) {
  const session = await getStaffSessionFromRequest();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!canManageTimesheets(session.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const scope = await resolveTimesheetAccess(session.userId, session.role);
  const body = await request.json();
  const requestedStaff = body.staff_id ?? session.userId;

  if (!canAccessStaff(scope, requestedStaff)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const isBillable = body.is_billable ?? body.billable ?? true;
  if (!timesheetHasRequiredClient(Boolean(isBillable), body.client_id ?? "")) {
    return NextResponse.json(
      { error: "Un client est requis pour un temps facturable." },
      { status: 400 }
    );
  }

  const isTimerEntry = Boolean(body.is_timer_entry);

  const result = isTimerEntry
    ? await createTacheHeuresEntry(apiBodyToTacheHeuresInput(body, requestedStaff))
    : await createTimesheetEntry({
        staffId: requestedStaff,
        createdBy: session.userId,
        clientId: body.client_id,
        dossierId: body.dossier_id,
        obligationId: body.obligation_id,
        formalityId: body.formality_id ?? body.obligation_id,
        obligationCode: body.obligation_code,
        obligationLabel: body.obligation_label,
        obligationCategory: body.obligation_category,
        missionId: body.mission_id,
        taskId: body.task_id,
        categoryCode: body.category_code ?? "comptabilite",
        subcategory: body.subcategory,
        description: body.description,
        workedOn: body.worked_on,
        hours: body.hours,
        durationMinutes: body.duration_minutes,
        startTime: body.start_time ?? body.started_at,
        endTime: body.end_time ?? body.ended_at,
        isBillable: body.is_billable ?? body.billable,
        billingStatus: body.billing_status as BillingStatus | undefined,
        validationStatus: body.validation_status as ValidationStatus | undefined,
        isTimerEntry: false,
      });

  if (!result.ok) return NextResponse.json({ error: result.error }, { status: 500 });
  return NextResponse.json({ ok: true, id: result.id });
}

export async function PATCH(request: Request) {
  const session = await getStaffSessionFromRequest();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!canManageTimesheets(session.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await request.json();
  if (!body.id) {
    return NextResponse.json({ error: "id requis" }, { status: 400 });
  }

  const thOwner = await getTacheHeuresEntryOwner(body.id);
  if (thOwner) {
    return NextResponse.json(
      { error: "Les saisies chronomètre (tache_heures) ne se modifient pas depuis ce formulaire." },
      { status: 400 }
    );
  }

  const ownerId = await getTimesheetEntryOwner(body.id);
  const scope = await resolveTimesheetAccess(session.userId, session.role);
  if (ownerId && !canAccessStaff(scope, ownerId)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const isFullUpdate =
    body.category_code != null ||
    body.duration_minutes != null ||
    body.worked_on != null ||
    body.staff_id != null ||
    body.client_id !== undefined ||
    body.description !== undefined;

  if (isFullUpdate) {
    const isBillable = body.is_billable ?? body.billable;
    if (
      isBillable !== undefined &&
      !timesheetHasRequiredClient(Boolean(isBillable), body.client_id ?? "")
    ) {
      return NextResponse.json(
        { error: "Un client est requis pour un temps facturable." },
        { status: 400 }
      );
    }

    const result = await updateTimesheetEntry(body.id, {
      staffId: body.staff_id,
      clientId: body.client_id,
      dossierId: body.dossier_id,
      obligationId: body.obligation_id,
      formalityId: body.formality_id ?? body.obligation_id,
      obligationCode: body.obligation_code,
      obligationLabel: body.obligation_label,
      obligationCategory: body.obligation_category,
      missionId: body.mission_id,
      taskId: body.task_id,
      categoryCode: body.category_code,
      subcategory: body.subcategory,
      description: body.description,
      workedOn: body.worked_on,
      hours: body.hours,
      durationMinutes: body.duration_minutes,
      startTime: body.start_time ?? body.started_at,
      endTime: body.end_time ?? body.ended_at,
      isBillable: body.is_billable ?? body.billable,
      billingStatus: body.billing_status as BillingStatus | undefined,
      validationStatus: body.validation_status as ValidationStatus | undefined,
    });

    if (!result.ok) return NextResponse.json({ error: result.error }, { status: 500 });
    return NextResponse.json({ ok: true });
  }

  if (body.billing_status) {
    const billingStatus = body.billing_status as BillingStatus;
    if (!["non_facture", "a_facturer", "facture", "non_facturable"].includes(billingStatus)) {
      return NextResponse.json({ error: "Statut de facturation invalide" }, { status: 400 });
    }
    const result = await updateTimesheetBillingStatus(body.id, billingStatus);
    if (!result.ok) return NextResponse.json({ error: result.error }, { status: 500 });
    return NextResponse.json({ ok: true });
  }

  if (body.validation_status) {
    const status = body.validation_status as ValidationStatus;

    if (status === "valide" || status === "rejete") {
      if (!canValidateTimesheets(session.role)) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }
    } else if (status === "soumis") {
      if (
        ownerId !== session.userId &&
        !canViewAllTimesheets(session.role) &&
        !canValidateTimesheets(session.role)
      ) {
        if (!ownerId || !canAccessStaff(scope, ownerId)) {
          return NextResponse.json({ error: "Forbidden" }, { status: 403 });
        }
      }
    } else {
      return NextResponse.json({ error: "Statut non autorisé" }, { status: 400 });
    }

    const result = await updateTimesheetValidation(
      body.id,
      status,
      status === "valide" || status === "rejete" ? session.userId : null
    );
    if (!result.ok) return NextResponse.json({ error: result.error }, { status: 500 });
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Aucune modification reconnue" }, { status: 400 });
}

export async function DELETE(request: Request) {
  const session = await getStaffSessionFromRequest();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!canManageTimesheets(session.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "id requis" }, { status: 400 });

  const ownerId =
    (await getTimesheetEntryOwner(id)) ?? (await getTacheHeuresEntryOwner(id));
  const scope = await resolveTimesheetAccess(session.userId, session.role);
  if (ownerId && !canAccessStaff(scope, ownerId)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  let result = await deleteTimesheetEntry(id);
  if (!result.ok) result = await deleteTacheHeuresEntry(id);
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: 500 });
  return NextResponse.json({ ok: true });
}
