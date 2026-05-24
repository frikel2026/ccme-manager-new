import { NextResponse } from "next/server";
import { requireStaffAdminApi } from "@/lib/billing/api-auth";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const ctx = await requireStaffAdminApi();
  if ("error" in ctx) return ctx.error;

  const { searchParams } = new URL(request.url);
  const module = searchParams.get("module");
  const action = searchParams.get("action");
  const userId = searchParams.get("user_id");
  const from = searchParams.get("from");
  const to = searchParams.get("to");
  const limit = Number(searchParams.get("limit") || 100);

  let query = ctx.admin
    .from("audit_logs")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(limit);

  if (module) query = query.eq("module", module);
  if (action) query = query.eq("action", action);
  if (userId) query = query.eq("user_id", userId);
  if (from) query = query.gte("created_at", from);
  if (to) query = query.lte("created_at", to);

  const { data, error } = await query;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true, logs: data || [] });
}
