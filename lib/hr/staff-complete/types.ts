/** Modèle fiche collaborateur complète (RH / Paie) */

export type StaffDocumentRow = {
  id?: string;
  document_type: string;
  document_name: string;
  file_url?: string | null;
  issue_date?: string | null;
  expiry_date?: string | null;
  status?: string | null;
  notes?: string | null;
};

export type StaffCostAllocationRow = {
  id?: string;
  client_id?: number | null;
  dossier_id?: string | null;
  department?: string | null;
  mission?: string | null;
  obligation_id?: string | null;
  project_name?: string | null;
  percentage: number;
  start_date?: string | null;
  end_date?: string | null;
  notes?: string | null;
};

export type StaffHistoryRow = {
  id: string;
  action_type: string;
  field_name?: string | null;
  old_value?: string | null;
  new_value?: string | null;
  changed_by?: string | null;
  changed_at: string;
  notes?: string | null;
  changer_name?: string | null;
};

export type StaffCompleteProfile = {
  id: string;
  first_name: string;
  last_name: string;
  full_name?: string | null;
  email: string;
  personal_email?: string | null;
  role: string;
  is_active: boolean;
  employee_code?: string | null;
  matricule?: string | null;
  tax_identifier?: string | null;
  phone?: string | null;
  mobile?: string | null;
  home_phone?: string | null;
  address?: string | null;
  city?: string | null;
  country?: string | null;
  postal_code?: string | null;
  cin?: string | null;
  cin_expiry_date?: string | null;
  avatar_url?: string | null;
  employee_status?: string | null;
  employee_type?: string | null;
  department?: string | null;
  section?: string | null;
  job_title?: string | null;
  position?: string | null;
  category?: string | null;
  group_name?: string | null;
  manager_id?: string | null;
  contract_type?: string | null;
  primary_dossier_id?: string | null;
  leave_type?: string | null;
  birth_date?: string | null;
  birth_place?: string | null;
  internship_start_date?: string | null;
  internship_end_date?: string | null;
  hire_date?: string | null;
  seniority_date?: string | null;
  seniority_days?: number | null;
  seniority_rate?: number | null;
  contract_start_date?: string | null;
  contract_end_date?: string | null;
  exit_date?: string | null;
  exit_reason?: string | null;
  trial_start_date?: string | null;
  trial_end_date?: string | null;
  gender?: string | null;
  nationality?: string | null;
  marital_status?: string | null;
  children_count?: number | null;
  adult_children_count?: number | null;
  minor_children_count?: number | null;
  dependent_children_count?: number | null;
  allowance_children_count?: number | null;
  tax_deductions?: number | null;
  spouse_dependent?: boolean | null;
  hourly_rate?: number | null;
  hr_metadata?: Record<string, unknown> | null;
  productivity_score?: number | null;
  attendance_score?: number | null;
  compensation?: StaffCompensation | null;
  social?: StaffSocialContributions | null;
  documents: StaffDocumentRow[];
  allocations: StaffCostAllocationRow[];
  arabic?: StaffArabicProfile | null;
  notes?: StaffHrNotes | null;
  history: StaffHistoryRow[];
};

export type StaffCompensation = {
  salary_type?: string | null;
  base_salary?: number | null;
  hourly_rate?: number | null;
  payment_method?: string | null;
  bank_name?: string | null;
  rib_iban?: string | null;
  bank_domiciliation?: string | null;
  second_bank_name?: string | null;
  second_rib_iban?: string | null;
  second_bank_percentage?: number | null;
  net_pay?: number | null;
  rounding_amount?: number | null;
  fixed_bonus?: number | null;
  variable_bonus?: number | null;
  allowances?: number | null;
  benefits_in_kind?: number | null;
  deductions?: number | null;
  zero_balance?: boolean | null;
  effective_date?: string | null;
};

export type StaffSocialContributions = {
  cnss_number?: string | null;
  cnss_affiliation_date?: string | null;
  cimr_number?: string | null;
  cimr_affiliation_date?: string | null;
  has_amo?: boolean | null;
  fixed_ir_rate?: number | null;
  without_cnss?: boolean | null;
  without_cnss_ceiling?: boolean | null;
  without_amo?: boolean | null;
  without_employer_cnss?: boolean | null;
  without_employer_amo?: boolean | null;
  without_tfp?: boolean | null;
  without_ir?: boolean | null;
  without_employee_amo?: boolean | null;
  without_employee_ippe?: boolean | null;
  without_employer_ippe?: boolean | null;
  social_regime?: string | null;
  retirement_fund?: string | null;
  work_accident_insurance?: string | null;
};

export type StaffArabicProfile = {
  arabic_last_name?: string | null;
  arabic_first_name?: string | null;
  arabic_address?: string | null;
  arabic_city?: string | null;
  arabic_cin?: string | null;
  arabic_phone?: string | null;
  arabic_email?: string | null;
  arabic_marital_status?: string | null;
  arabic_birth_date?: string | null;
  arabic_birth_place?: string | null;
  arabic_hire_date?: string | null;
  arabic_position?: string | null;
  arabic_salary?: string | null;
  arabic_cnss_number?: string | null;
};

export type StaffHrNotes = {
  internal_notes?: string | null;
  observations?: string | null;
  alerts?: string | null;
  next_reminder_date?: string | null;
  internal_evaluation?: string | null;
  disciplinary_history?: string | null;
  training_history?: string | null;
};

export const EMPLOYEE_STATUS_OPTIONS = [
  { value: "active", label: "Actif" },
  { value: "inactive", label: "Inactif" },
  { value: "suspended", label: "Suspendu" },
  { value: "exited", label: "Sorti" },
] as const;

export const EMPLOYEE_TYPE_OPTIONS = [
  { value: "employee", label: "Salarié" },
  { value: "intern", label: "Stagiaire" },
  { value: "consultant", label: "Consultant" },
  { value: "partner", label: "Associé" },
  { value: "external", label: "Externe" },
] as const;

export const CONTRACT_TYPE_OPTIONS = [
  { value: "cdi", label: "CDI" },
  { value: "cdd", label: "CDD" },
  { value: "stage", label: "Stage" },
  { value: "external", label: "Prestation externe" },
] as const;

export const MARITAL_STATUS_OPTIONS = [
  { value: "single", label: "Célibataire" },
  { value: "married", label: "Marié(e)" },
  { value: "divorced", label: "Divorcé(e)" },
  { value: "widowed", label: "Veuf(ve)" },
] as const;

export const DOCUMENT_TYPE_OPTIONS = [
  "cin",
  "contrat",
  "avenant",
  "rib",
  "cnss",
  "amo",
  "diplome",
  "cv",
  "photo",
  "medical",
  "autorisation",
  "sortie",
  "solde_compte",
  "recu_solde",
  "certificat_travail",
  "attestation_salaire",
  "autre",
] as const;
