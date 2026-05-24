import { findCatalogEntry } from "./catalog";
import type { ClientObligation, ComplianceDashboardStats, ComplianceInsight } from "./types";

function mockObl(
  id: string,
  code: string,
  clientName: string,
  dueDate: string,
  status: ClientObligation["status"],
  opts: Partial<ClientObligation> = {}
): ClientObligation {
  const cat = findCatalogEntry(code);
  return {
    id,
    obligationCode: code,
    title: cat?.label ?? code,
    category: cat?.category ?? "fiscale",
    subcategory: cat?.subcategory ?? "tva",
    description: cat?.description,
    legalBasis: cat?.legalBasis,
    clientName,
    dueDate,
    status,
    priority: opts.priority ?? "medium",
    riskLevel: opts.riskLevel ?? "medium",
    filingPlatform: cat?.filingPlatform,
    frequency: cat?.frequency,
    requiredDocuments: opts.requiredDocuments ?? ["Relevé bancaire", "Factures achats"],
    missingDocuments: opts.missingDocuments ?? [],
    paymentStatus: opts.paymentStatus ?? "unpaid",
    filingStatus: opts.filingStatus ?? "not_filed",
    ...opts,
  };
}

export const MOCK_COMPLIANCE_OBLIGATIONS: ClientObligation[] = [
  mockObl("o1", "tva_trimestrielle", "Atlas Trading SARL", "2026-05-20", "en_cours", {
    fiscalPeriod: "T2 2026",
    assigneeName: "Sara Benali",
    riskLevel: "high",
    missingDocuments: ["Relevé bancaire mars"],
  }),
  mockObl("o2", "cnss_mensuelle", "Médina Services", "2026-05-10", "en_retard", {
    fiscalPeriod: "Avril 2026",
    assigneeName: "Karim Alaoui",
    riskLevel: "critical",
    penaltyEstimate: 2500,
    paymentStatus: "unpaid",
  }),
  mockObl("o3", "is_acompte", "Rif Consulting", "2026-05-31", "a_preparer", {
    fiscalPeriod: "T1 2026",
    priority: "urgent",
  }),
  mockObl("o4", "ago_annuelle", "GreenTech Maroc", "2026-06-15", "documents_manquants", {
    category: "juridique",
    subcategory: "ago_annuel",
    missingDocuments: ["PV AGO N-1", "États de synthèse signés"],
    assigneeName: "Nadia Tazi",
  }),
  mockObl("o5", "taxe_professionnelle", "Export Plus SARL", "2026-06-30", "prepare", {
    category: "locale",
    subcategory: "tp",
    status: "a_valider",
  }),
  mockObl("o6", "cloture_annuelle", "Atlas Trading SARL", "2026-03-31", "termine", {
    category: "comptable",
    subcategory: "cloture",
    status: "termine",
    paymentStatus: "paid",
    filingStatus: "filed",
  }),
  mockObl("o7", "ir_salaires", "Médina Services", "2026-05-30", "depose", {
    filingStatus: "filed",
    paymentStatus: "paid",
    status: "paye",
  }),
  mockObl("o8", "attestation_fiscale", "Rif Consulting", "2026-05-25", "en_cours", {
    category: "administrative",
    subcategory: "attestations",
  }),
  mockObl("o9", "etat_9421", "GreenTech Maroc", "2026-02-28", "rejete", {
    riskLevel: "high",
    notes: "Rejet DGI — corriger ligne 42",
  }),
  mockObl("o10", "rapprochement_bancaire", "Atlas Trading SARL", "2026-05-15", "bloque", {
    category: "comptable",
    subcategory: "tenue",
    status: "bloque",
  }),
];

export const MOCK_DASHBOARD_STATS: ComplianceDashboardStats = {
  dueToday: 2,
  dueThisWeek: 8,
  dueThisMonth: 24,
  late: 3,
  highRisk: 5,
  missingDocuments: 7,
  unpaid: 4,
  rejected: 1,
  totalActive: 42,
};

export const MOCK_COMPLIANCE_INSIGHTS: ComplianceInsight[] = [
  {
    id: "i1",
    type: "delay",
    title: "3 obligations CNSS en retard",
    description: "Clients Médina Services et Rif Consulting — pénalités estimées 7 500 MAD.",
    severity: "high",
  },
  {
    id: "i2",
    type: "document",
    title: "Documents manquants — AGO",
    description: "GreenTech Maroc : PV et états de synthèse requis avant le 15/06.",
    severity: "medium",
  },
  {
    id: "i3",
    type: "workload",
    title: "Surcharge TVA T2",
    description: "Sara Benali : 6 déclarations TVA à finaliser cette semaine.",
    severity: "high",
  },
];

export const MOCK_CHART_DUE = [
  { week: "S-4", count: 12 },
  { week: "S-3", count: 18 },
  { week: "S-2", count: 15 },
  { week: "S-1", count: 22 },
  { week: "S0", count: 8 },
];

export const MOCK_CHART_BY_CATEGORY = [
  { name: "Fiscal", value: 18 },
  { name: "Social", value: 8 },
  { name: "Juridique", value: 4 },
  { name: "Comptable", value: 6 },
  { name: "Admin", value: 3 },
  { name: "Local", value: 3 },
];
