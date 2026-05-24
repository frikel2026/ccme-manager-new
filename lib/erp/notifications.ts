export type ErpNotification = {
  id: string;
  title: string;
  body: string;
  type: "obligation" | "payment" | "legal" | "document" | "hr" | "system";
  severity: "low" | "medium" | "high";
  read: boolean;
  href: string;
  createdAt: string;
};

/** Global notification feed — merges module alerts until unified Supabase table */
export const ERP_NOTIFICATIONS: ErpNotification[] = [
  {
    id: "n1",
    title: "TVA T2 — échéance demain",
    body: "Déclaration TVA pour Atlas Trading SARL",
    type: "obligation",
    severity: "high",
    read: false,
    href: "/admin/obligations/liste?category=fiscale&subcategory=tva",
    createdAt: "2026-05-19T09:00:00",
  },
  {
    id: "n2",
    title: "Facture impayée — FAC-2026-0142",
    body: "Médina Services — 24 500 MAD en retard de 12 jours",
    type: "payment",
    severity: "high",
    read: false,
    href: "/admin/facturation/factures",
    createdAt: "2026-05-18T14:30:00",
  },
  {
    id: "n3",
    title: "Acte juridique en attente de signature",
    body: "PV AG — Rif Consulting",
    type: "legal",
    severity: "medium",
    read: false,
    href: "/admin/actes-juridiques",
    createdAt: "2026-05-17T11:00:00",
  },
  {
    id: "n4",
    title: "Document manquant — dossier comptabilité",
    body: "Relevé bancaire mars requis",
    type: "document",
    severity: "medium",
    read: true,
    href: "/admin/comptabilite/demandes",
    createdAt: "2026-05-16T08:00:00",
  },
  {
    id: "n5",
    title: "Feuille de temps validée",
    body: "Équipe juridique — semaine 20",
    type: "hr",
    severity: "low",
    read: true,
    href: "/admin/hr/timesheets",
    createdAt: "2026-05-15T17:00:00",
  },
  {
    id: "n6",
    title: "Déclaration CNSS — rappel",
    body: "Échéance dans 5 jours — portefeuille social",
    type: "obligation",
    severity: "medium",
    read: true,
    href: "/admin/obligations/liste?category=sociale",
    createdAt: "2026-05-14T10:00:00",
  },
];

export function getUnreadNotificationCount(): number {
  return ERP_NOTIFICATIONS.filter((n) => !n.read).length;
}
