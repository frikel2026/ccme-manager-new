import { NextResponse } from "next/server";
import { getStaffSessionFromRequest } from "@/lib/auth/require-staff";
import { canManageUsers } from "@/lib/auth/staff-roles";
import {
  canViewSensitiveHrData,
  canEditSensitiveHrData,
} from "@/lib/hr/permissions";
import {
  loadStaffCompleteProfile,
  saveStaffCompleteProfile,
} from "@/lib/hr/staff-complete/repository";
import type { StaffCompleteProfile } from "@/lib/hr/staff-complete/types";

export const runtime = "nodejs";

function redactSensitive(profile: StaffCompleteProfile): StaffCompleteProfile {
  return {
    ...profile,
    cin: profile.cin ? "••••••••" : null,
    compensation: profile.compensation
      ? {
          ...profile.compensation,
          base_salary: null,
          net_pay: null,
          rib_iban: profile.compensation.rib_iban ? "••••" : null,
          second_rib_iban: profile.compensation.second_rib_iban ? "••••" : null,
        }
      : null,
    arabic: profile.arabic
      ? { ...profile.arabic, arabic_salary: profile.arabic.arabic_salary ? "••••" : null }
      : null,
  };
}

type RouteCtx = { params: Promise<{ id: string }> };

export async function GET(_request: Request, ctx: RouteCtx) {
  const session = await getStaffSessionFromRequest();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await ctx.params;
  const { profile, error } = await loadStaffCompleteProfile(id);
  if (!profile) {
    return NextResponse.json({ error: error ?? "Introuvable" }, { status: 404 });
  }

  const canSensitive = canViewSensitiveHrData(session.role);
  return NextResponse.json({
    ok: true,
    profile: canSensitive ? profile : redactSensitive(profile),
    canViewSensitive: canSensitive,
    canEdit: canManageUsers(session.role),
    canEditSensitive: canEditSensitiveHrData(session.role),
  });
}

export async function PATCH(request: Request, ctx: RouteCtx) {
  const session = await getStaffSessionFromRequest();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!canManageUsers(session.role)) {
    return NextResponse.json({ error: "Accès refusé" }, { status: 403 });
  }

  const { id } = await ctx.params;
  const body = await request.json();

  if (!canEditSensitiveHrData(session.role)) {
    delete body.compensation;
    delete body.social;
    if (body.cin) delete body.cin;
  }

  const result = await saveStaffCompleteProfile(id, body, session.userId);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 500 });
  }

  const { profile } = await loadStaffCompleteProfile(id);
  const canSensitive = canViewSensitiveHrData(session.role);
  return NextResponse.json({
    ok: true,
    profile: profile && !canSensitive ? redactSensitive(profile) : profile,
  });
}
