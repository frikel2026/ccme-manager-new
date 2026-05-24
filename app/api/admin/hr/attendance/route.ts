import { NextResponse } from "next/server";
import { getStaffSessionFromRequest } from "@/lib/auth/require-staff";
import { createAdminClient, isSupabaseAdminConfigured } from "@/lib/supabase/admin";
import { loadAttendance } from "@/lib/hr/data";

export const runtime = "nodejs";

export async function GET() {
  const session = await getStaffSessionFromRequest();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const data = await loadAttendance();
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
  const today = new Date().toISOString().slice(0, 10);

  const { data, error } = await admin
    .from("attendance_records")
    .upsert(
      {
        staff_id: body.staff_id,
        attendance_date: body.attendance_date ?? today,
        check_in_at: body.check_in_at ?? new Date().toISOString(),
        status: body.status ?? "present",
        source: body.source ?? "web",
        gps_verified: body.gps_verified ?? false,
      },
      { onConflict: "staff_id,attendance_date" }
    )
    .select("id")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ ok: true, id: data?.id });
}
