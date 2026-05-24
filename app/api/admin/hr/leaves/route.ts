import { NextResponse } from "next/server";
import { getStaffSessionFromRequest } from "@/lib/auth/require-staff";
import { createAdminClient, isSupabaseAdminConfigured } from "@/lib/supabase/admin";
import { loadLeaves } from "@/lib/hr/data";

export const runtime = "nodejs";

export async function GET() {
  const session = await getStaffSessionFromRequest();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const data = await loadLeaves();
  return NextResponse.json({ ok: true, ...data });
}

export async function POST(request: Request) {
  const session = await getStaffSessionFromRequest();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!isSupabaseAdminConfigured()) {
    return NextResponse.json({ ok: true, source: "mock" });
  }

  const body = await request.json();
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("leave_requests")
    .insert({
      staff_id: body.staff_id ?? session.userId,
      leave_type: body.leave_type,
      start_date: body.start_date,
      end_date: body.end_date,
      days_count: body.days_count,
      reason: body.reason,
      status: "pending",
    })
    .select("id")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ ok: true, id: data?.id });
}
