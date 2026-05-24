import { PortalPage } from "@/components/templates/PortalPage";

export default function Page() {
  return (
    <PortalPage title="Paramètres" description="Préférences de votre espace client.">
      <div className="max-w-lg space-y-4 rounded-xl border border-[var(--ccme-border)] bg-white p-6 shadow-sm">
        <div>
          <label className="text-sm font-medium text-[var(--ccme-primary)]">Notifications email</label>
          <p className="text-sm text-[var(--ccme-muted)]">Activées (mock)</p>
        </div>
        <div>
          <label className="text-sm font-medium text-[var(--ccme-primary)]">Langue</label>
          <p className="text-sm text-[var(--ccme-muted)]">Français</p>
        </div>
        <div>
          <label className="text-sm font-medium text-[var(--ccme-primary)]">Fuseau horaire</label>
          <p className="text-sm text-[var(--ccme-muted)]">Africa/Casablanca</p>
        </div>
      </div>
    </PortalPage>
  );
}
