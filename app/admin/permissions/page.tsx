import Link from "next/link";
import { Shield } from "lucide-react";
import { ErpModuleHub } from "@/components/erp";
import { STAFF_ROLE_LABELS, BACK_OFFICE_ROLES } from "@/lib/auth/staff-roles";
import { getNavPermissionsForRole } from "@/lib/navigation/permissions";

const ROLE_ALIASES: Record<string, string> = {
  super_admin: "Admin — accès complet",
  admin: "Admin — gestion cabinet",
  manager: "Manager — pilotage opérationnel",
  accountant: "Comptable — fiscalité & finance",
  assistant: "Assistant — juridique & dossiers",
  viewer: "Lecture seule (readonly)",
};

export default function PermissionsPage() {
  return (
    <ErpModuleHub
      title="Permissions & rôles"
      description="Matrice RBAC back-office — préparation multi-rôles (admin, manager, comptable, juridique, RH, lecture seule)."
      status="beta"
      quickLinks={[
        { href: "/admin/users", label: "Utilisateurs", description: "Créer et gérer les comptes staff" },
        { href: "/admin/settings", label: "Paramètres", description: "Configuration cabinet" },
      ]}
      features={[
        {
          title: "Rôles staff",
          description: "super_admin, admin, manager, accountant, assistant, viewer",
          status: "live",
        },
        {
          title: "Permissions navigation",
          description: "Filtrage sidebar par rôle via nav.* permissions",
          status: "live",
        },
        {
          title: "Rôles client portail",
          description: "Espace /client — profils clients (à venir)",
          status: "soon",
        },
        {
          title: "Audit des accès",
          description: "Journal des connexions et actions sensibles",
          status: "soon",
        },
      ]}
      relatedModules={[
        { href: "/admin/users", label: "Utilisateurs" },
        { href: "/admin/notifications", label: "Notifications" },
      ]}
    >
      <section className="mb-8 overflow-hidden rounded-[var(--radius-lg)] border border-[var(--ccme-border)] bg-white shadow-[var(--shadow-card)]">
        <div className="flex items-center gap-3 border-b border-[var(--ccme-border)] bg-[var(--ccme-surface)] px-5 py-4">
          <Shield className="h-5 w-5 text-[var(--ccme-accent)]" />
          <h3 className="text-[14px] font-semibold text-[var(--ccme-primary)]">Matrice des rôles</h3>
        </div>
        <div className="divide-y divide-[var(--ccme-border)]">
          {BACK_OFFICE_ROLES.map((role) => {
            const perms = getNavPermissionsForRole(role);
            return (
              <div key={role} className="flex flex-col gap-2 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="font-semibold text-[var(--ccme-primary)]">{STAFF_ROLE_LABELS[role]}</p>
                  <p className="text-[12px] text-[var(--ccme-muted)]">{ROLE_ALIASES[role]}</p>
                </div>
                <p className="text-[11px] text-[var(--ccme-muted)]">{perms.join(" · ")}</p>
              </div>
            );
          })}
        </div>
      </section>
      <p className="text-center text-[12px] text-[var(--ccme-muted)]">
        <Link href="/admin/users" className="font-semibold text-[var(--ccme-accent)] hover:underline">
          Gérer les utilisateurs →
        </Link>
      </p>
    </ErpModuleHub>
  );
}
