import { ClientPortalShell } from "@/components/erp/ClientPortalShell";
import { mockDashboardStats } from "@/lib/mock/data";

const NAV_LINKS = [
  { href: "/client/dossiers", label: "Mes dossiers", description: "Suivi des affaires" },
  { href: "/client/documents", label: "Documents", description: "Pièces partagées" },
  { href: "/client/echeances", label: "Échéances", description: "Calendrier fiscal" },
  { href: "/client/factures", label: "Factures", description: "Honoraires & paiements" },
  { href: "/client/messages", label: "Messages", description: "Échanges cabinet" },
  { href: "/client/signatures", label: "Signatures", description: "Actes à signer" },
];

export default function Page() {
  const stats = mockDashboardStats.client;
  return (
    <ClientPortalShell
      title="Tableau de bord"
      description="Vue d'ensemble de votre société, dossiers, documents et échéances."
      kpis={[
        { label: "Dossiers ouverts", value: stats.openDossiers },
        { label: "Documents en attente", value: stats.pendingDocuments },
        { label: "Échéances à venir", value: stats.upcomingDeadlines },
        { label: "Messages non lus", value: stats.unreadMessages },
      ]}
      links={NAV_LINKS}
    />
  );
}
