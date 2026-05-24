import { NextResponse } from "next/server";
import { getStaffSessionFromRequest } from "@/lib/auth/require-staff";
import { createAdminClient, isSupabaseAdminConfigured } from "@/lib/supabase/admin";

export const runtime = "nodejs";

/**
 * GET /api/admin/clients/obligations?client_id=xxx
 * Returns the enabled obligation codes for a given client.
 */
export async function GET(request: Request) {
  const session = await getStaffSessionFromRequest();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!isSupabaseAdminConfigured()) return NextResponse.json({ ok: true, obligations: [] });

  const { searchParams } = new URL(request.url);
  const clientId = searchParams.get("client_id");
  if (!clientId) return NextResponse.json({ error: "client_id required" }, { status: 400 });

  const admin = createAdminClient();
  const { data, error } = await admin
    .from("client_obligations")
    .select("obligation_code")
    .eq("client_id", clientId)
    .eq("enabled", true);

  if (error) {
    return NextResponse.json({ ok: true, obligations: [] });
  }

  return NextResponse.json({
    ok: true,
    obligations: (data || []).map((r: { obligation_code: string }) => r.obligation_code),
  });
}

/**
 * POST /api/admin/clients/obligations
 * Body: { client_id, obligation_codes: string[] }
 * Upserts the full set of enabled obligations for a client.
 */
export async function POST(request: Request) {
  const session = await getStaffSessionFromRequest();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!isSupabaseAdminConfigured()) {
    return NextResponse.json({ error: "Supabase not configured" }, { status: 500 });
  }

  const body = await request.json();
  const { client_id, obligation_codes } = body as { client_id: string; obligation_codes: string[] };

  if (!client_id || !Array.isArray(obligation_codes)) {
    return NextResponse.json({ error: "client_id and obligation_codes[] required" }, { status: 400 });
  }

  const admin = createAdminClient();

  await admin
    .from("client_obligations")
    .update({ enabled: false })
    .eq("client_id", client_id);

  if (obligation_codes.length > 0) {
    const rows = obligation_codes.map((code) => ({
      client_id,
      obligation_code: code,
      enabled: true,
    }));

    await admin
      .from("client_obligations")
      .upsert(rows, { onConflict: "client_id,obligation_code" });
  }

  return NextResponse.json({ ok: true, count: obligation_codes.length });
}
