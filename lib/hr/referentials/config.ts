/** Référentiels RH & Paie — configuration des onglets et tables */

export type ReferentialResourceId =
  | "categories"
  | "sections"
  | "departments"
  | "functions"
  | "payroll_types"
  | "groups"
  | "banks"
  | "accounting_plan"
  | "payroll_items"
  | "insurances"
  | "benefits"
  | "projects"
  | "tasks"
  | "leave_categories";

export type ReferentialFieldType = "text" | "number" | "boolean" | "date" | "select" | "textarea";

export type ReferentialFieldDef = {
  key: string;
  label: string;
  type?: ReferentialFieldType;
  required?: boolean;
  options?: { value: string; label: string }[];
  selectFrom?: ReferentialResourceId;
};

export type ReferentialConfig = {
  id: ReferentialResourceId;
  label: string;
  table: string;
  codeKey: string;
  nameKey: string;
  listColumns: { key: string; label: string }[];
  fields: ReferentialFieldDef[];
};

export const HR_REFERENTIAL_TABS: ReferentialConfig[] = [
  {
    id: "categories",
    label: "Catégories",
    table: "hr_categories",
    codeKey: "code",
    nameKey: "name",
    listColumns: [
      { key: "code", label: "Code" },
      { key: "name", label: "Libellé" },
      { key: "description", label: "Description" },
    ],
    fields: [
      { key: "code", label: "Code", required: true },
      { key: "name", label: "Nom", required: true },
      { key: "description", label: "Description", type: "textarea" },
      { key: "sort_order", label: "Ordre", type: "number" },
      { key: "is_active", label: "Actif", type: "boolean" },
    ],
  },
  {
    id: "sections",
    label: "Sections",
    table: "hr_sections",
    codeKey: "code",
    nameKey: "name",
    listColumns: [
      { key: "code", label: "Code" },
      { key: "name", label: "Libellé" },
      { key: "department_id", label: "Département" },
    ],
    fields: [
      { key: "code", label: "Code", required: true },
      { key: "name", label: "Nom", required: true },
      { key: "description", label: "Description", type: "textarea" },
      { key: "department_id", label: "Département", selectFrom: "departments" },
      { key: "sort_order", label: "Ordre", type: "number" },
      { key: "is_active", label: "Actif", type: "boolean" },
    ],
  },
  {
    id: "departments",
    label: "Départements",
    table: "hr_departments",
    codeKey: "code",
    nameKey: "name",
    listColumns: [
      { key: "code", label: "Code" },
      { key: "name", label: "Libellé" },
    ],
    fields: [
      { key: "code", label: "Code", required: true },
      { key: "name", label: "Nom", required: true },
      { key: "description", label: "Description", type: "textarea" },
      { key: "sort_order", label: "Ordre", type: "number" },
      { key: "is_active", label: "Actif", type: "boolean" },
    ],
  },
  {
    id: "functions",
    label: "Fonctions",
    table: "hr_functions",
    codeKey: "code",
    nameKey: "name",
    listColumns: [
      { key: "code", label: "Code" },
      { key: "name", label: "Libellé" },
    ],
    fields: [
      { key: "code", label: "Code", required: true },
      { key: "name", label: "Nom", required: true },
      { key: "description", label: "Description", type: "textarea" },
      { key: "category_id", label: "Catégorie", selectFrom: "categories" },
      { key: "sort_order", label: "Ordre", type: "number" },
      { key: "is_active", label: "Actif", type: "boolean" },
    ],
  },
  {
    id: "payroll_types",
    label: "Types de paie",
    table: "payroll_types",
    codeKey: "code",
    nameKey: "name",
    listColumns: [
      { key: "code", label: "Code" },
      { key: "name", label: "Libellé" },
      { key: "periodicity", label: "Périodicité" },
    ],
    fields: [
      { key: "code", label: "Code", required: true },
      { key: "name", label: "Nom", required: true },
      { key: "description", label: "Description", type: "textarea" },
      {
        key: "periodicity",
        label: "Périodicité",
        type: "select",
        options: [
          { value: "monthly", label: "Mensuel" },
          { value: "weekly", label: "Hebdomadaire" },
          { value: "daily", label: "Journalier" },
        ],
      },
      { key: "sort_order", label: "Ordre", type: "number" },
      { key: "is_active", label: "Actif", type: "boolean" },
    ],
  },
  {
    id: "groups",
    label: "Groupements",
    table: "hr_groups",
    codeKey: "code",
    nameKey: "name",
    listColumns: [
      { key: "code", label: "Code" },
      { key: "name", label: "Libellé" },
    ],
    fields: [
      { key: "code", label: "Code", required: true },
      { key: "name", label: "Nom", required: true },
      { key: "description", label: "Description", type: "textarea" },
      { key: "sort_order", label: "Ordre", type: "number" },
      { key: "is_active", label: "Actif", type: "boolean" },
    ],
  },
  {
    id: "banks",
    label: "Banques",
    table: "hr_banks",
    codeKey: "code",
    nameKey: "name",
    listColumns: [
      { key: "code", label: "Code" },
      { key: "name", label: "Banque" },
      { key: "swift_code", label: "SWIFT" },
    ],
    fields: [
      { key: "code", label: "Code", required: true },
      { key: "name", label: "Nom", required: true },
      { key: "swift_code", label: "Code SWIFT" },
      { key: "rib_prefix", label: "Préfixe RIB" },
      { key: "address", label: "Adresse", type: "textarea" },
      { key: "sort_order", label: "Ordre", type: "number" },
      { key: "is_active", label: "Actif", type: "boolean" },
    ],
  },
  {
    id: "accounting_plan",
    label: "Plan comptable",
    table: "accounting_plan",
    codeKey: "account_number",
    nameKey: "account_name",
    listColumns: [
      { key: "account_number", label: "N° compte" },
      { key: "account_name", label: "Intitulé" },
      { key: "account_type", label: "Type" },
    ],
    fields: [
      { key: "account_number", label: "N° compte", required: true },
      { key: "account_name", label: "Intitulé", required: true },
      { key: "account_type", label: "Type de compte" },
      { key: "description", label: "Description", type: "textarea" },
      { key: "sort_order", label: "Ordre", type: "number" },
      { key: "is_active", label: "Actif", type: "boolean" },
    ],
  },
  {
    id: "payroll_items",
    label: "Rubriques de paie",
    table: "payroll_items",
    codeKey: "code",
    nameKey: "name",
    listColumns: [
      { key: "code", label: "Code" },
      { key: "name", label: "Rubrique" },
      { key: "item_type", label: "Type" },
    ],
    fields: [
      { key: "code", label: "Code", required: true },
      { key: "name", label: "Nom", required: true },
      {
        key: "item_type",
        label: "Type",
        type: "select",
        options: [
          { value: "gain", label: "Gain" },
          { value: "retenue", label: "Retenue" },
          { value: "avantage", label: "Avantage" },
          { value: "cotisation", label: "Cotisation" },
          { value: "indemnite", label: "Indemnité" },
          { value: "prime", label: "Prime" },
        ],
      },
      { key: "calculation_type", label: "Mode calcul" },
      { key: "amount", label: "Montant", type: "number" },
      { key: "rate", label: "Taux %", type: "number" },
      { key: "taxable", label: "Imposable", type: "boolean" },
      { key: "cnss_subject", label: "Soumis CNSS", type: "boolean" },
      { key: "amo_subject", label: "Soumis AMO", type: "boolean" },
      { key: "ir_subject", label: "Soumis IR", type: "boolean" },
      { key: "sort_order", label: "Ordre", type: "number" },
      { key: "is_active", label: "Actif", type: "boolean" },
    ],
  },
  {
    id: "insurances",
    label: "Assurances",
    table: "insurance_companies",
    codeKey: "code",
    nameKey: "name",
    listColumns: [
      { key: "code", label: "Code" },
      { key: "name", label: "Assureur" },
      { key: "contract_number", label: "Contrat" },
    ],
    fields: [
      { key: "code", label: "Code", required: true },
      { key: "name", label: "Nom", required: true },
      { key: "contact_name", label: "Contact" },
      { key: "phone", label: "Téléphone" },
      { key: "email", label: "Email" },
      { key: "address", label: "Adresse", type: "textarea" },
      { key: "contract_number", label: "N° contrat" },
      { key: "sort_order", label: "Ordre", type: "number" },
      { key: "is_active", label: "Actif", type: "boolean" },
    ],
  },
  {
    id: "benefits",
    label: "Avantages",
    table: "benefit_items",
    codeKey: "code",
    nameKey: "name",
    listColumns: [
      { key: "code", label: "Code" },
      { key: "name", label: "Avantage" },
      { key: "benefit_type", label: "Type" },
    ],
    fields: [
      { key: "code", label: "Code", required: true },
      { key: "name", label: "Nom", required: true },
      { key: "description", label: "Description", type: "textarea" },
      { key: "benefit_type", label: "Type avantage" },
      { key: "taxable", label: "Imposable", type: "boolean" },
      { key: "sort_order", label: "Ordre", type: "number" },
      { key: "is_active", label: "Actif", type: "boolean" },
    ],
  },
  {
    id: "projects",
    label: "Projets",
    table: "hr_projects",
    codeKey: "code",
    nameKey: "name",
    listColumns: [
      { key: "code", label: "Code" },
      { key: "name", label: "Projet" },
      { key: "status", label: "Statut" },
    ],
    fields: [
      { key: "code", label: "Code", required: true },
      { key: "name", label: "Nom", required: true },
      { key: "description", label: "Description", type: "textarea" },
      { key: "client_id", label: "Client (ID)", type: "number" },
      { key: "start_date", label: "Début", type: "date" },
      { key: "end_date", label: "Fin", type: "date" },
      { key: "status", label: "Statut" },
      { key: "sort_order", label: "Ordre", type: "number" },
      { key: "is_active", label: "Actif", type: "boolean" },
    ],
  },
  {
    id: "tasks",
    label: "Tâches",
    table: "hr_tasks_ref",
    codeKey: "code",
    nameKey: "name",
    listColumns: [
      { key: "code", label: "Code" },
      { key: "name", label: "Tâche" },
      { key: "is_billable", label: "Facturable" },
    ],
    fields: [
      { key: "code", label: "Code", required: true },
      { key: "name", label: "Nom", required: true },
      { key: "description", label: "Description", type: "textarea" },
      { key: "project_id", label: "Projet", selectFrom: "projects" },
      { key: "default_duration", label: "Durée (h)", type: "number" },
      { key: "is_billable", label: "Facturable", type: "boolean" },
      { key: "sort_order", label: "Ordre", type: "number" },
      { key: "is_active", label: "Actif", type: "boolean" },
    ],
  },
  {
    id: "leave_categories",
    label: "Catégories congés",
    table: "leave_categories",
    codeKey: "code",
    nameKey: "name",
    listColumns: [
      { key: "code", label: "Code" },
      { key: "name", label: "Congé" },
      { key: "annual_days", label: "Jours/an" },
    ],
    fields: [
      { key: "code", label: "Code", required: true },
      { key: "name", label: "Nom", required: true },
      { key: "description", label: "Description", type: "textarea" },
      { key: "annual_days", label: "Jours annuels", type: "number" },
      { key: "is_paid", label: "Payé", type: "boolean" },
      { key: "sort_order", label: "Ordre", type: "number" },
      { key: "is_active", label: "Actif", type: "boolean" },
    ],
  },
];

export function getReferentialConfig(id: string): ReferentialConfig | undefined {
  return HR_REFERENTIAL_TABS.find((t) => t.id === id);
}

export const EMPLOYEE_FORM_REFERENTIALS: ReferentialResourceId[] = [
  "departments",
  "sections",
  "functions",
  "categories",
  "groups",
  "payroll_types",
  "banks",
  "projects",
  "tasks",
  "leave_categories",
];
