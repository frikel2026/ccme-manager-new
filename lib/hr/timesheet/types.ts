export const BILLING_STATUSES = ["non_facture", "a_facturer", "facture", "non_facturable"] as const;
export type BillingStatus = (typeof BILLING_STATUSES)[number];

export const VALIDATION_STATUSES = ["brouillon", "soumis", "valide", "rejete"] as const;
export type ValidationStatus = (typeof VALIDATION_STATUSES)[number];

export const BILLING_STATUS_LABELS: Record<BillingStatus, string> = {
  non_facture: "Non facturé",
  a_facturer: "À facturer",
  facture: "Facturé",
  non_facturable: "Non facturable",
};

export const VALIDATION_STATUS_LABELS: Record<ValidationStatus, string> = {
  brouillon: "Brouillon",
  soumis: "Soumis",
  valide: "Validé",
  rejete: "Rejeté",
};

export type TimesheetCategory = {
  id: string;
  code: string;
  label: string;
  description?: string | null;
  isProductive: boolean;
  isBillableDefault: boolean;
  isActive: boolean;
  sortOrder: number;
};

export type TimesheetEntryRow = {
  id: string;
  staffId: string;
  staffName?: string;
  clientId?: string | null;
  clientName?: string | null;
  dossierId?: string | null;
  dossierTitle?: string | null;
  obligationId?: string | null;
  formalityId?: string | null;
  obligationTitle?: string | null;
  obligationLabel?: string | null;
  obligationCategory?: string | null;
  missionId?: string | null;
  missionTitle?: string | null;
  taskId?: string | null;
  taskTitle?: string | null;
  categoryCode: string;
  categoryLabel?: string;
  subcategory?: string | null;
  description?: string | null;
  workedOn: string;
  hours: number;
  durationMinutes: number;
  startTime?: string | null;
  endTime?: string | null;
  isBillable: boolean;
  billingStatus: BillingStatus;
  validationStatus: ValidationStatus;
  validatedBy?: string | null;
  validatedAt?: string | null;
  hourlyRate?: number | null;
  billableAmount?: number | null;
  productivityType: "productive" | "non_productive";
  isTimerEntry: boolean;
  /** Origine de la ligne (liste fusionnée timesheets + tache_heures) */
  entrySource?: "timesheets" | "tache_heures";
  invoiceId?: string | null;
  createdAt?: string;
};

export type TimesheetContextOption = { id: string; label: string };

export type TimesheetObligationCategory =
  | "fiscale"
  | "sociale"
  | "juridique"
  | "office_change"
  | "office_changes"
  | "administrative"
  | "autre"
  | "cabinet"
  | string;

/** Option obligation / formalité pour le Timesheet */
export type TimesheetObligationOption = {
  id: string;
  label: string;
  category: TimesheetObligationCategory;
  categoryLabel: string;
  source: "client" | "catalog" | "fiscal";
  obligationId?: string | null;
  fiscalObligationId?: string | null;
  catalogCode?: string | null;
  clientObligationId?: string | null;
};

export type TimesheetObligationGroup = {
  groupKey: string;
  label: string;
  options: TimesheetObligationOption[];
  /** En-tête de section sans options (ex. « Bibliothèque générale ») */
  isSectionHeader?: boolean;
};

export type TimesheetContextErrors = {
  clients?: string | null;
  dossiers?: string | null;
  obligations?: string | null;
  missions?: string | null;
  tasks?: string | null;
};

export type TimesheetContextPayload = {
  clients: TimesheetContextOption[];
  staff: TimesheetContextOption[];
  dossiers: TimesheetContextOption[];
  obligations: TimesheetContextOption[];
  obligationGroups?: TimesheetObligationGroup[];
  obligationOptions?: TimesheetObligationOption[];
  missions: TimesheetContextOption[];
  tasks: TimesheetContextOption[];
  hints?: {
    dossiers: string | null;
    obligations: string | null;
    missions: string | null;
    tasks: string | null;
  };
  errors?: TimesheetContextErrors;
  /** true si missions/tâches catalogue par défaut (aucune ligne DB) */
  usingFallbackMissions?: boolean;
  usingFallbackTasks?: boolean;
};

export type PeriodFilter = "today" | "week" | "month" | "quarter" | "year" | "custom";

export type PerformanceReviewRow = {
  id?: string;
  employeeId: string;
  employeeName?: string;
  periodMonth: number;
  periodYear: number;
  totalMinutes: number;
  productiveMinutes: number;
  nonProductiveMinutes: number;
  billableMinutes: number;
  nonBillableMinutes: number;
  completedMissions: number;
  completedObligations: number;
  lateTasks: number;
  productivityPct: number;
  billablePct: number;
  qualityScore?: number | null;
  productivityScore?: number | null;
  punctualityScore?: number | null;
  reliabilityScore?: number | null;
  bonusAmount?: number | null;
  bonusReason?: string | null;
  observations?: string | null;
};
