import { NextResponse } from "next/server";
import { getStaffSessionFromRequest } from "@/lib/auth/require-staff";
import { hasHrPermission, canManageHrReferentials } from "@/lib/hr/permissions";
import {
  listReferential,
  createReferential,
  updateReferential,
  deleteReferential,
} from "@/lib/hr/referentials/repository";
import { getReferentialConfig } from "@/lib/hr/referentials/config";

export const runtime = "nodejs";

type RouteCtx = { params: Promise<{ resource: string }> };

export async function GET(request: Request, ctx: RouteCtx) {
  const session = await getStaffSessionFromRequest();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!hasHrPermission(session.role, "hr.view")) {
    return NextResponse.json({ error: "Accès refusé" }, { status: 403 });
  }

  const { resource } = await ctx.params;
  if (!getReferentialConfig(resource)) {
    return NextResponse.json({ error: "Référentiel inconnu" }, { status: 404 });
  }

  const url = new URL(request.url);
  const activeOnly = url.searchParams.get("active_only") === "true";
  const search = url.searchParams.get("search") ?? undefined;

  const { items, error } = await listReferential(resource, { activeOnly, search });
  if (error) return NextResponse.json({ error }, { status: 500 });

  return NextResponse.json({ ok: true, items });
}

export async function POST(request: Request, ctx: RouteCtx) {
  const session = await getStaffSessionFromRequest();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!canManageHrReferentials(session.role)) {
    return NextResponse.json({ error: "Accès refusé" }, { status: 403 });
  }

  const { resource } = await ctx.params;
  const body = await request.json();
  const result = await createReferential(resource, body);
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: 400 });
  return NextResponse.json({ ok: true, item: result.item }, { status: 201 });
}

export async function PATCH(request: Request, ctx: RouteCtx) {
  const session = await getStaffSessionFromRequest();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!canManageHrReferentials(session.role)) {
    return NextResponse.json({ error: "Accès refusé" }, { status: 403 });
  }

  const { resource } = await ctx.params;
  const body = await request.json();
  const id = body.id as string;
  if (!id) return NextResponse.json({ error: "id requis" }, { status: 400 });

  const result = await updateReferential(resource, id, body);
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: 500 });
  return NextResponse.json({ ok: true });
}

export async function DELETE(request: Request, ctx: RouteCtx) {
  const session = await getStaffSessionFromRequest();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!canManageHrReferentials(session.role)) {
    return NextResponse.json({ error: "Accès refusé" }, { status: 403 });
  }

  const { resource } = await ctx.params;
  const id = new URL(request.url).searchParams.get("id");
  if (!id) return NextResponse.json({ error: "id requis" }, { status: 400 });

  const result = await deleteReferential(resource, id);
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: 500 });
  return NextResponse.json({ ok: true });
}
