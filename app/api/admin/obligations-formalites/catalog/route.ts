import { NextResponse } from "next/server";
import { getStaffSessionFromRequest } from "@/lib/auth/require-staff";
import { canManageFormalities, canViewAllFormalities } from "@/lib/compliance/formalities/permissions";
import {
  loadConfigBundle,
  upsertCatalogType,
  patchCatalogType,
  deleteCatalogType,
} from "@/lib/compliance/formalities/catalog-admin";
import { loadCatalogTypes } from "@/lib/compliance/formalities/catalog-db";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const session = await getStaffSessionFromRequest();
  if (!session) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });

  const url = new URL(request.url);
  const activeOnly = url.searchParams.get("active_only") === "1";

  if (url.searchParams.get("full") === "1") {
    if (!canManageFormalities(session.role)) {
      return NextResponse.json({ error: "Non autorisé" }, { status: 403 });
    }
    const bundle = await loadConfigBundle();
    return NextResponse.json({ ok: true, ...bundle });
  }

  const catalog = await loadCatalogTypes({ activeOnly: activeOnly || !canViewAllFormalities(session.role) });
  return NextResponse.json({ ok: true, catalog });
}

export async function POST(request: Request) {
  const session = await getStaffSessionFromRequest();
  if (!session) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  if (!canManageFormalities(session.role)) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 403 });
  }
  const body = await request.json();
  if (!body.code || !body.label || !body.category) {
    return NextResponse.json({ error: "code, label et category requis" }, { status: 400 });
  }
  const result = await upsertCatalogType(body);
  if (result.error) return NextResponse.json({ error: result.error }, { status: 500 });
  return NextResponse.json({ ok: true });
}

export async function PATCH(request: Request) {
  const session = await getStaffSessionFromRequest();
  if (!session) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  if (!canManageFormalities(session.role)) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 403 });
  }
  const body = await request.json();
  const { code, ...patch } = body as { code: string };
  if (!code) return NextResponse.json({ error: "code requis" }, { status: 400 });
  const result = await patchCatalogType(code, patch);
  if (result.error) return NextResponse.json({ error: result.error }, { status: 500 });
  return NextResponse.json({ ok: true });
}

export async function DELETE(request: Request) {
  const session = await getStaffSessionFromRequest();
  if (!session) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  if (!canManageFormalities(session.role)) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 403 });
  }
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  if (!code) return NextResponse.json({ error: "code requis" }, { status: 400 });
  const result = await deleteCatalogType(code);
  if (result.error) return NextResponse.json({ error: result.error }, { status: 500 });
  return NextResponse.json({ ok: true });
}
