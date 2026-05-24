import type {
  MockBlogPost,
  MockClient,
  MockDeadline,
  MockDocument,
  MockDossier,
  MockFaqItem,
  MockFiscalEvent,
  MockInvoice,
  MockMessage,
  MockObligation,
} from "./types";

export const mockClients: MockClient[] = [
  {
    id: "cli-001",
    name: "Atlas Trading SARL",
    ice: "002345678000012",
    email: "contact@atlas-trading.ma",
    status: "active",
    dossiersCount: 3,
  },
  {
    id: "cli-002",
    name: "Médina Services",
    ice: "001987654000045",
    email: "info@medina-services.ma",
    status: "active",
    dossiersCount: 2,
  },
  {
    id: "cli-003",
    name: "Rif Consulting",
    ice: "001112223000078",
    email: "hello@rif-consulting.ma",
    status: "prospect",
    dossiersCount: 1,
  },
];

export const mockDossiers: MockDossier[] = [
  {
    id: "dos-001",
    ref: "CCME-2026-0142",
    clientName: "Atlas Trading SARL",
    type: "Création SARL",
    status: "open",
    updatedAt: "2026-05-15",
  },
  {
    id: "dos-002",
    ref: "CCME-2026-0138",
    clientName: "Médina Services",
    type: "Transfert de siège",
    status: "pending",
    updatedAt: "2026-05-12",
  },
  {
    id: "dos-003",
    ref: "CCME-2026-0125",
    clientName: "Rif Consulting",
    type: "Comptabilité annuelle",
    status: "open",
    updatedAt: "2026-05-10",
  },
];

export const mockObligations: MockObligation[] = [
  {
    id: "obl-001",
    label: "Déclaration TVA — T2 2026",
    dueDate: "2026-05-20",
    status: "due",
    clientName: "Atlas Trading SARL",
  },
  {
    id: "obl-002",
    label: "Déclaration IR/IS",
    dueDate: "2026-05-31",
    status: "upcoming",
    clientName: "Médina Services",
  },
  {
    id: "obl-003",
    label: "Déclaration CNSS",
    dueDate: "2026-05-10",
    status: "overdue",
    clientName: "Rif Consulting",
  },
];

export const mockInvoices: MockInvoice[] = [
  {
    id: "fac-001",
    number: "FAC-2026-0089",
    amount: 4500,
    status: "paid",
    date: "2026-04-15",
  },
  {
    id: "fac-002",
    number: "FAC-2026-0094",
    amount: 2800,
    status: "pending",
    date: "2026-05-01",
  },
  {
    id: "fac-003",
    number: "FAC-2026-0098",
    amount: 1200,
    status: "overdue",
    date: "2026-04-01",
  },
];

export const mockDocuments: MockDocument[] = [
  {
    id: "doc-001",
    name: "Statuts — Atlas Trading",
    category: "Juridique",
    uploadedAt: "2026-04-28",
  },
  {
    id: "doc-002",
    name: "PV de nomination",
    category: "Juridique",
    uploadedAt: "2026-05-02",
  },
  {
    id: "doc-003",
    name: "Liasse fiscale 2025",
    category: "Fiscal",
    uploadedAt: "2026-03-15",
  },
];

export const mockMessages: MockMessage[] = [
  {
    id: "msg-001",
    subject: "Documents complémentaires requis",
    from: "Équipe CCME",
    date: "2026-05-14",
    read: false,
  },
  {
    id: "msg-002",
    subject: "Dossier CCME-2026-0142 — mise à jour",
    from: "Équipe CCME",
    date: "2026-05-10",
    read: true,
  },
];

export const mockDeadlines: MockDeadline[] = [
  {
    id: "ech-001",
    label: "TVA trimestrielle",
    date: "2026-05-20",
    type: "fiscal",
  },
  {
    id: "ech-002",
    label: "Assemblée générale annuelle",
    date: "2026-06-30",
    type: "legal",
  },
  {
    id: "ech-003",
    label: "Déclaration CNSS",
    date: "2026-05-10",
    type: "social",
  },
];

export const mockClientCompany = {
  name: "Atlas Trading SARL",
  forme: "SARL",
  ice: "002345678000012",
  rc: "123456",
  ville: "Casablanca",
  gerant: "Karim Benali",
  capital: "100 000 MAD",
  activite: "Import-export de biens de consommation",
};

export const mockBlogPosts: MockBlogPost[] = [
  {
    id: "blog-001",
    title: "Créer une SARL au Maroc en 2026",
    excerpt: "Les étapes clés et documents nécessaires pour constituer votre société.",
    date: "2026-05-01",
    category: "Juridique",
  },
  {
    id: "blog-002",
    title: "Calendrier fiscal des PME",
    excerpt: "Les principales échéances à ne pas manquer cette année.",
    date: "2026-04-15",
    category: "Fiscal",
  },
];

export const mockFaqItems: MockFaqItem[] = [
  {
    id: "faq-001",
    question: "Combien de temps pour créer une SARL ?",
    answer:
      "En moyenne 10 à 15 jours ouvrables, selon la complétude du dossier et les délais OMPIC.",
  },
  {
    id: "faq-002",
    question: "Quels documents pour un transfert de siège ?",
    answer:
      "PV de décision, bail ou titre de propriété du nouveau siège, et formulaires OMPIC.",
  },
  {
    id: "faq-003",
    question: "Proposez-vous un espace client en ligne ?",
    answer:
      "Oui, CCME Manager permet de suivre vos dossiers, documents et échéances en temps réel.",
  },
];

export const mockFiscalCalendar: MockFiscalEvent[] = [
  {
    id: "fis-001",
    label: "Déclaration TVA — T2",
    date: "2026-05-20",
    type: "TVA",
  },
  {
    id: "fis-002",
    label: "Acompte IS",
    date: "2026-06-30",
    type: "IS",
  },
  {
    id: "fis-003",
    label: "Déclaration IR professionnel",
    date: "2026-03-31",
    type: "IR",
  },
];

export const mockDashboardStats = {
  admin: {
    activeClients: 48,
    openDossiers: 23,
    pendingObligations: 12,
    monthlyRevenue: 185000,
  },
  client: {
    openDossiers: 2,
    pendingDocuments: 3,
    upcomingDeadlines: 4,
    unreadMessages: 1,
  },
};
