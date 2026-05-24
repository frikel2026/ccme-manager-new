/**
 * Moroccan Compliance Center — types
 *
 * Le référentiel des obligations client contient uniquement les obligations
 * récurrentes ou périodiques. Les opérations ponctuelles sont traitées dans
 * leurs modules spécialisés (Actes juridiques, Administration, RH/Paie, etc.).
 */

export const COMPLIANCE_CATEGORIES = [
  "fiscale",
  "sociale",
  "juridique",
  "comptable",
  "administrative",
  "locale",
  "office_changes",
  "cabinet",
] as const;

export type ComplianceCategory = (typeof COMPLIANCE_CATEGORIES)[number];

export const OBLIGATION_STATUSES = [
  "a_preparer",
  "en_cours",
  "attente_client",
  "attente_administration",
  "prepare",
  "depose",
  "paye",
  "rejete",
  "a_corriger",
  "termine",
  "annule",
  "documents_manquants",
  "a_valider",
  "en_retard",
  "bloque",
  "archive",
] as const;

export type ObligationStatus = (typeof OBLIGATION_STATUSES)[number];

export const LEGACY_STATUS_MAP: Record<string, ObligationStatus> = {
  pending: "a_preparer",
  in_progress: "en_cours",
  submitted: "depose",
  paid: "paye",
  late: "en_retard",
  cancelled: "archive",
  due: "a_preparer",
  upcoming: "a_preparer",
  overdue: "en_retard",
};

export type RiskLevel = "low" | "medium" | "high" | "critical";
export type Priority = "low" | "medium" | "high" | "urgent" | "critical";

export type ObligationFrequency = "monthly" | "quarterly" | "annual" | "one_off" | "weekly";

export type CatalogEntry = {
  code: string;
  label: string;
  category: ComplianceCategory;
  subcategory: string;
  description?: string;
  legalBasis?: string;
  frequency: ObligationFrequency;
  filingPlatform?: string;
  dueDay?: number;
  /** true = obligation récurrente/périodique (affichée dans fiche client) */
  isRecurring: boolean;
  /** authority / organisme de dépôt */
  authority?: string;
};

export type ClientObligation = {
  id: string;
  obligationCode: string;
  title: string;
  category: ComplianceCategory;
  subcategory: string;
  subcategoryLabel?: string;
  description?: string;
  legalBasis?: string;
  clientId?: string | null;
  clientName?: string;
  dossierId?: string | null;
  dueDate: string;
  periodStart?: string | null;
  periodEnd?: string | null;
  fiscalPeriod?: string;
  frequency?: string;
  status: ObligationStatus;
  filingStatus?: string;
  paymentStatus?: string;
  priority: Priority;
  riskLevel: RiskLevel;
  penaltyEstimate?: number;
  amount?: number;
  assignedTo?: string | null;
  assigneeName?: string;
  filingPlatform?: string;
  requiredDocuments: string[];
  missingDocuments: string[];
  reference?: string;
  notes?: string;
  source?: string | null;
  timeSpentMinutes?: number;
  costAmount?: number | null;
  billingStatus?: string | null;
  generatedDocuments?: string[];
  attachments?: unknown[];
  createdAt?: string;
  updatedAt?: string;
  isLate?: boolean;
};

export type ComplianceDashboardStats = {
  dueToday: number;
  dueThisWeek: number;
  dueThisMonth: number;
  late: number;
  highRisk: number;
  missingDocuments: number;
  unpaid: number;
  rejected: number;
  totalActive: number;
};

export type ComplianceInsight = {
  id: string;
  type: "delay" | "risk" | "document" | "payment" | "workload";
  title: string;
  description: string;
  severity: "low" | "medium" | "high";
};
