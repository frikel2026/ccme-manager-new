import fs from "fs";
import path from "path";

const clientPages = {
  dashboard: {
    title: "Tableau de bord",
    description: "Vue d'ensemble de votre société, dossiers et échéances.",
    mock: "mockDashboardStats.client",
    type: "stats-client",
  },
  societe: {
    title: "Ma société",
    description: "Informations légales et administratives de votre entreprise.",
    mock: "mockClientCompany",
    type: "company",
  },
  dossiers: {
    title: "Mes dossiers",
    description: "Suivi de vos dossiers en cours auprès du cabinet.",
    mock: "mockDossiers",
    type: "dossiers",
  },
  documents: {
    title: "Documents",
    description: "Vos documents juridiques, comptables et fiscaux.",
    mock: "mockDocuments",
    type: "documents",
  },
  factures: {
    title: "Factures",
    description: "Historique et statut de vos factures.",
    mock: "mockInvoices",
    type: "invoices",
  },
  echeances: {
    title: "Échéances",
    description: "Calendrier de vos obligations à venir.",
    mock: "mockDeadlines",
    type: "deadlines",
  },
  messages: {
    title: "Messages",
    description: "Communication avec votre équipe CCME.",
    mock: "mockMessages",
    type: "messages",
  },
  signatures: {
    title: "Signatures",
    description: "Documents en attente de signature électronique.",
    mock: null,
    type: "empty",
    emptyTitle: "Aucune signature en attente",
    emptyDesc: "Les documents à signer apparaîtront ici.",
  },
  parametres: {
    title: "Paramètres",
    description: "Préférences de votre espace client.",
    mock: null,
    type: "settings",
  },
};

const adminPages = {
  dashboard: {
    title: "Tableau de bord",
    description: "Pilotage global du cabinet : clients, dossiers et obligations.",
    type: "stats-admin",
  },
  clients: { title: "Clients", description: "Gestion du portefeuille clients.", type: "clients" },
  dossiers: { title: "Dossiers", description: "Suivi de tous les dossiers en cours.", type: "dossiers" },
  "actes-juridiques": {
    title: "Actes juridiques",
    description: "Créations, modifications et actes statutaires.",
    type: "legal-acts",
  },
  obligations: {
    title: "Obligations",
    description: "Suivi des obligations fiscales et sociales.",
    type: "obligations",
  },
  documents: { title: "Documents", description: "Gestion documentaire du cabinet.", type: "documents" },
  facturation: { title: "Facturation", description: "Émission et suivi des factures.", type: "invoices" },
  "calendrier-fiscal": {
    title: "Calendrier fiscal",
    description: "Échéances fiscales de tous les clients.",
    type: "fiscal-calendar",
  },
  "coffre-fort": {
    title: "Coffre-fort",
    description: "Archivage sécurisé des documents clients.",
    type: "empty",
    emptyTitle: "Coffre-fort",
    emptyDesc: "Module GED — à connecter en phase 5.",
  },
  timesheet: {
    title: "Timesheet",
    description: "Suivi du temps par dossier et par collaborateur.",
    type: "empty",
    emptyTitle: "Timesheet",
    emptyDesc: "Saisie du temps — à implémenter en phase 2.",
  },
  "staff-productivity": {
    title: "Productivité",
    description: "Indicateurs de performance de l'équipe.",
    type: "empty",
    emptyTitle: "Productivité",
    emptyDesc: "Tableaux de bord RH — à implémenter ultérieurement.",
  },
  settings: {
    title: "Paramètres",
    description: "Configuration du cabinet et de la plateforme.",
    type: "settings",
  },
};

function portalPageContent(section, slug, config) {
  if (config.type === "empty") {
    return `import { PortalPage } from "@/components/templates/PortalPage";
import { EmptyState } from "@/components/ui/EmptyState";

export default function Page() {
  return (
    <PortalPage title="${config.title}" description="${config.description}">
      <EmptyState title="${config.emptyTitle}" description="${config.emptyDesc}" />
    </PortalPage>
  );
}
`;
  }

  if (config.type === "stats-client") {
    return `import { PortalPage } from "@/components/templates/PortalPage";
import { mockDashboardStats } from "@/lib/mock/data";

export default function Page() {
  const stats = mockDashboardStats.client;
  const items = [
    { label: "Dossiers ouverts", value: stats.openDossiers },
    { label: "Documents en attente", value: stats.pendingDocuments },
    { label: "Échéances à venir", value: stats.upcomingDeadlines },
    { label: "Messages non lus", value: stats.unreadMessages },
  ];
  return (
    <PortalPage title="${config.title}" description="${config.description}">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {items.map((item) => (
          <div key={item.label} className="rounded-xl border border-[var(--ccme-border)] bg-white p-5 shadow-sm">
            <p className="text-sm text-[var(--ccme-muted)]">{item.label}</p>
            <p className="mt-1 text-2xl font-bold text-[var(--ccme-primary)]">{item.value}</p>
          </div>
        ))}
      </div>
    </PortalPage>
  );
}
`;
  }

  if (config.type === "stats-admin") {
    return `import { PortalPage } from "@/components/templates/PortalPage";
import { mockDashboardStats } from "@/lib/mock/data";

export default function Page() {
  const stats = mockDashboardStats.admin;
  const items = [
    { label: "Clients actifs", value: stats.activeClients },
    { label: "Dossiers ouverts", value: stats.openDossiers },
    { label: "Obligations en attente", value: stats.pendingObligations },
    { label: "CA mensuel (MAD)", value: stats.monthlyRevenue.toLocaleString("fr-MA") },
  ];
  return (
    <PortalPage title="${config.title}" description="${config.description}">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {items.map((item) => (
          <div key={item.label} className="rounded-xl border border-[var(--ccme-border)] bg-white p-5 shadow-sm">
            <p className="text-sm text-[var(--ccme-muted)]">{item.label}</p>
            <p className="mt-1 text-2xl font-bold text-[var(--ccme-primary)]">{item.value}</p>
          </div>
        ))}
      </div>
    </PortalPage>
  );
}
`;
  }

  if (config.type === "company") {
    return `import { PortalPage } from "@/components/templates/PortalPage";
import { mockClientCompany } from "@/lib/mock/data";

export default function Page() {
  const c = mockClientCompany;
  const fields = [
    ["Raison sociale", c.name], ["Forme", c.forme], ["ICE", c.ice],
    ["RC", c.rc], ["Ville", c.ville], ["Gérant", c.gerant],
    ["Capital", c.capital], ["Activité", c.activite],
  ];
  return (
    <PortalPage title="${config.title}" description="${config.description}">
      <dl className="grid gap-4 sm:grid-cols-2">
        {fields.map(([label, value]) => (
          <div key={label} className="rounded-xl border border-[var(--ccme-border)] bg-white p-4 shadow-sm">
            <dt className="text-xs font-medium uppercase text-[var(--ccme-muted)]">{label}</dt>
            <dd className="mt-1 font-medium text-[var(--ccme-primary)]">{value}</dd>
          </div>
        ))}
      </dl>
    </PortalPage>
  );
}
`;
  }

  if (config.type === "dossiers") {
    return `import { PortalPage } from "@/components/templates/PortalPage";
import { StatusBadge, statusLabel, statusToVariant } from "@/components/ui/StatusBadge";
import { mockDossiers } from "@/lib/mock/data";

export default function Page() {
  return (
    <PortalPage title="${config.title}" description="${config.description}">
      <div className="overflow-hidden rounded-xl border border-[var(--ccme-border)] bg-white shadow-sm">
        <table className="w-full text-sm">
          <thead className="border-b border-[var(--ccme-border)] bg-[var(--ccme-surface)]">
            <tr>
              <th className="px-4 py-3 text-left font-medium text-[var(--ccme-muted)]">Réf.</th>
              <th className="px-4 py-3 text-left font-medium text-[var(--ccme-muted)]">Client</th>
              <th className="px-4 py-3 text-left font-medium text-[var(--ccme-muted)]">Type</th>
              <th className="px-4 py-3 text-left font-medium text-[var(--ccme-muted)]">Statut</th>
            </tr>
          </thead>
          <tbody>
            {mockDossiers.map((d) => (
              <tr key={d.id} className="border-b border-[var(--ccme-border)] last:border-0">
                <td className="px-4 py-3 font-medium text-[var(--ccme-primary)]">{d.ref}</td>
                <td className="px-4 py-3">{d.clientName}</td>
                <td className="px-4 py-3">{d.type}</td>
                <td className="px-4 py-3">
                  <StatusBadge label={statusLabel(d.status)} variant={statusToVariant(d.status)} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </PortalPage>
  );
}
`;
  }

  if (config.type === "clients") {
    return `import { PortalPage } from "@/components/templates/PortalPage";
import { StatusBadge, statusLabel, statusToVariant } from "@/components/ui/StatusBadge";
import { mockClients } from "@/lib/mock/data";

export default function Page() {
  return (
    <PortalPage title="${config.title}" description="${config.description}">
      <div className="overflow-hidden rounded-xl border border-[var(--ccme-border)] bg-white shadow-sm">
        <table className="w-full text-sm">
          <thead className="border-b border-[var(--ccme-border)] bg-[var(--ccme-surface)]">
            <tr>
              <th className="px-4 py-3 text-left font-medium text-[var(--ccme-muted)]">Client</th>
              <th className="px-4 py-3 text-left font-medium text-[var(--ccme-muted)]">ICE</th>
              <th className="px-4 py-3 text-left font-medium text-[var(--ccme-muted)]">Dossiers</th>
              <th className="px-4 py-3 text-left font-medium text-[var(--ccme-muted)]">Statut</th>
            </tr>
          </thead>
          <tbody>
            {mockClients.map((c) => (
              <tr key={c.id} className="border-b border-[var(--ccme-border)] last:border-0">
                <td className="px-4 py-3 font-medium text-[var(--ccme-primary)]">{c.name}</td>
                <td className="px-4 py-3">{c.ice}</td>
                <td className="px-4 py-3">{c.dossiersCount}</td>
                <td className="px-4 py-3">
                  <StatusBadge label={statusLabel(c.status)} variant={statusToVariant(c.status)} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </PortalPage>
  );
}
`;
  }

  if (config.type === "documents") {
    return `import { PortalPage } from "@/components/templates/PortalPage";
import { mockDocuments } from "@/lib/mock/data";

export default function Page() {
  return (
    <PortalPage title="${config.title}" description="${config.description}">
      <div className="space-y-3">
        {mockDocuments.map((doc) => (
          <div key={doc.id} className="flex items-center justify-between rounded-xl border border-[var(--ccme-border)] bg-white p-4 shadow-sm">
            <div>
              <p className="font-medium text-[var(--ccme-primary)]">{doc.name}</p>
              <p className="text-sm text-[var(--ccme-muted)]">{doc.category} — {doc.uploadedAt}</p>
            </div>
            <span className="text-xs text-[var(--ccme-accent)]">PDF</span>
          </div>
        ))}
      </div>
    </PortalPage>
  );
}
`;
  }

  if (config.type === "invoices") {
    return `import { PortalPage } from "@/components/templates/PortalPage";
import { StatusBadge, statusLabel, statusToVariant } from "@/components/ui/StatusBadge";
import { mockInvoices } from "@/lib/mock/data";

export default function Page() {
  return (
    <PortalPage title="${config.title}" description="${config.description}">
      <div className="overflow-hidden rounded-xl border border-[var(--ccme-border)] bg-white shadow-sm">
        <table className="w-full text-sm">
          <thead className="border-b border-[var(--ccme-border)] bg-[var(--ccme-surface)]">
            <tr>
              <th className="px-4 py-3 text-left font-medium text-[var(--ccme-muted)]">N°</th>
              <th className="px-4 py-3 text-left font-medium text-[var(--ccme-muted)]">Date</th>
              <th className="px-4 py-3 text-left font-medium text-[var(--ccme-muted)]">Montant</th>
              <th className="px-4 py-3 text-left font-medium text-[var(--ccme-muted)]">Statut</th>
            </tr>
          </thead>
          <tbody>
            {mockInvoices.map((inv) => (
              <tr key={inv.id} className="border-b border-[var(--ccme-border)] last:border-0">
                <td className="px-4 py-3 font-medium text-[var(--ccme-primary)]">{inv.number}</td>
                <td className="px-4 py-3">{inv.date}</td>
                <td className="px-4 py-3">{inv.amount.toLocaleString("fr-MA")} MAD</td>
                <td className="px-4 py-3">
                  <StatusBadge label={statusLabel(inv.status)} variant={statusToVariant(inv.status)} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </PortalPage>
  );
}
`;
  }

  if (config.type === "deadlines") {
    return `import { PortalPage } from "@/components/templates/PortalPage";
import { mockDeadlines } from "@/lib/mock/data";

export default function Page() {
  return (
    <PortalPage title="${config.title}" description="${config.description}">
      <div className="space-y-3">
        {mockDeadlines.map((d) => (
          <div key={d.id} className="flex items-center justify-between rounded-xl border border-[var(--ccme-border)] bg-white p-4 shadow-sm">
            <div>
              <p className="font-medium text-[var(--ccme-primary)]">{d.label}</p>
              <p className="text-sm text-[var(--ccme-muted)]">{d.type}</p>
            </div>
            <span className="text-sm font-medium text-[var(--ccme-accent)]">{d.date}</span>
          </div>
        ))}
      </div>
    </PortalPage>
  );
}
`;
  }

  if (config.type === "messages") {
    return `import { PortalPage } from "@/components/templates/PortalPage";
import { mockMessages } from "@/lib/mock/data";

export default function Page() {
  return (
    <PortalPage title="${config.title}" description="${config.description}">
      <div className="space-y-3">
        {mockMessages.map((m) => (
          <div key={m.id} className={\`rounded-xl border bg-white p-4 shadow-sm \${m.read ? "border-[var(--ccme-border)]" : "border-[var(--ccme-accent)]"}\`}>
            <div className="flex items-center justify-between">
              <p className="font-medium text-[var(--ccme-primary)]">{m.subject}</p>
              <span className="text-xs text-[var(--ccme-muted)]">{m.date}</span>
            </div>
            <p className="mt-1 text-sm text-[var(--ccme-muted)]">De : {m.from}</p>
          </div>
        ))}
      </div>
    </PortalPage>
  );
}
`;
  }

  if (config.type === "obligations") {
    return `import { PortalPage } from "@/components/templates/PortalPage";
import { StatusBadge, statusLabel, statusToVariant } from "@/components/ui/StatusBadge";
import { mockObligations } from "@/lib/mock/data";

export default function Page() {
  return (
    <PortalPage title="${config.title}" description="${config.description}">
      <div className="overflow-hidden rounded-xl border border-[var(--ccme-border)] bg-white shadow-sm">
        <table className="w-full text-sm">
          <thead className="border-b border-[var(--ccme-border)] bg-[var(--ccme-surface)]">
            <tr>
              <th className="px-4 py-3 text-left font-medium text-[var(--ccme-muted)]">Obligation</th>
              <th className="px-4 py-3 text-left font-medium text-[var(--ccme-muted)]">Client</th>
              <th className="px-4 py-3 text-left font-medium text-[var(--ccme-muted)]">Échéance</th>
              <th className="px-4 py-3 text-left font-medium text-[var(--ccme-muted)]">Statut</th>
            </tr>
          </thead>
          <tbody>
            {mockObligations.map((o) => (
              <tr key={o.id} className="border-b border-[var(--ccme-border)] last:border-0">
                <td className="px-4 py-3 font-medium text-[var(--ccme-primary)]">{o.label}</td>
                <td className="px-4 py-3">{o.clientName}</td>
                <td className="px-4 py-3">{o.dueDate}</td>
                <td className="px-4 py-3">
                  <StatusBadge label={statusLabel(o.status)} variant={statusToVariant(o.status)} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </PortalPage>
  );
}
`;
  }

  if (config.type === "fiscal-calendar") {
    return `import { PortalPage } from "@/components/templates/PortalPage";
import { mockFiscalCalendar } from "@/lib/mock/data";

export default function Page() {
  return (
    <PortalPage title="${config.title}" description="${config.description}">
      <div className="space-y-3">
        {mockFiscalCalendar.map((e) => (
          <div key={e.id} className="flex items-center justify-between rounded-xl border border-[var(--ccme-border)] bg-white p-4 shadow-sm">
            <div>
              <p className="font-medium text-[var(--ccme-primary)]">{e.label}</p>
              <p className="text-sm text-[var(--ccme-muted)]">{e.type}</p>
            </div>
            <span className="text-sm font-medium text-[var(--ccme-accent)]">{e.date}</span>
          </div>
        ))}
      </div>
    </PortalPage>
  );
}
`;
  }

  if (config.type === "legal-acts") {
    return `import { PortalPage } from "@/components/templates/PortalPage";
import { ServiceCard } from "@/components/ui/ServiceCard";
import { legalActTypes } from "@/lib/legal-acts/registry";

export default function Page() {
  return (
    <PortalPage title="${config.title}" description="${config.description}">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {legalActTypes.map((act) => (
          <ServiceCard
            key={act.id}
            title={act.labelFr}
            description={act.description}
            href="/modification-entreprise"
          />
        ))}
      </div>
    </PortalPage>
  );
}
`;
  }

  if (config.type === "settings") {
    return `import { PortalPage } from "@/components/templates/PortalPage";

export default function Page() {
  return (
    <PortalPage title="${config.title}" description="${config.description}">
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
`;
  }

  return `import { PortalPage } from "@/components/templates/PortalPage";
import { EmptyState } from "@/components/ui/EmptyState";

export default function Page() {
  return (
    <PortalPage title="${config.title}" description="${config.description}">
      <EmptyState title="Module en construction" description="Contenu placeholder — phase 2." />
    </PortalPage>
  );
}
`;
}

for (const [slug, config] of Object.entries(clientPages)) {
  const dir = path.join("app", "client", slug);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, "page.tsx"), portalPageContent("client", slug, config));
}

for (const [slug, config] of Object.entries(adminPages)) {
  const dir = path.join("app", "admin", slug);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, "page.tsx"), portalPageContent("admin", slug, config));
}

console.log("Portal pages created");
