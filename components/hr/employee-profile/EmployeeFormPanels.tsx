"use client";

import { UserX } from "lucide-react";
import {
  FieldGrid,
  ProfileCheckbox,
  ProfileField,
  ProfileSection,
} from "./ProfileFields";
import type { EmployeeTabId } from "@/lib/hr/employee-tabs-config";
import type {
  StaffDocumentRow,
  StaffCostAllocationRow,
  StaffHistoryRow,
} from "@/lib/hr/staff-complete/types";
import {
  CONTRACT_TYPE_OPTIONS,
  DOCUMENT_TYPE_OPTIONS,
  EMPLOYEE_STATUS_OPTIONS,
  EMPLOYEE_TYPE_OPTIONS,
  MARITAL_STATUS_OPTIONS,
} from "@/lib/hr/staff-complete/types";
import { SOCIAL_FLAGS } from "@/lib/hr/staff-complete/form-helpers";
import {
  BACK_OFFICE_ROLES,
  STAFF_ROLE_LABELS,
} from "@/lib/auth/staff-roles";

export type ReferentialOptions = Record<string, { value: string; label: string }[]>;

export type EmployeeFormPanelsProps = {
  activeTab: EmployeeTabId;
  isCreate: boolean;
  readOnly?: boolean;
  canViewSensitive: boolean;
  canEditSensitive: boolean;
  referentialOptions?: ReferentialOptions;
  general: Record<string, string>;
  setGeneralField: (name: string, value: string) => void;
  compForm: Record<string, string>;
  setCompForm: React.Dispatch<React.SetStateAction<Record<string, string>>>;
  socialForm: Record<string, string>;
  setSocialForm: React.Dispatch<React.SetStateAction<Record<string, string>>>;
  arabicForm: Record<string, string>;
  setArabicForm: React.Dispatch<React.SetStateAction<Record<string, string>>>;
  notesForm: Record<string, string>;
  setNotesForm: React.Dispatch<React.SetStateAction<Record<string, string>>>;
  documents: StaffDocumentRow[];
  setDocuments: React.Dispatch<React.SetStateAction<StaffDocumentRow[]>>;
  allocations: StaffCostAllocationRow[];
  setAllocations: React.Dispatch<React.SetStateAction<StaffCostAllocationRow[]>>;
  history?: StaffHistoryRow[];
};

function refOpts(
  options: ReferentialOptions | undefined,
  key: string,
  allowEmpty = true
): { value: string; label: string }[] {
  const list = options?.[key] ?? [];
  return allowEmpty ? [{ value: "", label: "— Sélectionner —" }, ...list] : list;
}

function SensitiveLocked() {
  return (
    <div className="rounded-xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-900">
      <UserX className="mb-2 h-5 w-5" />
      Accès restreint — réservé à la direction, l&apos;administration et la paie.
    </div>
  );
}

export function EmployeeFormPanels(props: EmployeeFormPanelsProps) {
  const {
    activeTab,
    isCreate,
    readOnly = false,
    canViewSensitive,
    canEditSensitive,
    referentialOptions,
    general,
    setGeneralField,
    compForm,
    setCompForm,
    socialForm,
    setSocialForm,
    arabicForm,
    setArabicForm,
    notesForm,
    setNotesForm,
    documents,
    setDocuments,
    allocations,
    setAllocations,
    history = [],
  } = props;

  const setArabic = (n: string, v: string) => setArabicForm((p) => ({ ...p, [n]: v }));
  const setNotes = (n: string, v: string) => setNotesForm((p) => ({ ...p, [n]: v }));

  function updateDoc(i: number, field: keyof StaffDocumentRow, value: string) {
    setDocuments((d) => d.map((row, idx) => (idx === i ? { ...row, [field]: value } : row)));
  }

  function updateAlloc(i: number, field: keyof StaffCostAllocationRow, value: string | number) {
    setAllocations((a) =>
      a.map((row, idx) => (idx === i ? { ...row, [field]: value } : row))
    );
  }

  switch (activeTab) {
    case "general":
      return (
        <ProfileSection title="Identité & contact">
          <FieldGrid>
            <ProfileField label="Code collaborateur" name="employee_code" value={general.employee_code} onChange={setGeneralField} disabled={readOnly} />
            <ProfileField label="Matricule" name="matricule" value={general.matricule} onChange={setGeneralField} disabled={readOnly} />
            <ProfileField label="Prénom *" name="first_name" value={general.first_name} onChange={setGeneralField} disabled={readOnly} />
            <ProfileField label="Nom *" name="last_name" value={general.last_name} onChange={setGeneralField} disabled={readOnly} />
            <ProfileField label="Nom complet" name="full_name" value={general.full_name} onChange={setGeneralField} disabled={readOnly} hint="Généré automatiquement si vide" />
            <ProfileField label="Email professionnel *" name="email" type="email" value={general.email} onChange={setGeneralField} disabled={readOnly || !isCreate} />
            <ProfileField label="Email personnel" name="personal_email" type="email" value={general.personal_email} onChange={setGeneralField} disabled={readOnly} />
            {isCreate && (
              <ProfileField
                label="Mot de passe temporaire *"
                name="temporary_password"
                type="password"
                value={general.temporary_password}
                onChange={setGeneralField}
                disabled={readOnly}
                hint="8 caractères minimum — stocké uniquement dans Supabase Auth"
              />
            )}
            <ProfileField label="CIN" name="cin" value={general.cin} onChange={setGeneralField} disabled={readOnly || !canEditSensitive} />
            <ProfileField label="Expiration CIN" name="cin_expiry_date" type="date" value={general.cin_expiry_date} onChange={setGeneralField} disabled={readOnly} />
            <ProfileField label="N° IF" name="tax_identifier" value={general.tax_identifier} onChange={setGeneralField} disabled={readOnly} />
            <ProfileField label="Téléphone" name="phone" value={general.phone} onChange={setGeneralField} disabled={readOnly} />
            <ProfileField label="Mobile / GSM" name="mobile" value={general.mobile} onChange={setGeneralField} disabled={readOnly} />
            <ProfileField label="Tél. domicile" name="home_phone" value={general.home_phone} onChange={setGeneralField} disabled={readOnly} />
            <ProfileField label="Adresse" name="address" value={general.address} onChange={setGeneralField} disabled={readOnly} />
            <ProfileField label="Ville" name="city" value={general.city} onChange={setGeneralField} disabled={readOnly} />
            <ProfileField label="Code postal" name="postal_code" value={general.postal_code} onChange={setGeneralField} disabled={readOnly} />
            <ProfileField label="Pays" name="country" value={general.country} onChange={setGeneralField} disabled={readOnly} />
            <ProfileField
              label="Fonction"
              name="job_title"
              type="select"
              options={refOpts(referentialOptions, "functions")}
              value={general.job_title}
              onChange={setGeneralField}
              disabled={readOnly}
            />
            <ProfileField
              label="Service / département"
              name="department"
              type="select"
              options={refOpts(referentialOptions, "departments")}
              value={general.department}
              onChange={setGeneralField}
              disabled={readOnly}
            />
            <ProfileField
              label="Statut"
              name="employee_status"
              type="select"
              options={[...EMPLOYEE_STATUS_OPTIONS]}
              value={general.employee_status}
              onChange={setGeneralField}
              disabled={readOnly}
            />
            <ProfileField
              label="Type collaborateur"
              name="employee_type"
              type="select"
              options={[...EMPLOYEE_TYPE_OPTIONS]}
              value={general.employee_type}
              onChange={setGeneralField}
              disabled={readOnly}
            />
            <ProfileField
              label="Rôle système *"
              name="role"
              type="select"
              options={BACK_OFFICE_ROLES.map((r) => ({ value: r, label: STAFF_ROLE_LABELS[r] }))}
              value={general.role}
              onChange={setGeneralField}
              disabled={readOnly}
            />
          </FieldGrid>
        </ProfileSection>
      );

    case "dates":
      return (
        <ProfileSection title="Dates clés">
          <FieldGrid>
            <ProfileField label="Date de naissance" name="birth_date" type="date" value={general.birth_date} onChange={setGeneralField} disabled={readOnly} />
            <ProfileField label="Lieu de naissance" name="birth_place" value={general.birth_place} onChange={setGeneralField} disabled={readOnly} />
            <ProfileField label="Début stage" name="internship_start_date" type="date" value={general.internship_start_date} onChange={setGeneralField} disabled={readOnly} />
            <ProfileField label="Fin stage" name="internship_end_date" type="date" value={general.internship_end_date} onChange={setGeneralField} disabled={readOnly} />
            <ProfileField label="Date d'embauche" name="hire_date" type="date" value={general.hire_date} onChange={setGeneralField} disabled={readOnly} />
            <ProfileField label="Date ancienneté" name="seniority_date" type="date" value={general.seniority_date} onChange={setGeneralField} disabled={readOnly} />
            <ProfileField label="Jours ancienneté" name="seniority_days" type="number" value={general.seniority_days} onChange={setGeneralField} disabled={readOnly} />
            <ProfileField label="Taux ancienneté (%)" name="seniority_rate" type="number" value={general.seniority_rate} onChange={setGeneralField} disabled={readOnly} />
            <ProfileField label="Début contrat" name="contract_start_date" type="date" value={general.contract_start_date} onChange={setGeneralField} disabled={readOnly} />
            <ProfileField label="Fin contrat" name="contract_end_date" type="date" value={general.contract_end_date} onChange={setGeneralField} disabled={readOnly} />
            <ProfileField label="Date sortie" name="exit_date" type="date" value={general.exit_date} onChange={setGeneralField} disabled={readOnly} />
            <ProfileField label="Motif sortie" name="exit_reason" value={general.exit_reason} onChange={setGeneralField} disabled={readOnly} />
            <ProfileField label="Essai — début" name="trial_start_date" type="date" value={general.trial_start_date} onChange={setGeneralField} disabled={readOnly} />
            <ProfileField label="Essai — fin" name="trial_end_date" type="date" value={general.trial_end_date} onChange={setGeneralField} disabled={readOnly} />
          </FieldGrid>
        </ProfileSection>
      );

    case "assignments":
      return (
        <ProfileSection title="Affectations & contrat">
          <FieldGrid>
            <ProfileField
              label="Type contrat"
              name="contract_type"
              type="select"
              options={[...CONTRACT_TYPE_OPTIONS]}
              value={general.contract_type}
              onChange={setGeneralField}
              disabled={readOnly}
            />
            <ProfileField
              label="Service / département"
              name="department"
              type="select"
              options={refOpts(referentialOptions, "departments")}
              value={general.department}
              onChange={setGeneralField}
              disabled={readOnly}
            />
            <ProfileField
              label="Section"
              name="section"
              type="select"
              options={refOpts(referentialOptions, "sections")}
              value={general.section}
              onChange={setGeneralField}
              disabled={readOnly}
            />
            <ProfileField
              label="Fonction / poste"
              name="job_title"
              type="select"
              options={refOpts(referentialOptions, "functions")}
              value={general.job_title}
              onChange={setGeneralField}
              disabled={readOnly}
            />
            <ProfileField
              label="Catégorie"
              name="category"
              type="select"
              options={refOpts(referentialOptions, "categories")}
              value={general.category}
              onChange={setGeneralField}
              disabled={readOnly}
            />
            <ProfileField
              label="Groupement"
              name="group_name"
              type="select"
              options={refOpts(referentialOptions, "groups")}
              value={general.group_name}
              onChange={setGeneralField}
              disabled={readOnly}
            />
            <ProfileField
              label="Type de paie"
              name="payroll_type"
              type="select"
              options={refOpts(referentialOptions, "payroll_types")}
              value={general.payroll_type}
              onChange={setGeneralField}
              disabled={readOnly}
            />
            <ProfileField label="Responsable hiérarchique (ID)" name="manager_id" value={general.manager_id} onChange={setGeneralField} disabled={readOnly} />
            <ProfileField
              label="Type congé"
              name="leave_type"
              type="select"
              options={refOpts(referentialOptions, "leave_categories")}
              value={general.leave_type}
              onChange={setGeneralField}
              disabled={readOnly}
            />
            <ProfileField label="Clients affectés" name="assigned_clients" value={general.assigned_clients} onChange={setGeneralField} disabled={readOnly} hint="Liste ou IDs séparés par virgule" />
            <ProfileField label="Dossiers affectés" name="assigned_dossiers" value={general.assigned_dossiers} onChange={setGeneralField} disabled={readOnly} />
            <ProfileField label="Obligations affectées" name="assigned_obligations" value={general.assigned_obligations} onChange={setGeneralField} disabled={readOnly} />
          </FieldGrid>
        </ProfileSection>
      );

    case "civil":
      return (
        <ProfileSection title="État civil">
          <FieldGrid>
            <ProfileField label="Genre" name="gender" value={general.gender} onChange={setGeneralField} disabled={readOnly} />
            <ProfileField label="Nationalité" name="nationality" value={general.nationality} onChange={setGeneralField} disabled={readOnly} />
            <ProfileField
              label="Situation familiale"
              name="marital_status"
              type="select"
              options={[...MARITAL_STATUS_OPTIONS]}
              value={general.marital_status}
              onChange={setGeneralField}
              disabled={readOnly}
            />
            <ProfileField label="Nombre d'enfants" name="children_count" type="number" value={general.children_count} onChange={setGeneralField} disabled={readOnly} />
            <ProfileField label="Enfants majeurs" name="adult_children_count" type="number" value={general.adult_children_count} onChange={setGeneralField} disabled={readOnly} />
            <ProfileField label="Enfants mineurs" name="minor_children_count" type="number" value={general.minor_children_count} onChange={setGeneralField} disabled={readOnly} />
            <ProfileField label="Enfants à charge" name="dependent_children_count" type="number" value={general.dependent_children_count} onChange={setGeneralField} disabled={readOnly} />
            <ProfileField label="Enfants allocations" name="allowance_children_count" type="number" value={general.allowance_children_count} onChange={setGeneralField} disabled={readOnly} />
            <ProfileField label="Déductions fiscales" name="tax_deductions" type="number" value={general.tax_deductions} onChange={setGeneralField} disabled={readOnly} />
            <div className="flex items-end">
              <ProfileCheckbox
                label="Conjoint à charge"
                name="spouse_dependent"
                checked={general.spouse_dependent === "true"}
                onChange={(n, c) => setGeneralField(n, c ? "true" : "false")}
                disabled={readOnly}
              />
            </div>
          </FieldGrid>
        </ProfileSection>
      );

    case "compensation":
      if (!canViewSensitive) return <SensitiveLocked />;
      return (
        <ProfileSection title="Rémunération">
          <FieldGrid>
            {Object.entries(compForm).map(([key, val]) => {
              if (key === "zero_balance") {
                return (
                  <div key={key} className="flex items-end">
                    <ProfileCheckbox
                      label="Solde nul"
                      name={key}
                      checked={val === "true"}
                      onChange={(n, c) => setCompForm((p) => ({ ...p, [n]: c ? "true" : "false" }))}
                      disabled={readOnly || !canEditSensitive}
                    />
                  </div>
                );
              }
                if (key === "bank_name") {
                  return (
                    <ProfileField
                      key={key}
                      label="Banque principale"
                      name={key}
                      type="select"
                      options={refOpts(referentialOptions, "banks")}
                      value={val}
                      onChange={(n, v) => setCompForm((p) => ({ ...p, [n]: v }))}
                      disabled={readOnly || !canEditSensitive}
                    />
                  );
                }
                if (key === "second_bank_name") {
                  return (
                    <ProfileField
                      key={key}
                      label="Banque secondaire"
                      name={key}
                      type="select"
                      options={refOpts(referentialOptions, "banks")}
                      value={val}
                      onChange={(n, v) => setCompForm((p) => ({ ...p, [n]: v }))}
                      disabled={readOnly || !canEditSensitive}
                    />
                  );
                }
                const labels: Record<string, string> = {
                  salary_type: "Type rémunération",
                  base_salary: "Salaire de base",
                  hourly_rate: "Salaire horaire",
                  payment_method: "Mode paiement",
                  bank_name: "Banque principale",
                rib_iban: "RIB / IBAN principal",
                bank_domiciliation: "Domiciliation bancaire",
                second_bank_name: "Banque secondaire",
                second_rib_iban: "RIB / IBAN secondaire",
                second_bank_percentage: "% répartition banque 2",
                net_pay: "Net à payer",
                rounding_amount: "Arrondis",
                fixed_bonus: "Prime fixe",
                variable_bonus: "Prime variable",
                allowances: "Indemnités",
                benefits_in_kind: "Avantages en nature",
                deductions: "Retenues diverses",
                effective_date: "Date d'effet",
              };
              return (
                <ProfileField
                  key={key}
                  label={labels[key] ?? key}
                  name={key}
                  type={
                    key.includes("date")
                      ? "date"
                      : key.includes("salary") ||
                          key.includes("bonus") ||
                          key.includes("pay") ||
                          key.includes("amount") ||
                          key.includes("percentage")
                        ? "number"
                        : "text"
                  }
                  value={val}
                  onChange={(n, v) => setCompForm((p) => ({ ...p, [n]: v }))}
                  disabled={readOnly || !canEditSensitive}
                />
              );
            })}
          </FieldGrid>
        </ProfileSection>
      );

    case "social":
      if (!canViewSensitive) return <SensitiveLocked />;
      return (
        <ProfileSection title="Cotisations sociales (Maroc)">
          <FieldGrid>
            <ProfileField label="N° CNSS" name="cnss_number" value={socialForm.cnss_number} onChange={(n, v) => setSocialForm((p) => ({ ...p, [n]: v }))} disabled={readOnly || !canEditSensitive} />
            <ProfileField label="Affiliation CNSS" name="cnss_affiliation_date" type="date" value={socialForm.cnss_affiliation_date} onChange={(n, v) => setSocialForm((p) => ({ ...p, [n]: v }))} disabled={readOnly || !canEditSensitive} />
            <ProfileField label="N° CIMR" name="cimr_number" value={socialForm.cimr_number} onChange={(n, v) => setSocialForm((p) => ({ ...p, [n]: v }))} disabled={readOnly || !canEditSensitive} />
            <ProfileField label="Affiliation CIMR" name="cimr_affiliation_date" type="date" value={socialForm.cimr_affiliation_date} onChange={(n, v) => setSocialForm((p) => ({ ...p, [n]: v }))} disabled={readOnly || !canEditSensitive} />
            <ProfileField label="Taux IR fixe" name="fixed_ir_rate" type="number" value={socialForm.fixed_ir_rate} onChange={(n, v) => setSocialForm((p) => ({ ...p, [n]: v }))} disabled={readOnly || !canEditSensitive} />
            <ProfileField label="Régime social" name="social_regime" value={socialForm.social_regime} onChange={(n, v) => setSocialForm((p) => ({ ...p, [n]: v }))} disabled={readOnly || !canEditSensitive} />
            <ProfileField label="Assurance AT" name="work_accident_insurance" value={socialForm.work_accident_insurance} onChange={(n, v) => setSocialForm((p) => ({ ...p, [n]: v }))} disabled={readOnly || !canEditSensitive} />
          </FieldGrid>
          <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {SOCIAL_FLAGS.map(({ key, label }) => (
              <ProfileCheckbox
                key={key}
                label={label}
                name={key}
                checked={socialForm[key] === "true"}
                onChange={(n, c) => setSocialForm((p) => ({ ...p, [n]: c ? "true" : "false" }))}
                disabled={readOnly || !canEditSensitive}
              />
            ))}
          </div>
        </ProfileSection>
      );

    case "documents":
      return (
        <ProfileSection title="Documents administratifs">
          {documents.length === 0 && (
            <p className="text-sm text-[var(--ccme-muted)]">Aucun document. Ajoutez les pièces du dossier RH.</p>
          )}
          <div className="space-y-4">
            {documents.map((doc, i) => (
              <div key={doc.id ?? i} className="rounded-lg border border-[var(--ccme-border)] p-4">
                <FieldGrid>
                  <ProfileField
                    label="Type"
                    name="document_type"
                    type="select"
                    options={DOCUMENT_TYPE_OPTIONS.map((t) => ({ value: t, label: t }))}
                    value={doc.document_type}
                    onChange={(_, v) => updateDoc(i, "document_type", v)}
                    disabled={readOnly}
                  />
                  <ProfileField label="Nom" name="document_name" value={doc.document_name} onChange={(_, v) => updateDoc(i, "document_name", v)} disabled={readOnly} />
                  <ProfileField label="URL fichier" name="file_url" value={doc.file_url ?? ""} onChange={(_, v) => updateDoc(i, "file_url", v)} disabled={readOnly} />
                  <ProfileField label="Date" name="issue_date" type="date" value={doc.issue_date ?? ""} onChange={(_, v) => updateDoc(i, "issue_date", v)} disabled={readOnly} />
                  <ProfileField label="Expiration" name="expiry_date" type="date" value={doc.expiry_date ?? ""} onChange={(_, v) => updateDoc(i, "expiry_date", v)} disabled={readOnly} />
                  <ProfileField label="Statut" name="status" value={doc.status ?? "active"} onChange={(_, v) => updateDoc(i, "status", v)} disabled={readOnly} />
                  <ProfileField label="Notes" name="notes" value={doc.notes ?? ""} onChange={(_, v) => updateDoc(i, "notes", v)} disabled={readOnly} />
                </FieldGrid>
              </div>
            ))}
          </div>
          {!readOnly && (
            <button
              type="button"
              className="mt-4 text-sm font-medium text-[var(--ccme-accent)] hover:underline"
              onClick={() =>
                setDocuments((d) => [
                  ...d,
                  { document_type: "autre", document_name: "", status: "active" },
                ])
              }
            >
              + Ajouter un document
            </button>
          )}
        </ProfileSection>
      );

    case "allocations":
      return (
        <ProfileSection title="Répartition analytique">
          {allocations.length === 0 && (
            <p className="text-sm text-[var(--ccme-muted)]">Définissez la répartition du coût salarié par client, mission ou département.</p>
          )}
          <div className="space-y-4">
            {allocations.map((row, i) => (
              <div key={row.id ?? i} className="rounded-lg border border-dashed border-[var(--ccme-border)] p-4">
                <FieldGrid>
                  <ProfileField label="Client (ID)" name="client_id" type="number" value={row.client_id != null ? String(row.client_id) : ""} onChange={(_, v) => updateAlloc(i, "client_id", v ? Number(v) : 0)} disabled={readOnly} />
                  <ProfileField label="Dossier (UUID)" name="dossier_id" value={row.dossier_id ?? ""} onChange={(_, v) => updateAlloc(i, "dossier_id", v)} disabled={readOnly} />
                    <ProfileField label="Département" name="department" value={row.department ?? ""} onChange={(_, v) => updateAlloc(i, "department", v)} disabled={readOnly} />
                    <ProfileField
                      label="Mission / tâche"
                      name="mission"
                      type="select"
                      options={refOpts(referentialOptions, "tasks")}
                      value={row.mission ?? ""}
                      onChange={(_, v) => updateAlloc(i, "mission", v)}
                      disabled={readOnly}
                    />
                    <ProfileField
                      label="Projet"
                      name="project_name"
                      type="select"
                      options={refOpts(referentialOptions, "projects")}
                      value={row.project_name ?? ""}
                      onChange={(_, v) => updateAlloc(i, "project_name", v)}
                      disabled={readOnly}
                    />
                  <ProfileField label="Pourcentage %" name="percentage" type="number" value={String(row.percentage ?? "")} onChange={(_, v) => updateAlloc(i, "percentage", Number(v))} disabled={readOnly} />
                  <ProfileField label="Début" name="start_date" type="date" value={row.start_date ?? ""} onChange={(_, v) => updateAlloc(i, "start_date", v)} disabled={readOnly} />
                  <ProfileField label="Fin" name="end_date" type="date" value={row.end_date ?? ""} onChange={(_, v) => updateAlloc(i, "end_date", v)} disabled={readOnly} />
                  <ProfileField label="Commentaire" name="notes" value={row.notes ?? ""} onChange={(_, v) => updateAlloc(i, "notes", v)} disabled={readOnly} />
                </FieldGrid>
              </div>
            ))}
          </div>
          {!readOnly && (
            <button
              type="button"
              className="mt-4 text-sm font-medium text-[var(--ccme-accent)] hover:underline"
              onClick={() =>
                setAllocations((a) => [...a, { percentage: 0, department: "", mission: "" }])
              }
            >
              + Ligne de répartition
            </button>
          )}
        </ProfileSection>
      );

    case "arabic":
      return (
        <ProfileSection title="الفiche بالعربية">
          <FieldGrid>
            <ProfileField label="النسب" name="arabic_last_name" value={arabicForm.arabic_last_name} onChange={setArabic} disabled={readOnly} dir="rtl" />
            <ProfileField label="الاسم" name="arabic_first_name" value={arabicForm.arabic_first_name} onChange={setArabic} disabled={readOnly} dir="rtl" />
            <ProfileField label="العنوان" name="arabic_address" value={arabicForm.arabic_address} onChange={setArabic} disabled={readOnly} dir="rtl" />
            <ProfileField label="المدينة" name="arabic_city" value={arabicForm.arabic_city} onChange={setArabic} disabled={readOnly} dir="rtl" />
            <ProfileField label="رقم البطاقة الوطنية" name="arabic_cin" value={arabicForm.arabic_cin} onChange={setArabic} disabled={readOnly} dir="rtl" />
            <ProfileField label="الهاتف" name="arabic_phone" value={arabicForm.arabic_phone} onChange={setArabic} disabled={readOnly} dir="rtl" />
            <ProfileField label="البريد الإلكتروني" name="arabic_email" value={arabicForm.arabic_email} onChange={setArabic} disabled={readOnly} dir="rtl" />
            <ProfileField label="الحالة العائلية" name="arabic_marital_status" value={arabicForm.arabic_marital_status} onChange={setArabic} disabled={readOnly} dir="rtl" />
            <ProfileField label="تاريخ الازدياد" name="arabic_birth_date" value={arabicForm.arabic_birth_date} onChange={setArabic} disabled={readOnly} dir="rtl" />
            <ProfileField label="مكان الازدياد" name="arabic_birth_place" value={arabicForm.arabic_birth_place} onChange={setArabic} disabled={readOnly} dir="rtl" />
            <ProfileField label="تاريخ التوظيف" name="arabic_hire_date" value={arabicForm.arabic_hire_date} onChange={setArabic} disabled={readOnly} dir="rtl" />
            <ProfileField label="المنصب" name="arabic_position" value={arabicForm.arabic_position} onChange={setArabic} disabled={readOnly} dir="rtl" />
            <ProfileField label="الأجرة" name="arabic_salary" value={arabicForm.arabic_salary} onChange={setArabic} disabled={readOnly || !canViewSensitive} dir="rtl" />
            <ProfileField label="رقم الضمان الاجتماعي" name="arabic_cnss_number" value={arabicForm.arabic_cnss_number} onChange={setArabic} disabled={readOnly} dir="rtl" />
          </FieldGrid>
        </ProfileSection>
      );

    case "notes":
      return (
        <ProfileSection title="Notes RH">
          <div className="grid gap-4">
            <ProfileField label="Notes internes" name="internal_notes" type="textarea" value={notesForm.internal_notes} onChange={setNotes} disabled={readOnly} />
            <ProfileField label="Observations" name="observations" type="textarea" value={notesForm.observations} onChange={setNotes} disabled={readOnly} />
            <ProfileField label="Alertes" name="alerts" type="textarea" value={notesForm.alerts} onChange={setNotes} disabled={readOnly} />
            <ProfileField label="Prochain rappel" name="next_reminder_date" type="date" value={notesForm.next_reminder_date} onChange={setNotes} disabled={readOnly} />
            <ProfileField label="Évaluation interne" name="internal_evaluation" type="textarea" value={notesForm.internal_evaluation} onChange={setNotes} disabled={readOnly} />
            <ProfileField label="Historique formation" name="training_history" type="textarea" value={notesForm.training_history} onChange={setNotes} disabled={readOnly} />
          </div>
        </ProfileSection>
      );

    case "history":
      if (isCreate) {
        return (
          <ProfileSection title="Historique">
            <p className="text-sm text-[var(--ccme-muted)]">
              L&apos;historique des modifications sera disponible après la création du collaborateur.
            </p>
          </ProfileSection>
        );
      }
      return (
        <ProfileSection title="Historique des modifications">
          {history.length === 0 ? (
            <p className="text-sm text-[var(--ccme-muted)]">Aucun événement enregistré.</p>
          ) : (
            <ul className="divide-y divide-[var(--ccme-border)]">
              {history.map((h) => (
                <li key={h.id} className="flex flex-wrap justify-between gap-2 py-3 text-sm">
                  <div>
                    <span className="font-medium">{h.action_type}</span>
                    {h.field_name && <span className="text-[var(--ccme-muted)]"> · {h.field_name}</span>}
                  </div>
                  <time className="text-xs text-[var(--ccme-muted)]">
                    {new Date(h.changed_at).toLocaleString("fr-FR")}
                  </time>
                </li>
              ))}
            </ul>
          )}
        </ProfileSection>
      );

    default:
      return null;
  }
}
