import { NextResponse } from "next/server";
import { getStaffSessionFromRequest } from "@/lib/auth/require-staff";
import { updateFormality, deleteFormality } from "@/lib/compliance/formalities/repository";
import { canManageFormalities } from "@/lib/compliance/formalities/permissions";

export const runtime = "nodejs";

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, ctx: Ctx) {
  const session = await getStaffSessionFromRequest();
  if (!session) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  if (!canManageFormalities(session.role)) {
    return NextResponse.json({ error: "Modification non autorisée" }, { status: 403 });
  }
  const { id } = await ctx.params;
  const body = await request.json();
  const result = await updateFormality(id, body);
  if (result.error) return NextResponse.json({ error: result.error }, { status: 500 });
  return NextResponse.json({ ok: true });
}

export async function DELETE(_req: Request, ctx: Ctx) {
  const session = await getStaffSessionFromRequest();
  if (!session) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  if (!canManageFormalities(session.role)) {
    return NextResponse.json({ error: "Suppression non autorisée" }, { status: 403 });
  }
  const { id } = await ctx.params;
  const result = await deleteFormality(id);
  if (result.error) return NextResponse.json({ error: result.error }, { status: 500 });
  return NextResponse.json({ ok: true });
}
