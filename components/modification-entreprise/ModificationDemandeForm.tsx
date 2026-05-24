"use client";

import Link from "next/link";
import { Plus, Trash2 } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { FormStepIndicator } from "@/components/creation-entreprise/form/StepIndicator";
import { ModificationRedactionStep } from "@/components/modification-entreprise/form/ModificationRedactionStep";
import {
  FieldError,
  inputClass,
  inputErrorClass,
} from "@/components/creation-entreprise/form/shared";
import {
  generateDossierRef,
  loadRequests,
  saveRequest,
  updateRequest,
} from "@/lib/modification-entreprise/storage";
import {
  MODIFICATION_DEFINITIONS,
  getModificationBySlug,
  type ModificationSlug,
} from "@/lib/modification-entreprise/catalog";
import type { ModificationRequest } from "@/lib/modification-entreprise/types";
import type {
  GovernanceMode,
  LegalFormSlug,
  WorkflowStepDefinition,
} from "@/lib/creation-entreprise/types";
import { getLegalFormOptions } from "@/lib/creation-entreprise/legal-forms";
import { toLegalFormCode } from "@/lib/legal-erp/legal-form-map";
import type { ModificationInput } from "@/lib/modification-engine/types";

// ─── Types ────────────────────────────────────────────────────────────────────

type ModificationEntry = {
  id: string;
  slug: ModificationSlug | "";
  subtypeCode: string;
  variables: Record<string, string>;
  selectedClauseCodes: string[];
};

type FormState = {
  modifications: ModificationEntry[];
  legalForm: LegalFormSlug | "";
  governanceMode: GovernanceMode | "";
  denomination: string;
  rcNumber: string;
  ice: string;
  siege: string;
  contactName: string;
  email: string;
  phone: string;
  message: string;
  confirmed: boolean;
  documentsProvided: Record<string, boolean>;
  redactionVariables: Record<string, string>;
};

// ─── Constantes ───────────────────────────────────────────────────────────────

const WORKFLOW_STEPS: WorkflowStepDefinition[] = [
  { key: "demande",   label: "Demande",    hint: "Type(s) de modification, société et contact." },
  { key: "documents", label: "Documents",  hint: "Pièces à réunir pour ce dossier." },
  { key: "redaction", label: "Rédaction",  hint: "Génération des actes juridiques." },
  { key: "cloture",   label: "Validation", hint: "Confirmation et envoi au cabinet." },
];

function makeEntry(): ModificationEntry {
  return {
    id: crypto.randomUUID(),
    slug: "",
    subtypeCode: "",
    variables: {},
    selectedClauseCodes: [],
  };
}

const INITIAL_STATE: FormState = {
  modifications: [makeEntry()],
  legalForm: "",
  governanceMode: "",
  denomination: "",
  rcNumber: "",
  ice: "",
  siege: "",
  contactName: "",
  email: "",
  phone: "",
  message: "",
  confirmed: false,
  documentsProvided: {},
  redactionVariables: {},
};

function isModificationSlug(v: unknown): v is ModificationSlug {
  return typeof v === "string" && MODIFICATION_DEFINITIONS.some((m) => m.slug === v);
}

// ─── Composant ────────────────────────────────────────────────────────────────

export function ModificationDemandeForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [currentStep, setCurrentStep] = useState(0);
  const [form, setForm] = useState<FormState>(INITIAL_STATE);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [dossierRef, setDossierRef] = useState("");

  // Pré-remplissage depuis ?type=slug
  useEffect(() => {
    const raw = searchParams.get("type");
    if (isModificationSlug(raw) && form.modifications[0]?.slug === "") {
      setForm((f) => ({
        ...f,
        modifications: [{ ...f.modifications[0], slug: raw, subtypeCode: "" }],
      }));
    }
  }, [searchParams, form.modifications]);

  const stepKey = WORKFLOW_STEPS[currentStep]?.key;
  const isLastStep = currentStep === WORKFLOW_STEPS.length - 1;

  const legalFormCode = useMemo(
    () => toLegalFormCode(form.legalForm as LegalFormSlug, form.governanceMode),
    [form.legalForm, form.governanceMode]
  );

  // Les modifications valides (avec slug)
  const validModifications = useMemo(
    () => form.modifications.filter((m) => m.slug !== ""),
    [form.modifications]
  );

  const isMixed = validModifications.length > 1;

  // ModificationInput pour le moteur
  const modificationInputs = useMemo<ModificationInput[]>(
    () =>
      validModifications.map((m, i) => {
        const def = getModificationBySlug(m.slug as ModificationSlug);
        return {
          id: m.id,
          code: def?.operationCode ?? m.slug,
          subtypeCode: m.subtypeCode || null,
          label: def?.label ?? m.slug,
          variables: m.variables,
          selectedClauseCodes: m.selectedClauseCodes,
          isPrimary: i === 0,
        };
      }),
    [validModifications]
  );

  const patch = useCallback((p: Partial<FormState>) => {
    setForm((f) => ({ ...f, ...p }));
    setErrors({});
  }, []);

  function patchEntry(id: string, update: Partial<ModificationEntry>) {
    setForm((f) => ({
      ...f,
      modifications: f.modifications.map((m) =>
        m.id === id ? { ...m, ...update } : m
      ),
    }));
    setErrors({});
  }

  function addEntry() {
    setForm((f) => ({
      ...f,
      modifications: [...f.modifications, makeEntry()],
    }));
  }

  function removeEntry(id: string) {
    setForm((f) => ({
      ...f,
      modifications: f.modifications.filter(
        (m) => m.id !== id || f.modifications.length === 1
      ),
    }));
  }

  // ── Validation ──────────────────────────────────────────────────────────────

  function validateCurrentStep(): boolean {
    const next: Record<string, string> = {};

    if (stepKey === "demande") {
      for (const entry of form.modifications) {
        if (!entry.slug) {
          next[`mod_${entry.id}`] = "Sélectionnez un type de modification.";
        } else {
          const def = getModificationBySlug(entry.slug as ModificationSlug);
          if (def && def.subtypes.length > 0 && !entry.subtypeCode) {
            next[`sub_${entry.id}`] = "Sélectionnez un sous-type.";
          }
        }
      }
      if (!form.legalForm) next.legalForm = "Forme juridique requise.";
      if (!form.denomination.trim()) next.denomination = "Dénomination sociale requise.";
      if (!form.siege.trim()) next.siege = "Siège social requis.";
      if (!form.contactName.trim()) next.contactName = "Nom du contact requis.";
      if (!form.email.trim() || !form.email.includes("@")) next.email = "Email valide requis.";
    }

    if (stepKey === "cloture") {
      if (!form.confirmed) next.confirmed = "Vous devez confirmer pour envoyer la demande.";
    }

    setErrors(next);
    return Object.keys(next).length === 0;
  }

  function goNext() {
    if (!validateCurrentStep()) return;
    setCurrentStep((s) => Math.min(s + 1, WORKFLOW_STEPS.length - 1));
    setServerError(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function goPrev() {
    setErrors({});
    setCurrentStep((s) => Math.max(s - 1, 0));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  // ── Soumission ──────────────────────────────────────────────────────────────

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!validateCurrentStep() || validModifications.length === 0) return;

    setSubmitting(true);
    setServerError(null);

    const existing = loadRequests();
    const ref = dossierRef || generateDossierRef(existing.length);
    setDossierRef(ref);

    const primaryMod = validModifications[0];
    const primaryDef = getModificationBySlug(primaryMod.slug as ModificationSlug);

    const request: ModificationRequest = {
      id: crypto.randomUUID(),
      dossierRef: ref,
      createdAt: new Date().toISOString(),
      status: "Nouvelle demande",
      modificationSlug: primaryMod.slug as ModificationSlug,
      operationCode: primaryDef?.operationCode ?? primaryMod.slug,
      operationSubtypeCode: primaryMod.subtypeCode || null,
      legalForm: form.legalForm as LegalFormSlug,
      company: {
        denomination: form.denomination.trim(),
        rcNumber: form.rcNumber.trim(),
        ice: form.ice.trim(),
        siege: form.siege.trim(),
      },
      contact: {
        fullName: form.contactName.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
      },
      documentVariables: form.redactionVariables,
    };
    saveRequest(request);

    try {
      const res = await fetch("/api/modification/dossiers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          dossierRef: ref,
          modifications: modificationInputs.map((m, i) => ({
            code: m.code,
            subtypeCode: m.subtypeCode,
            label: m.label,
            isPrimary: i === 0,
            variables: m.variables ?? {},
            selectedClauseCodes: m.selectedClauseCodes ?? [],
          })),
          legalForm: form.legalForm,
          governanceMode: form.governanceMode,
          company: request.company,
          contact: request.contact,
        }),
      });

      const json = (await res.json()) as {
        ok?: boolean; dossierId?: string; error?: string;
      };
      if (!res.ok || !json.ok) {
        throw new Error(json.error ?? "Erreur lors de la création du dossier");
      }
      if (json.dossierId) {
        updateRequest(ref, { supabaseDossierId: json.dossierId });
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Erreur réseau";
      setServerError(
        `${msg}. Votre demande a été enregistrée localement, mais la synchronisation a échoué.`
      );
    }

    setSubmitting(false);
    router.push(
      `/modification-entreprise/demande/confirmation?ref=${encodeURIComponent(ref)}`
    );
  }

  // ── Variables fusionnées pour la rédaction ───────────────────────────────────

  const mergedDocumentVariables = useMemo(() => {
    const base: Record<string, string> = {
      denomination: form.denomination,
      rc_number: form.rcNumber,
      ice: form.ice,
      siege: form.siege,
    };
    for (const entry of form.modifications) {
      Object.assign(base, entry.variables);
    }
    Object.assign(base, form.redactionVariables);
    return base;
  }, [form]);

  // ─── Rendu des étapes ────────────────────────────────────────────────────────

  function renderDemande() {
    return (
      <div className="space-y-6">
        {/* Modifications sélectionnées */}
        <div>
          <p className="text-sm font-medium text-[var(--ccme-primary)]">
            {isMixed
              ? `${validModifications.length} modifications sélectionnées (dossier mixte)`
              : "Type de modification"}
            {" "}<span className="text-red-500">*</span>
          </p>

          <div className="mt-3 space-y-4">
            {form.modifications.map((entry, idx) => {
              const def = entry.slug ? getModificationBySlug(entry.slug as ModificationSlug) : null;
              return (
                <div
                  key={entry.id}
                  className="rounded-lg border border-[var(--ccme-border)] bg-[var(--ccme-surface)] p-3"
                >
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-[var(--ccme-muted)]">
                      #{idx + 1}
                    </span>
                    <select
                      value={entry.slug}
                      onChange={(e) => {
                        const val = e.target.value;
                        patchEntry(entry.id, {
                          slug: isModificationSlug(val) ? val : "",
                          subtypeCode: "",
                        });
                      }}
                      className={
                        errors[`mod_${entry.id}`]
                          ? `${inputErrorClass} flex-1`
                          : `${inputClass} flex-1 cursor-pointer bg-white`
                      }
                    >
                      <option value="">Sélectionnez une modification</option>
                      {MODIFICATION_DEFINITIONS.map((m) => (
                        <option key={m.slug} value={m.slug}>
                          {m.label}
                        </option>
                      ))}
                    </select>
                    {form.modifications.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeEntry(entry.id)}
                        className="text-red-500 hover:text-red-700"
                        title="Retirer cette modification"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                  <FieldError message={errors[`mod_${entry.id}`]} />

                  {def && def.subtypes.length > 0 && (
                    <div className="mt-3">
                      <label className="text-xs font-medium text-[var(--ccme-primary)]">
                        Sous-type <span className="text-red-500">*</span>
                      </label>
                      <select
                        value={entry.subtypeCode}
                        onChange={(e) =>
                          patchEntry(entry.id, { subtypeCode: e.target.value })
                        }
                        className={
                          errors[`sub_${entry.id}`]
                            ? `${inputErrorClass} cursor-pointer bg-white`
                            : `${inputClass} cursor-pointer bg-white`
                        }
                      >
                        <option value="">Sélectionnez un sous-type</option>
                        {def.subtypes.map((s) => (
                          <option key={s.code} value={s.code}>
                            {s.label}
                          </option>
                        ))}
                      </select>
                      <FieldError message={errors[`sub_${entry.id}`]} />
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <button
            type="button"
            onClick={addEntry}
            className="mt-3 flex items-center gap-2 text-sm font-medium text-[var(--ccme-accent)] hover:underline"
          >
            <Plus className="h-4 w-4" /> Ajouter une autre modification (dossier mixte)
          </button>

          {isMixed && (
            <p className="mt-2 text-xs text-violet-700">
              Modification mixte activée — la checklist des documents sera fusionnée automatiquement.
            </p>
          )}
        </div>

        {/* Forme juridique */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="text-sm font-medium text-[var(--ccme-primary)]">
              Forme juridique <span className="text-red-500">*</span>
            </label>
            <select
              value={form.legalForm}
              onChange={(e) => patch({ legalForm: e.target.value as LegalFormSlug })}
              className={
                errors.legalForm
                  ? `${inputErrorClass} cursor-pointer bg-white`
                  : `${inputClass} cursor-pointer bg-white`
              }
            >
              <option value="">Sélectionnez</option>
              {getLegalFormOptions().map((opt) => (
                <option key={opt.slug} value={opt.slug}>{opt.label}</option>
              ))}
            </select>
            <FieldError message={errors.legalForm} />
          </div>
          {form.legalForm === "sa" && (
            <div>
              <label className="text-sm font-medium text-[var(--ccme-primary)]">
                Mode de gouvernance
              </label>
              <select
                value={form.governanceMode}
                onChange={(e) =>
                  patch({ governanceMode: e.target.value as GovernanceMode | "" })
                }
                className={`${inputClass} cursor-pointer bg-white`}
              >
                <option value="">Conseil d&apos;administration (défaut)</option>
                <option value="conseil-administration">Conseil d&apos;administration</option>
                <option value="directoire-surveillance">Directoire et CS</option>
              </select>
            </div>
          )}
        </div>

        {/* Société */}
        <div>
          <label className="text-sm font-medium text-[var(--ccme-primary)]">
            Dénomination sociale <span className="text-red-500">*</span>
          </label>
          <input type="text" value={form.denomination}
            onChange={(e) => patch({ denomination: e.target.value })}
            className={errors.denomination ? inputErrorClass : inputClass} />
          <FieldError message={errors.denomination} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="text-sm font-medium text-[var(--ccme-primary)]">N° RC</label>
            <input type="text" value={form.rcNumber}
              onChange={(e) => patch({ rcNumber: e.target.value })} className={inputClass} />
          </div>
          <div>
            <label className="text-sm font-medium text-[var(--ccme-primary)]">ICE</label>
            <input type="text" value={form.ice}
              onChange={(e) => patch({ ice: e.target.value })} className={inputClass} />
          </div>
        </div>
        <div>
          <label className="text-sm font-medium text-[var(--ccme-primary)]">
            Siège social <span className="text-red-500">*</span>
          </label>
          <input type="text" value={form.siege}
            onChange={(e) => patch({ siege: e.target.value })}
            className={errors.siege ? inputErrorClass : inputClass} />
          <FieldError message={errors.siege} />
        </div>

        {/* Contact */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="text-sm font-medium text-[var(--ccme-primary)]">
              Nom du contact <span className="text-red-500">*</span>
            </label>
            <input type="text" value={form.contactName}
              onChange={(e) => patch({ contactName: e.target.value })}
              className={errors.contactName ? inputErrorClass : inputClass} />
            <FieldError message={errors.contactName} />
          </div>
          <div>
            <label className="text-sm font-medium text-[var(--ccme-primary)]">
              Email <span className="text-red-500">*</span>
            </label>
            <input type="email" value={form.email}
              onChange={(e) => patch({ email: e.target.value })}
              className={errors.email ? inputErrorClass : inputClass} />
            <FieldError message={errors.email} />
          </div>
        </div>
        <div>
          <label className="text-sm font-medium text-[var(--ccme-primary)]">Téléphone</label>
          <input type="tel" value={form.phone}
            onChange={(e) => patch({ phone: e.target.value })} className={inputClass} />
        </div>
      </div>
    );
  }

  function renderDocuments() {
    const allDocs = validModifications.flatMap(
      (m) => getModificationBySlug(m.slug as ModificationSlug)?.requiredDocuments ?? []
    );
    const unique = Array.from(
      new Map(allDocs.map((d) => [d.code, d])).values()
    );

    if (unique.length === 0) {
      return (
        <p className="text-sm text-[var(--ccme-muted)]">
          Sélectionnez un type de modification à l&apos;étape 1 pour voir la liste des pièces.
        </p>
      );
    }

    return (
      <div className="space-y-3">
        <p className="text-sm text-[var(--ccme-muted)]">
          Cochez les pièces déjà disponibles. Vous pourrez les téléverser plus tard depuis le dossier.
        </p>
        {unique.map((doc) => (
          <label key={doc.code}
            className="flex items-start gap-3 rounded-lg border border-[var(--ccme-border)] bg-white p-3 text-sm">
            <input type="checkbox" className="mt-1"
              checked={form.documentsProvided[doc.code] ?? false}
              onChange={(e) =>
                patch({ documentsProvided: { ...form.documentsProvided, [doc.code]: e.target.checked } })
              } />
            <span>
              <span className="font-medium text-[var(--ccme-primary)]">{doc.label}</span>
              <span className="ml-2 text-xs text-[var(--ccme-muted)]">
                {doc.isRequired ? "Obligatoire" : "Optionnel"}
              </span>
            </span>
          </label>
        ))}
      </div>
    );
  }

  function renderRedaction() {
    if (validModifications.length === 0 || !form.legalForm) {
      return (
        <p className="text-sm text-[var(--ccme-muted)]">
          Renseignez la forme juridique et sélectionnez au moins une modification à l&apos;étape 1.
        </p>
      );
    }
    return (
      <ModificationRedactionStep
        modifications={modificationInputs}
        legalFormCode={legalFormCode}
        documentVariables={mergedDocumentVariables}
      />
    );
  }

  function renderCloture() {
    return (
      <div className="space-y-4">
        <div className="rounded-lg border border-[var(--ccme-border)] bg-[var(--ccme-surface)] p-4 text-sm">
          <p className="font-semibold text-[var(--ccme-primary)]">Récapitulatif</p>
          <ul className="mt-3 space-y-1 text-[var(--ccme-muted)]">
            {validModifications.map((m, i) => {
              const def = getModificationBySlug(m.slug as ModificationSlug);
              return (
                <li key={m.id}>
                  {i === 0 ? "Opération principale" : `Modification ${i + 1}`} :{" "}
                  <span className="font-medium text-[var(--ccme-primary)]">{def?.label ?? m.slug}</span>
                  {m.subtypeCode && (
                    <span className="text-[var(--ccme-muted)]"> · {m.subtypeCode}</span>
                  )}
                </li>
              );
            })}
            <li>Société : <span className="font-medium text-[var(--ccme-primary)]">{form.denomination}</span></li>
            <li>Forme juridique : <span className="font-medium text-[var(--ccme-primary)]">{form.legalForm}</span></li>
            <li>Contact : <span className="font-medium text-[var(--ccme-primary)]">{form.contactName} — {form.email}</span></li>
          </ul>
        </div>

        <div>
          <label className="text-sm font-medium text-[var(--ccme-primary)]">
            Message complémentaire
          </label>
          <textarea rows={3} value={form.message}
            onChange={(e) => patch({ message: e.target.value })}
            className={`${inputClass} resize-y`} />
        </div>

        <label className={`flex items-start gap-3 rounded-lg border p-3 ${errors.confirmed ? "border-red-300 bg-red-50" : "border-[var(--ccme-border)]"}`}>
          <input type="checkbox" checked={form.confirmed}
            onChange={(e) => patch({ confirmed: e.target.checked })}
            className="mt-0.5 h-4 w-4" />
          <span className="text-sm text-[var(--ccme-primary)]">
            Je confirme l&apos;exactitude des informations et autorise CCME à traiter cette demande.{" "}
            <span className="text-red-500">*</span>
          </span>
        </label>
        <FieldError message={errors.confirmed} />

        {serverError && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            {serverError}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-full space-y-6">
      <FormStepIndicator steps={WORKFLOW_STEPS} currentStep={currentStep} />

      <form
        onSubmit={handleSubmit}
        className="mx-auto flex w-full max-w-full flex-col rounded-xl border border-[var(--ccme-border)] bg-white shadow-sm"
      >
        <div className="min-h-[280px] p-5 sm:p-6">
          {stepKey === "demande"   && renderDemande()}
          {stepKey === "documents" && renderDocuments()}
          {stepKey === "redaction" && renderRedaction()}
          {stepKey === "cloture"   && renderCloture()}
        </div>

        <footer className="relative z-10 flex w-full flex-row items-center justify-between gap-4 border-t border-[var(--ccme-border)] bg-[var(--ccme-surface)] p-4 sm:p-5">
          <Link href="/modification-entreprise"
            className="inline-flex h-11 shrink-0 items-center justify-center rounded-lg border border-black bg-white px-5 text-sm font-semibold text-black hover:bg-neutral-100">
            Annuler
          </Link>
          <div className="flex shrink-0 flex-row items-center justify-end gap-3">
            {currentStep > 0 && (
              <button type="button" onClick={goPrev}
                className="inline-flex h-11 min-w-[110px] items-center justify-center rounded-lg border border-black bg-white px-5 text-sm font-semibold text-black hover:bg-neutral-100">
                Précédent
              </button>
            )}
            {!isLastStep ? (
              <button type="button" onClick={goNext}
                className="inline-flex h-11 min-w-[110px] items-center justify-center rounded-lg border border-black bg-black px-6 text-sm font-semibold text-white hover:bg-neutral-800 disabled:opacity-50">
                Suivant
              </button>
            ) : (
              <button type="submit" disabled={submitting}
                className="inline-flex h-11 min-w-[160px] items-center justify-center rounded-lg border border-black bg-black px-6 text-sm font-semibold text-white hover:bg-neutral-800 disabled:opacity-70">
                {submitting ? "Envoi…" : "Envoyer la demande"}
              </button>
            )}
          </div>
        </footer>
      </form>
    </div>
  );
}
