"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { AssociatesStep } from "@/components/creation-entreprise/form/AssociatesStep";
import { DocumentsStep } from "@/components/creation-entreprise/form/DocumentsStep";
import { RedactionStep } from "@/components/creation-entreprise/form/RedactionStep";
import { FormStepIndicator } from "@/components/creation-entreprise/form/StepIndicator";
import {
  associateRoleIsManager,
  getPersonFullName,
} from "@/lib/creation-entreprise/associate-utils";
import { buildCreationDocumentVariables } from "@/lib/creation-entreprise/variable-mapping";
import {
  FieldError,
  FormWarnings,
  WarningsBanner,
  inputClass,
  inputErrorClass,
} from "@/components/creation-entreprise/form/shared";
import {
  defaultCreationWorkflowSteps,
  getLegalFormConfig,
  getLegalFormOptions,
  isLegalFormSlug,
  subsidiaryMoroccanFormOptions,
} from "@/lib/creation-entreprise/legal-forms";
import {
  generateDossierRef,
  loadRequests,
  saveRequest,
} from "@/lib/creation-entreprise/storage";
import type {
  AssociateEntry,
  CompanyCreationRequest,
  CreationFormState,
  DocumentFileMeta,
  LegalFormConfig,
  LegalFormSlug,
  ManagementEntry,
  WorkflowStepKey,
} from "@/lib/creation-entreprise/types";
import {
  createEmptyAssociate,
  createEmptyExternalManager,
  initialCreationFormState,
} from "@/lib/creation-entreprise/types";
import {
  hasBlockingErrors,
  validateCreationStep,
} from "@/lib/creation-entreprise/validation";

function initDocumentsAvailable(
  config: LegalFormConfig
): Record<string, boolean> {
  return Object.fromEntries(config.documents.map((d) => [d.id, false]));
}

export function CreationDemandeForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [currentStep, setCurrentStep] = useState(0);
  const [form, setForm] = useState<CreationFormState>(initialCreationFormState);
  const [documentFiles, setDocumentFiles] = useState<
    Record<string, DocumentFileMeta | null>
  >({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [warnings, setWarnings] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  const config = useMemo(() => {
    if (!form.legalForm) return null;
    return getLegalFormConfig(form.legalForm);
  }, [form.legalForm]);

  const steps = config?.workflowSteps ?? defaultCreationWorkflowSteps;
  const stepKey = steps[currentStep]?.key;
  const documentVariables = useMemo(() => {
    if (!config) return {};
    return buildCreationDocumentVariables(form, config);
  }, [form, config]);
  const isLastStep = currentStep === steps.length - 1;
  const isDemandeStep = stepKey === "demande";
  const canProceed = isDemandeStep ? Boolean(form.legalForm) : Boolean(config);

  useEffect(() => {
    const raw = searchParams.get("type");
    if (isLegalFormSlug(raw) && !form.legalForm) {
      const cfg = getLegalFormConfig(raw);
      setForm({
        ...initialCreationFormState,
        legalForm: raw,
        associates: cfg.features.singleAssociateOnly
          ? [createEmptyAssociate()]
          : Array.from({ length: Math.max(cfg.minAssociates, 1) }, () =>
              createEmptyAssociate()
            ),
        management: [],
        managerSelectionMode: "",
        selectedManagerAssociateId: "",
        documentsAvailable: initDocumentsAvailable(cfg),
      });
      setDocumentFiles({});
    }
  }, [searchParams, form.legalForm]);

  const patchForm = useCallback((patch: Partial<CreationFormState>) => {
    setForm((f) => ({ ...f, ...patch }));
    setErrors({});
  }, []);

  function handleLegalFormChange(slug: LegalFormSlug) {
    const cfg = getLegalFormConfig(slug);
    const count = cfg.features.singleAssociateOnly
      ? 1
      : Math.max(cfg.minAssociates, 1);
    setForm({
      ...initialCreationFormState,
      legalForm: slug,
      associates: Array.from({ length: count }, () => createEmptyAssociate()),
      management: [],
      managerSelectionMode: "",
      selectedManagerAssociateId: "",
      documentsAvailable: initDocumentsAvailable(cfg),
    });
    setDocumentFiles({});
    setCurrentStep(0);
    setErrors({});
    setWarnings({});
  }

  function goNext() {
    if (!stepKey) return;
    if (isDemandeStep && !form.legalForm) return;
    const activeConfig =
      config ?? (form.legalForm ? getLegalFormConfig(form.legalForm) : null);
    if (!activeConfig) return;
    const result = validateCreationStep(stepKey, form, activeConfig);
    setErrors(result.errors);
    setWarnings(result.warnings);
    if (hasBlockingErrors(result)) return;
    setCurrentStep((s) => Math.min(s + 1, steps.length - 1));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function goPrev() {
    setErrors({});
    setWarnings({});
    setCurrentStep((s) => Math.max(s - 1, 0));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  const handleDocumentFileSelect = useCallback(
    (id: string, documentName: string, file: File) => {
      setDocumentFiles((prev) => ({
        ...prev,
        [id]: {
          documentName,
          fileName: file.name,
          fileSize: file.size,
          selected: true,
        },
      }));
      setForm((f) => ({
        ...f,
        documentsAvailable: { ...f.documentsAvailable, [id]: true },
      }));
    },
    []
  );

  const handleDocumentFileRemove = useCallback((id: string) => {
    setDocumentFiles((prev) => ({ ...prev, [id]: null }));
    setForm((f) => ({
      ...f,
      documentsAvailable: { ...f.documentsAvailable, [id]: false },
    }));
  }, []);

  function updateAssociate(index: number, patch: Partial<AssociateEntry>) {
    setForm((f) => {
      const associates = [...f.associates];
      const next = { ...associates[index], ...patch };
      if (patch.role !== undefined && config) {
        next.isManager = associateRoleIsManager(patch.role, config.slug);
      }
      associates[index] = next;
      if (config?.features.autoCapital100Percent && associates.length === 1) {
        associates[0].percentage = "100";
      }
      let management = f.management;
      let managerSelectionMode = f.managerSelectionMode;
      let selectedManagerAssociateId = f.selectedManagerAssociateId;
      if (next.isManager) {
        management = management.filter((m) => !m.isExternalManager);
        managerSelectionMode = "";
        selectedManagerAssociateId = "";
      }
      return {
        ...f,
        associates,
        management,
        managerSelectionMode,
        selectedManagerAssociateId,
      };
    });
    setErrors({});
  }

  function addAssociate() {
    if (!config) return;
    if (config.features.singleAssociateOnly) return;
    if (
      config.maxAssociates !== undefined &&
      form.associates.length >= config.maxAssociates
    ) {
      return;
    }
    setForm((f) => ({
      ...f,
      associates: [...f.associates, createEmptyAssociate()],
    }));
  }

  function removeAssociate(index: number) {
    if (!config) return;
    if (form.associates.length <= config.minAssociates) return;
    setForm((f) => ({
      ...f,
      associates: f.associates.filter((_, i) => i !== index),
    }));
  }

  function updateManagement(index: number, patch: Partial<ManagementEntry>) {
    setForm((f) => {
      const management = [...f.management];
      management[index] = { ...management[index], ...patch };
      return { ...f, management };
    });
    setErrors({});
  }

  function addExternalManager() {
    setForm((f) => ({
      ...f,
      managerSelectionMode: "external",
      selectedManagerAssociateId: "",
      management: [...f.management, createEmptyExternalManager()],
    }));
    setErrors({});
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!config || !form.legalForm) return;
    const result = validateCreationStep("cloture", form, config);
    setErrors(result.errors);
    setWarnings(result.warnings);
    if (hasBlockingErrors(result)) return;

    setSubmitting(true);
    const existing = loadRequests();
    const dossierRef = generateDossierRef(existing.length);

    const request: CompanyCreationRequest = {
      id: crypto.randomUUID(),
      dossierRef,
      createdAt: new Date().toISOString(),
      status: "Nouvelle demande",
      legalForm: form.legalForm,
      companyInformation: {
        denomination: form.denomination.trim(),
        activite: form.activite.trim(),
        siege: form.siege.trim(),
        capital: form.capital.trim(),
        objetCivil: form.objetCivil.trim() || undefined,
        autreFormeDescription: form.autreFormeDescription.trim() || undefined,
        autreProjetDescription: form.autreProjetDescription.trim() || undefined,
        governanceMode: form.governanceMode || undefined,
        parentCompany: config.features.showParentCompany
          ? {
              name: form.parentCompanyName.trim(),
              country: form.parentCountry.trim(),
              registration: form.parentRegistration.trim(),
              legalRepresentative: form.parentLegalRep.trim(),
              ownershipPercentage: form.parentOwnership.trim() || undefined,
              headOffice: form.parentHeadOffice.trim() || undefined,
            }
          : undefined,
        subsidiaryMoroccanForm: form.subsidiaryMoroccanForm || undefined,
        branch: config.features.showBranchInfo
          ? {
              name: form.branchName.trim(),
              address: form.branchAddress.trim(),
              activity: form.branchActivity.trim(),
              manager: form.branchManager.trim(),
            }
          : undefined,
      },
      associates: form.associates,
      management: form.management,
      capitalDistribution: config.features.showCapitalTable ? form.associates : [],
      documentsMetadata: config.documents.map((d) => ({
        id: d.id,
        documentName: d.name,
        available: form.documentsAvailable[d.id] ?? false,
        file: documentFiles[d.id] ?? undefined,
      })),
      contact: {
        name: form.contactName.trim(),
        telephone: form.telephone.trim(),
        email: form.email.trim(),
        message: form.message.trim(),
        confirmed: form.confirmed,
      },
      documentVariables: buildCreationDocumentVariables(form, config),
    };

    saveRequest(request);
    router.push(
      `/creation-entreprise/demande/confirmation?ref=${encodeURIComponent(dossierRef)}`
    );
  }

  function renderStep() {
    if (!stepKey) return null;

    if (stepKey === "demande") {
        return (
          <div className="space-y-4">
            <p className="text-sm text-[var(--ccme-muted)]">
              Choisissez la forme juridique adaptée à votre projet au Maroc.
            </p>
            <div>
              <label htmlFor="legalForm" className="text-sm font-medium text-[var(--ccme-primary)]">
                Forme juridique <span className="text-red-500">*</span>
              </label>
              <select
                id="legalForm"
                value={form.legalForm}
                onChange={(e) => {
                  const value = e.target.value;
                  if (isLegalFormSlug(value)) handleLegalFormChange(value);
                }}
                className={errors.legalForm ? inputErrorClass : `${inputClass} cursor-pointer bg-white`}
              >
                <option value="">Sélectionnez une forme juridique</option>
                {getLegalFormOptions().map((opt) => (
                  <option key={opt.slug} value={opt.slug}>{opt.label}</option>
                ))}
              </select>
              <FieldError message={errors.legalForm} />
            </div>
            {form.legalForm && (
              <div className="rounded-lg border border-[var(--ccme-border)] bg-[var(--ccme-surface)] px-4 py-3">
                <p className="text-sm font-semibold text-[var(--ccme-primary)]">
                  {getLegalFormConfig(form.legalForm).label}
                </p>
                <p className="mt-1 text-sm text-[var(--ccme-muted)]">
                  {getLegalFormConfig(form.legalForm).description}
                </p>
              </div>
            )}
          </div>
      );
    }

    if (!config) {
      return (
        <p className="text-sm text-[var(--ccme-muted)]">
          Sélectionnez une forme juridique à l&apos;étape 1 pour continuer.
        </p>
      );
    }

    switch (stepKey) {
      case "societe":
        return (
          <div className="space-y-4">
            <FormWarnings items={config.warnings} />
            <div className="rounded-lg bg-[var(--ccme-surface)] px-4 py-3 text-sm text-[var(--ccme-muted)]">
              {config.description}
            </div>
            {[
              { id: "denomination", label: "Dénomination souhaitée", value: form.denomination, key: "denomination" as const },
              { id: "activite", label: "Activité principale", value: form.activite, key: "activite" as const, textarea: true },
              { id: "siege", label: "Siège social", value: form.siege, key: "siege" as const },
            ].map((field) => (
              <div key={field.id}>
                <label htmlFor={field.id} className="text-sm font-medium text-[var(--ccme-primary)]">
                  {field.label} <span className="text-red-500">*</span>
                </label>
                {field.textarea ? (
                  <textarea
                    id={field.id}
                    rows={3}
                    value={field.value}
                    onChange={(e) => patchForm({ [field.key]: e.target.value })}
                    className={`${errors[field.key] ? inputErrorClass : inputClass} resize-y`}
                  />
                ) : (
                  <input
                    id={field.id}
                    type="text"
                    value={field.value}
                    onChange={(e) => patchForm({ [field.key]: e.target.value })}
                    className={errors[field.key] ? inputErrorClass : inputClass}
                  />
                )}
                <FieldError message={errors[field.key]} />
              </div>
            ))}
            {config.features.showCapitalStep && (
              <div>
                <label htmlFor="capital" className="text-sm font-medium text-[var(--ccme-primary)]">
                  Capital social <span className="text-red-500">*</span>
                </label>
                <input
                  id="capital"
                  type="text"
                  value={form.capital}
                  onChange={(e) => patchForm({ capital: e.target.value })}
                  placeholder="Ex. 100 000 MAD"
                  className={errors.capital ? inputErrorClass : inputClass}
                />
                <p className="mt-1 text-xs text-[var(--ccme-muted)]">{config.capitalRulesDescription}</p>
                <FieldError message={errors.capital} />
              </div>
            )}
            {config.features.showObjetCivil && (
              <div>
                <label htmlFor="objetCivil" className="text-sm font-medium text-[var(--ccme-primary)]">
                  Objet civil <span className="text-red-500">*</span>
                </label>
                <textarea
                  id="objetCivil"
                  rows={2}
                  value={form.objetCivil}
                  onChange={(e) => patchForm({ objetCivil: e.target.value })}
                  className={`${errors.objetCivil ? inputErrorClass : inputClass} resize-y`}
                />
                <FieldError message={errors.objetCivil} />
              </div>
            )}
            {config.features.showAutreFields && (
              <>
                <div>
                  <label htmlFor="autreForme" className="text-sm font-medium text-[var(--ccme-primary)]">
                    Forme juridique envisagée <span className="text-red-500">*</span>
                  </label>
                  <input
                    id="autreForme"
                    type="text"
                    value={form.autreFormeDescription}
                    onChange={(e) => patchForm({ autreFormeDescription: e.target.value })}
                    className={errors.autreFormeDescription ? inputErrorClass : inputClass}
                  />
                  <FieldError message={errors.autreFormeDescription} />
                </div>
                <div>
                  <label htmlFor="autreProjet" className="text-sm font-medium text-[var(--ccme-primary)]">
                    Description du projet <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    id="autreProjet"
                    rows={4}
                    value={form.autreProjetDescription}
                    onChange={(e) => patchForm({ autreProjetDescription: e.target.value })}
                    className={`${errors.autreProjetDescription ? inputErrorClass : inputClass} resize-y`}
                  />
                  <FieldError message={errors.autreProjetDescription} />
                </div>
              </>
            )}
            {config.features.showParentCompany && (
              <div className="space-y-4 rounded-lg border border-[var(--ccme-border)] p-4">
                <h3 className="font-semibold text-[var(--ccme-primary)]">Société mère</h3>
                {[
                  { id: "parentName", label: "Raison sociale", key: "parentCompanyName" as const, value: form.parentCompanyName },
                  { id: "parentCountry", label: "Pays", key: "parentCountry" as const, value: form.parentCountry },
                  { id: "parentReg", label: "N° d'immatriculation", key: "parentRegistration" as const, value: form.parentRegistration },
                  { id: "parentRep", label: "Représentant légal", key: "parentLegalRep" as const, value: form.parentLegalRep },
                ].map((f) => (
                  <div key={f.id}>
                    <label htmlFor={f.id} className="text-sm font-medium">{f.label} *</label>
                    <input
                      id={f.id}
                      type="text"
                      value={f.value}
                      onChange={(e) => patchForm({ [f.key]: e.target.value })}
                      className={errors[f.key] ? inputErrorClass : inputClass}
                    />
                    <FieldError message={errors[f.key]} />
                  </div>
                ))}
                {config.slug === "filiale" && (
                  <>
                    <div>
                      <label htmlFor="parentOwn" className="text-sm font-medium">Pourcentage de détention *</label>
                      <input
                        id="parentOwn"
                        type="text"
                        value={form.parentOwnership}
                        onChange={(e) => patchForm({ parentOwnership: e.target.value })}
                        className={errors.parentOwnership ? inputErrorClass : inputClass}
                      />
                      <FieldError message={errors.parentOwnership} />
                    </div>
                    <div>
                      <label htmlFor="subForm" className="text-sm font-medium">Forme marocaine de la filiale *</label>
                      <select
                        id="subForm"
                        value={form.subsidiaryMoroccanForm}
                        onChange={(e) =>
                          patchForm({
                            subsidiaryMoroccanForm: e.target.value as LegalFormSlug,
                          })
                        }
                        className={errors.subsidiaryMoroccanForm ? inputErrorClass : inputClass}
                      >
                        <option value="">Sélectionnez</option>
                        {subsidiaryMoroccanFormOptions.map((s) => (
                          <option key={s} value={s}>
                            {getLegalFormConfig(s).label}
                          </option>
                        ))}
                      </select>
                      <FieldError message={errors.subsidiaryMoroccanForm} />
                    </div>
                  </>
                )}
                {config.slug === "succursale" && (
                  <div>
                    <label htmlFor="parentHQ" className="text-sm font-medium">Siège social (étranger) *</label>
                    <input
                      id="parentHQ"
                      type="text"
                      value={form.parentHeadOffice}
                      onChange={(e) => patchForm({ parentHeadOffice: e.target.value })}
                      className={errors.parentHeadOffice ? inputErrorClass : inputClass}
                    />
                    <FieldError message={errors.parentHeadOffice} />
                  </div>
                )}
              </div>
            )}
            {config.features.showBranchInfo && (
              <div className="space-y-4 rounded-lg border border-[var(--ccme-border)] p-4">
                <h3 className="font-semibold text-[var(--ccme-primary)]">Succursale au Maroc</h3>
                {[
                  { id: "branchName", label: "Nom de la succursale", key: "branchName" as const },
                  { id: "branchAddr", label: "Adresse au Maroc", key: "branchAddress" as const },
                  { id: "branchAct", label: "Activité au Maroc", key: "branchActivity" as const },
                  { id: "branchMgr", label: "Responsable / représentant", key: "branchManager" as const },
                ].map((f) => (
                  <div key={f.id}>
                    <label htmlFor={f.id} className="text-sm font-medium">{f.label} *</label>
                    <input
                      id={f.id}
                      type="text"
                      value={form[f.key]}
                      onChange={(e) => patchForm({ [f.key]: e.target.value })}
                      className={errors[f.key] ? inputErrorClass : inputClass}
                    />
                    <FieldError message={errors[f.key]} />
                  </div>
                ))}
              </div>
            )}
            {config.features.showGovernanceMode && (
              <div>
                <label htmlFor="gov" className="text-sm font-medium">Mode de gouvernance *</label>
                <select
                  id="gov"
                  value={form.governanceMode}
                  onChange={(e) =>
                    patchForm({
                      governanceMode: e.target.value as CreationFormState["governanceMode"],
                    })
                  }
                  className={errors.governanceMode ? inputErrorClass : inputClass}
                >
                  <option value="">Sélectionnez</option>
                  <option value="conseil-administration">Conseil d&apos;administration</option>
                  <option value="directoire-surveillance">Directoire et conseil de surveillance</option>
                </select>
                <FieldError message={errors.governanceMode} />
              </div>
            )}
          </div>
        );

      case "associes":
        if (config.slug === "autre") {
          return (
            <p className="text-sm text-[var(--ccme-muted)]">
              Les informations détaillées sur les associés seront précisées après analyse CCME.
            </p>
          );
        }
        if (config.slug === "succursale") {
          return (
            <div className="space-y-4">
              <p className="text-sm text-[var(--ccme-muted)]">{config.managementRules}</p>
              <div>
                <label htmlFor="branchMgr2" className="text-sm font-medium">
                  {config.labels.manager} <span className="text-red-500">*</span>
                </label>
                <input
                  id="branchMgr2"
                  type="text"
                  value={form.branchManager}
                  onChange={(e) => patchForm({ branchManager: e.target.value })}
                  className={errors.branchManager ? inputErrorClass : inputClass}
                />
                <FieldError message={errors.branchManager} />
              </div>
            </div>
          );
        }
        return (
          <AssociatesStep
            form={form}
            config={config}
            errors={errors}
            warnings={warnings}
            onUpdateAssociate={updateAssociate}
            onAddAssociate={addAssociate}
            onRemoveAssociate={removeAssociate}
            onPatchForm={patchForm}
            onUpdateExternalManager={updateManagement}
            onAddExternalManager={addExternalManager}
          />
        );

      case "capital":
        if (!config.features.showCapitalTable) {
          return (
            <p className="text-sm text-[var(--ccme-muted)]">{config.capitalRulesDescription}</p>
          );
        }
        return (
          <div className="space-y-4">
            <p className="text-sm text-[var(--ccme-muted)]">{config.capitalRulesDescription}</p>
            <WarningsBanner warnings={warnings} />
            <div className="overflow-x-auto rounded-lg border border-[var(--ccme-border)]">
              <table className="min-w-full text-left text-xs">
                <thead className="bg-[var(--ccme-surface)] text-[var(--ccme-muted)]">
                  <tr>
                    <th className="px-3 py-2">Nom</th>
                    <th className="px-3 py-2">CIN / passeport</th>
                    <th className="px-3 py-2">Apport</th>
                    <th className="px-3 py-2">Nature</th>
                    <th className="px-3 py-2">
                      Nombre de {config.labels.capitalUnit}
                    </th>
                    <th className="px-3 py-2">Valeur nominale</th>
                    <th className="px-3 py-2">%</th>
                    <th className="px-3 py-2">Libéré</th>
                  </tr>
                </thead>
                <tbody>
                  {form.associates.map((a, i) => (
                    <tr key={a.id} className="border-t border-[var(--ccme-border)]">
                      <td className="px-3 py-2 font-medium">
                        {getPersonFullName(a) || "—"}
                      </td>
                      <td className="px-3 py-2">
                        <input
                          type="text"
                          value={a.identityNumber}
                          onChange={(e) =>
                            updateAssociate(i, { identityNumber: e.target.value })
                          }
                          className="w-24 rounded border px-1 py-0.5"
                        />
                      </td>
                      <td className="px-3 py-2">
                        <input
                          type="text"
                          value={a.apport}
                          onChange={(e) => updateAssociate(i, { apport: e.target.value })}
                          className="w-20 rounded border px-1 py-0.5"
                        />
                      </td>
                      <td className="px-3 py-2">
                        <input
                          type="text"
                          value={a.natureApport}
                          onChange={(e) => updateAssociate(i, { natureApport: e.target.value })}
                          className="w-20 rounded border px-1 py-0.5"
                        />
                      </td>
                      <td className="px-3 py-2">
                        <input
                          type="text"
                          value={a.units}
                          onChange={(e) => updateAssociate(i, { units: e.target.value })}
                          className="w-16 rounded border px-1 py-0.5"
                        />
                      </td>
                      <td className="px-3 py-2">
                        <input
                          type="text"
                          value={a.nominalValue}
                          onChange={(e) => updateAssociate(i, { nominalValue: e.target.value })}
                          className="w-16 rounded border px-1 py-0.5"
                        />
                      </td>
                      <td className="px-3 py-2">
                        <input
                          type="text"
                          value={a.percentage}
                          onChange={(e) => updateAssociate(i, { percentage: e.target.value })}
                          readOnly={config.features.autoCapital100Percent}
                          className="w-14 rounded border px-1 py-0.5"
                        />
                      </td>
                      <td className="px-3 py-2">
                        <input
                          type="text"
                          value={a.montantLibere}
                          onChange={(e) => updateAssociate(i, { montantLibere: e.target.value })}
                          className="w-20 rounded border px-1 py-0.5"
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        );

      case "documents":
        return (
          <DocumentsStep
            documents={config.documents}
            documentsAvailable={form.documentsAvailable}
            documentFiles={documentFiles}
            onAvailableChange={(id, v) =>
              patchForm({
                documentsAvailable: { ...form.documentsAvailable, [id]: v },
              })
            }
            onFileSelect={handleDocumentFileSelect}
            onFileRemove={handleDocumentFileRemove}
          />
        );

      case "redaction":
        return (
          <RedactionStep
            variables={documentVariables}
            legalForm={form.legalForm as LegalFormSlug}
            governanceMode={form.governanceMode}
            operationType="constitution"
          />
        );

      case "depot":
        return (
          <div className="rounded-lg bg-[var(--ccme-surface)] p-5">
            <h3 className="font-semibold text-[var(--ccme-primary)]">Dépôt et immatriculation</h3>
            <p className="mt-2 text-sm text-[var(--ccme-muted)]">
              CCME assure le dépôt, la légalisation si nécessaire, l&apos;immatriculation au registre
              de commerce et le suivi des formalités complémentaires.
            </p>
          </div>
        );

      case "cloture":
        return (
          <div className="space-y-4">
            <div>
              <label htmlFor="contactName" className="text-sm font-medium">
                Nom du contact <span className="text-red-500">*</span>
              </label>
              <input
                id="contactName"
                type="text"
                value={form.contactName}
                onChange={(e) => patchForm({ contactName: e.target.value })}
                className={errors.contactName ? inputErrorClass : inputClass}
              />
              <FieldError message={errors.contactName} />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="telephone" className="text-sm font-medium">
                  Téléphone <span className="text-red-500">*</span>
                </label>
                <input
                  id="telephone"
                  type="tel"
                  value={form.telephone}
                  onChange={(e) => patchForm({ telephone: e.target.value })}
                  className={errors.telephone ? inputErrorClass : inputClass}
                />
                <FieldError message={errors.telephone} />
              </div>
              <div>
                <label htmlFor="email" className="text-sm font-medium">
                  Email <span className="text-red-500">*</span>
                </label>
                <input
                  id="email"
                  type="email"
                  value={form.email}
                  onChange={(e) => patchForm({ email: e.target.value })}
                  className={errors.email ? inputErrorClass : inputClass}
                />
                <FieldError message={errors.email} />
              </div>
            </div>
            <div>
              <label htmlFor="message" className="text-sm font-medium">
                Message complémentaire
              </label>
              <textarea
                id="message"
                rows={3}
                value={form.message}
                onChange={(e) => patchForm({ message: e.target.value })}
                className={`${inputClass} resize-y`}
              />
            </div>
            <label
              className={`flex items-start gap-3 rounded-lg border p-3 ${
                errors.confirmed ? "border-red-300 bg-red-50" : "border-[var(--ccme-border)]"
              }`}
            >
              <input
                type="checkbox"
                checked={form.confirmed}
                onChange={(e) => patchForm({ confirmed: e.target.checked })}
                className="mt-0.5 h-4 w-4"
              />
              <span className="text-sm text-[var(--ccme-primary)]">
                Je confirme l&apos;exactitude des informations.{" "}
                <span className="text-red-500">*</span>
              </span>
            </label>
            <FieldError message={errors.confirmed} />
          </div>
        );

      default:
        return null;
    }
  }

  return (
    <div className="mx-auto w-full max-w-full space-y-6">
      {steps.length > 0 && (
        <FormStepIndicator steps={steps} currentStep={currentStep} />
      )}

      <form
        onSubmit={handleSubmit}
        className="mx-auto flex w-full max-w-full flex-col rounded-xl border border-[var(--ccme-border)] bg-white shadow-sm"
      >
        <div className="min-h-[280px] p-5 sm:p-6">{renderStep()}</div>

        <footer className="relative z-10 flex w-full flex-row items-center justify-between gap-4 border-t border-[var(--ccme-border)] bg-[var(--ccme-surface)] p-4 sm:p-5">
          <Link
            href="/creation-entreprise"
            className="inline-flex h-11 shrink-0 items-center justify-center rounded-lg border border-black bg-white px-5 text-sm font-semibold text-black hover:bg-neutral-100"
          >
            Annuler
          </Link>
          <div className="flex shrink-0 flex-row items-center justify-end gap-3">
            {currentStep > 0 && (
              <button
                type="button"
                onClick={goPrev}
                className="inline-flex h-11 min-w-[110px] items-center justify-center rounded-lg border border-black bg-white px-5 text-sm font-semibold text-black hover:bg-neutral-100"
              >
                Précédent
              </button>
            )}
            {!isLastStep ? (
              <button
                type="button"
                onClick={goNext}
                disabled={!canProceed}
                className="inline-flex h-11 min-w-[110px] items-center justify-center rounded-lg border border-black bg-black px-6 text-sm font-semibold text-white hover:bg-neutral-800 disabled:opacity-50"
              >
                Suivant
              </button>
            ) : (
              <button
                type="submit"
                disabled={submitting || !config}
                className="inline-flex h-11 min-w-[140px] items-center justify-center rounded-lg border border-black bg-black px-6 text-sm font-semibold text-white hover:bg-neutral-800 disabled:opacity-70"
              >
                {submitting ? "Envoi…" : "Envoyer la demande"}
              </button>
            )}
          </div>
        </footer>
      </form>
    </div>
  );
}
