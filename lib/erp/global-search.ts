import { allSidebarItems } from "@/lib/navigation/navigation.config";
import {
  mockClients,
  mockDocuments,
  mockDossiers,
  mockInvoices,
  mockObligations,
} from "@/lib/mock/data";

export type GlobalSearchResult = {
  id: string;
  label: string;
  subtitle?: string;
  href: string;
  category: "module" | "client" | "dossier" | "facture" | "obligation" | "document" | "action";
  keywords?: string[];
};

/** Unified search index — modules + operational entities */
export function buildGlobalSearchIndex(): GlobalSearchResult[] {
  const modules: GlobalSearchResult[] = allSidebarItems.map((item) => ({
    id: `nav-${item.id}`,
    label: item.label,
    subtitle: "Module",
    href: item.href,
    category: "module" as const,
    keywords: item.keywords,
  }));

  const clients: GlobalSearchResult[] = mockClients.map((c) => ({
    id: `client-${c.id}`,
    label: c.name,
    subtitle: `Client · ICE ${c.ice}`,
    href: "/admin/clients",
    category: "client" as const,
    keywords: [c.ice, c.email, "client"],
  }));

  const dossiers: GlobalSearchResult[] = mockDossiers.map((d) => ({
    id: `dossier-${d.id}`,
    label: d.ref,
    subtitle: `${d.clientName} · ${d.type}`,
    href: `/admin/dossiers/${d.id}`,
    category: "dossier" as const,
    keywords: [d.clientName, d.type, "dossier"],
  }));

  const factures: GlobalSearchResult[] = mockInvoices.map((inv) => ({
    id: `inv-${inv.id}`,
    label: inv.number,
    subtitle: `${inv.amount.toLocaleString("fr-MA")} MAD · ${inv.status}`,
    href: "/admin/facturation/factures",
    category: "facture" as const,
    keywords: [inv.number, inv.status, "facture", "paiement"],
  }));

  const obligations: GlobalSearchResult[] = mockObligations.map((o) => ({
    id: `obl-${o.id}`,
    label: o.label,
    subtitle: `${o.clientName ?? "Cabinet"} · ${o.dueDate}`,
    href: "/admin/obligations/liste",
    category: "obligation" as const,
    keywords: [o.label, "tva", "cnss", "échéance", "fiscal"],
  }));

  const documents: GlobalSearchResult[] = mockDocuments.map((doc) => ({
    id: `doc-${doc.id}`,
    label: doc.name,
    subtitle: `${doc.category} · ${doc.uploadedAt}`,
    href: "/admin/documents",
    category: "document" as const,
    keywords: [doc.category, "ged", "document"],
  }));

  const actions: GlobalSearchResult[] = [
    {
      id: "action-new-invoice",
      label: "Nouvelle facture",
      subtitle: "Créer une facture",
      href: "/admin/facturation/factures/nouveau",
      category: "action",
      keywords: ["facture", "créer", "nouveau"],
    },
    {
      id: "action-compliance",
      label: "Conformité Maroc",
      subtitle: "Obligations fiscales et sociales",
      href: "/admin/obligations",
      category: "action",
      keywords: ["tva", "is", "ir", "cnss"],
    },
    {
      id: "action-ai",
      label: "Assistant IA",
      subtitle: "Copilote cabinet",
      href: "/admin/hr/assistant",
      category: "action",
      keywords: ["ia", "assistant", "chat"],
    },
    {
      id: "action-notifications",
      label: "Centre de notifications",
      subtitle: "Alertes et rappels",
      href: "/admin/notifications",
      category: "action",
      keywords: ["notification", "alerte", "rappel"],
    },
  ];

  return [...modules, ...clients, ...dossiers, ...factures, ...obligations, ...documents, ...actions];
}

export function filterGlobalSearch(query: string, index: GlobalSearchResult[]): GlobalSearchResult[] {
  const q = query.trim().toLowerCase();
  if (!q) return index.slice(0, 24);
  return index.filter(
    (r) =>
      r.label.toLowerCase().includes(q) ||
      r.subtitle?.toLowerCase().includes(q) ||
      r.keywords?.some((k) => k.toLowerCase().includes(q))
  ).slice(0, 32);
}

export const SEARCH_CATEGORY_LABELS: Record<GlobalSearchResult["category"], string> = {
  module: "Modules",
  client: "Clients",
  dossier: "Dossiers",
  facture: "Factures",
  obligation: "Obligations",
  document: "Documents",
  action: "Actions rapides",
};
