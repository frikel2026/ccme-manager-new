import type { StaffProfileRow } from "@/lib/admin/staff-users";
import {
  STAFF_ROLE_LABELS,
  staffFullName,
  type BackOfficeRole,
} from "@/lib/auth/staff-roles";
import { StatusBadge, statusToVariant } from "@/components/ui/StatusBadge";

type Props = {
  users: StaffProfileRow[];
};

function formatDate(value: string): string {
  try {
    return new Intl.DateTimeFormat("fr-FR", {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(value));
  } catch {
    return value;
  }
}

function roleLabel(role: string): string {
  if ((STAFF_ROLE_LABELS as Record<string, string>)[role]) {
    return STAFF_ROLE_LABELS[role as BackOfficeRole];
  }
  return role;
}

export function StaffUsersTable({ users }: Props) {
  if (users.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-[var(--ccme-border)] bg-white p-8 text-center text-sm text-[var(--ccme-muted)]">
        Aucun utilisateur back-office trouvé.
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-[var(--ccme-border)] bg-white shadow-sm">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[720px] text-sm">
          <thead className="border-b border-[var(--ccme-border)] bg-[var(--ccme-surface)]">
            <tr>
              <th className="px-4 py-3 text-left font-medium text-[var(--ccme-muted)]">
                Nom complet
              </th>
              <th className="px-4 py-3 text-left font-medium text-[var(--ccme-muted)]">
                Email
              </th>
              <th className="px-4 py-3 text-left font-medium text-[var(--ccme-muted)]">
                Rôle
              </th>
              <th className="px-4 py-3 text-left font-medium text-[var(--ccme-muted)]">
                Statut
              </th>
              <th className="px-4 py-3 text-left font-medium text-[var(--ccme-muted)]">
                Créé le
              </th>
              <th className="px-4 py-3 text-left font-medium text-[var(--ccme-muted)]">
                Mis à jour
              </th>
            </tr>
          </thead>
          <tbody>
            {users.map((user) => (
              <tr
                key={user.id}
                className="border-b border-[var(--ccme-border)] last:border-0"
              >
                <td className="px-4 py-3 font-medium text-[var(--ccme-primary)]">
                  {staffFullName(user.first_name, user.last_name)}
                </td>
                <td className="px-4 py-3">{user.email}</td>
                <td className="px-4 py-3">{roleLabel(user.role)}</td>
                <td className="px-4 py-3">
                  <StatusBadge
                    label={user.is_active ? "Actif" : "Inactif"}
                    variant={statusToVariant(user.is_active ? "active" : "inactive")}
                  />
                </td>
                <td className="px-4 py-3 text-[var(--ccme-muted)]">
                  {formatDate(user.created_at)}
                </td>
                <td className="px-4 py-3 text-[var(--ccme-muted)]">
                  {formatDate(user.updated_at)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
