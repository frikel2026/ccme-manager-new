import { NextResponse } from "next/server";
import { getStaffSessionFromRequest } from "@/lib/auth/require-staff";
import { loadComplianceObligations } from "@/lib/compliance/data";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const session = await getStaffSessionFromRequest();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const data = await loadComplianceObligations({
    category: searchParams.get("category") ?? undefined,
    subcategory: searchParams.get("subcategory") ?? undefined,
    status: searchParams.get("status") ?? undefined,
    limit: Math.min(parseInt(searchParams.get("limit") ?? "200", 10), 500),
  });

  return NextResponse.json({ ok: true, ...data });
}
