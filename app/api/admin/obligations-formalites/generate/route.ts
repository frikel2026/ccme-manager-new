import { NextResponse } from "next/server";
import { getStaffSessionFromRequest } from "@/lib/auth/require-staff";
import { generateClientObligations } from "@/lib/compliance/formalities/auto-generate";
import { canManageFormalities } from "@/lib/compliance/formalities/permissions";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(request: Request) {
  const session = await getStaffSessionFromRequest();
  if (!session) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  if (!canManageFormalities(session.role)) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 403 });
  }
  const body = await request.json();
  if (!body.client_id) {
    return NextResponse.json({ error: "client_id requis" }, { status: 400 });
  }
  const result = await generateClientObligations({
    clientId: body.client_id,
    profile: body.profile,
    period: body.period,
  });
  return NextResponse.json({ ok: true, ...result });
}
