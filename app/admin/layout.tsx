import { headers } from "next/headers";
import { AdminLayoutShell } from "@/components/layout/AdminLayoutShell";
import { requireStaff } from "@/lib/auth/require-staff";

/**
 * Layout commun au back-office.
 * Toutes les pages /admin/* sont protégées sauf /admin/login.
 * La vérification combine Supabase Auth + table public.staff_profiles.
 */
export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const headerList = await headers();
  const pathname =
    headerList.get("x-pathname") ?? headerList.get("x-invoke-path") ?? "";

  const isLoginRoute = pathname.startsWith("/admin/login");

  let staffRole = "super_admin";
  if (!isLoginRoute) {
    const session = await requireStaff();
    staffRole = session.role;
  }

  return <AdminLayoutShell staffRole={staffRole}>{children}</AdminLayoutShell>;
}
