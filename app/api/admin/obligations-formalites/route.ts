import { NextResponse } from "next/server";
import { getStaffSessionFromRequest } from "@/lib/auth/require-staff";
import {
  listFormalities,
  createFormality,
  loadLookups,
} from "@/lib/compliance/formalities/repository";
import {
  canManageFormalities,
  formalitiesStaffScope,
} from "@/lib/compliance/formalities/permissions";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const session = await getStaffSessionFromRequest();
  if (!session) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });

  const url = new URL(request.url);
  const staffScope = formalitiesStaffScope(session.role, session.userId);
  const obligations = await listFormalities(
    {
      client_id: url.searchParams.get("client_id") ?? undefined,
      category: url.searchParams.get("category") ?? undefined,
      subcategory: url.searchParams.get("subcategory") ?? undefined,
      assigned_to: url.searchParams.get("assigned_to") ?? undefined,
      status: url.searchParams.get("status") ?? undefined,
      priority: url.searchParams.get("priority") ?? undefined,
      search: url.searchParams.get("search") ?? undefined,
      late_only: url.searchParams.get("late_only") === "1",
      completed_only: url.searchParams.get("completed_only") === "1",
      unassigned_only: url.searchParams.get("unassigned_only") === "1",
      period: (url.searchParams.get("period") as "month" | "quarter" | "year" | "all") ?? "all",
      staff_scope: staffScope,
    },
    500
  );

  const lookups = url.searchParams.get("lookups") === "1" ? await loadLookups() : undefined;
  return NextResponse.json({ ok: true, obligations, lookups });
}

export async function POST(request: Request) {
  const session = await getStaffSessionFromRequest();
  if (!session) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  if (!canManageFormalities(session.role)) {
    return NextResponse.json({ error: "Création non autorisée" }, { status: 403 });
  }
  const body = await request.json();
  const result = await createFormality(body);
  if (result.error) return NextResponse.json({ error: result.error }, { status: 500 });
  return NextResponse.json({ ok: true, id: result.id });
}
