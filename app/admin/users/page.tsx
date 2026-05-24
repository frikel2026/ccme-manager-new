import { AdminBreadcrumb } from "@/components/admin/AdminBreadcrumb";
import { CreateStaffUserForm } from "@/components/admin/users/CreateStaffUserForm";
import { StaffUsersTable } from "@/components/admin/users/StaffUsersTable";
import { listStaffUsers } from "@/lib/admin/list-staff-users";
import { requireUserAdmin } from "@/lib/auth/require-user-admin";

export const metadata = {
  title: "Utilisateurs back-office | CCME Manager",
  description: "Gestion des comptes personnel CCME (Supabase Auth + staff_profiles).",
};

export default async function AdminUsersPage() {
  const session = await requireUserAdmin();
  const users = await listStaffUsers();

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 p-6">
      <AdminBreadcrumb
        items={[
          { label: "Back-office", href: "/admin/dashboard" },
          { label: "Utilisateurs" },
        ]}
      />

      <header className="space-y-2 border-b border-[var(--ccme-border)] pb-6">
        <h1 className="text-2xl font-bold tracking-tight text-[var(--ccme-primary)] sm:text-3xl">
          Utilisateurs back-office
        </h1>
        <p className="max-w-3xl text-sm leading-relaxed text-[var(--ccme-muted)] sm:text-base">
          Créez et consultez les comptes du personnel CCME. Accès réservé aux
          rôles super_admin et admin ({session.role}).
        </p>
      </header>

      <CreateStaffUserForm />

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-[var(--ccme-primary)]">
          Utilisateurs ({users.length})
        </h2>
        <StaffUsersTable users={users} />
      </section>
    </div>
  );
}
