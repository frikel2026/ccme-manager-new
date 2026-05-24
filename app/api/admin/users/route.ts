import { auth, clerkClient } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { ROLES } from "@/src/lib/roles";

export const runtime = "nodejs";

/** Liste les utilisateurs Clerk (admin ERP). */
export async function GET() {
  const { userId, sessionClaims } = await auth();
  const role = (sessionClaims?.metadata as { role?: string } | undefined)?.role;
  if (!userId || role !== ROLES.ADMIN) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const client = await clerkClient();
    const users = await client.users.getUserList({ limit: 100 });
    return NextResponse.json({
      ok: true,
      users: users.data.map((u) => ({
        id: u.id,
        email: u.emailAddresses[0]?.emailAddress ?? null,
        name: `${u.firstName ?? ""} ${u.lastName ?? ""}`.trim(),
        role: (u.publicMetadata as { role?: string }).role ?? null,
      })),
    });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Erreur Clerk" },
      { status: 500 }
    );
  }
}
