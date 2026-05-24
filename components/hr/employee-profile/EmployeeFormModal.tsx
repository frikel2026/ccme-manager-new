"use client";

import { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { X, Save } from "lucide-react";
import { EmployeeTabs } from "./EmployeeTabs";
import { EmployeeFormPanels } from "./EmployeeFormPanels";
import type { EmployeeTabId } from "@/lib/hr/employee-tabs-config";
import type {
  StaffCompleteProfile,
  StaffDocumentRow,
  StaffCostAllocationRow,
  StaffHistoryRow,
} from "@/lib/hr/staff-complete/types";
import {
  buildEmployeeSavePayload,
  createEmptyGeneralState,
  profileToGeneralState,
  socialToForm,
  arabicToForm,
  notesToForm,
} from "@/lib/hr/staff-complete/form-helpers";
import {
  compensationToForm,
  emptyCompensationForm,
} from "@/lib/hr/staff-complete/repository";
import { useEmployeeReferentialOptions } from "./useEmployeeReferentialOptions";

type Props = {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
  mode: "create" | "edit";
  employeeId?: string | null;
  canViewSensitive: boolean;
  canEditSensitive: boolean;
};

export function EmployeeFormModal({
  open,
  onClose,
  onSuccess,
  mode,
  employeeId,
  canViewSensitive,
  canEditSensitive,
}: Props) {
  const isCreate = mode === "create";
  const [activeTab, setActiveTab] = useState<EmployeeTabId>("general");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [general, setGeneral] = useState(createEmptyGeneralState);
  const [compForm, setCompForm] = useState(() => emptyCompensationForm());
  const [socialForm, setSocialForm] = useState(() => socialToForm(null));
  const [arabicForm, setArabicForm] = useState(() => arabicToForm(null));
  const [notesForm, setNotesForm] = useState(() => notesToForm(null));
  const [documents, setDocuments] = useState<StaffDocumentRow[]>([]);
  const [allocations, setAllocations] = useState<StaffCostAllocationRow[]>([]);
  const [history, setHistory] = useState<StaffHistoryRow[]>([]);
  const { options: referentialOptions } = useEmployeeReferentialOptions(open);

  const resetForm = useCallback(() => {
    setGeneral(createEmptyGeneralState());
    setCompForm(emptyCompensationForm());
    setSocialForm(socialToForm(null));
    setArabicForm(arabicToForm(null));
    setNotesForm(notesToForm(null));
    setDocuments([]);
    setAllocations([]);
    setHistory([]);
    setActiveTab("general");
    setError("");
  }, []);

  useEffect(() => {
    if (!open) return;

    const prevOverflow = document.body.style.overflow;
    const prevPaddingRight = document.body.style.paddingRight;
    const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;

    document.body.style.overflow = "hidden";
    if (scrollbarWidth > 0) {
      document.body.style.paddingRight = `${scrollbarWidth}px`;
    }

    return () => {
      document.body.style.overflow = prevOverflow;
      document.body.style.paddingRight = prevPaddingRight;
    };
  }, [open]);

  useEffect(() => {
    if (!open || isCreate || !employeeId) return;

    let cancelled = false;
    void (async () => {
      setLoading(true);
      setError("");
      try {
        const r = await fetch(`/api/admin/hr/employees/${employeeId}/profile`);
        const data = await r.json();
        if (!data.ok || !data.profile) {
          throw new Error(data.error ?? "Impossible de charger la fiche");
        }
        if (cancelled) return;
        const p = data.profile as StaffCompleteProfile;
        setGeneral(profileToGeneralState(p));
        setCompForm(compensationToForm(p.compensation));
        setSocialForm(socialToForm(p.social));
        setArabicForm(arabicToForm(p.arabic));
        setNotesForm(notesToForm(p.notes));
        setDocuments(p.documents ?? []);
        setAllocations(p.allocations ?? []);
        setHistory(p.history ?? []);
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : "Erreur");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [open, isCreate, employeeId]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !saving) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, saving, onClose]);

  const setGeneralField = useCallback((name: string, value: string) => {
    setGeneral((prev) => ({ ...prev, [name]: value }));
  }, []);

  async function handleSave() {
    setSaving(true);
    setError("");

    const first = general.first_name?.trim();
    const last = general.last_name?.trim();
    const email = general.email?.trim().toLowerCase();

    if (!first || !last) {
      setError("Prénom et nom obligatoires.");
      setSaving(false);
      return;
    }
    if (!email) {
      setError("Email professionnel obligatoire.");
      setSaving(false);
      return;
    }
    if (isCreate && (general.temporary_password?.length ?? 0) < 8) {
      setError("Mot de passe temporaire : 8 caractères minimum.");
      setSaving(false);
      return;
    }

    const payload = buildEmployeeSavePayload({
      general,
      compForm,
      socialForm,
      arabicForm,
      notesForm,
      documents,
      allocations: allocations.map((a) => ({
        ...a,
        percentage: Number(a.percentage) || 0,
      })),
      canEditSensitive,
    });

    try {
      if (isCreate) {
        const res = await fetch("/api/admin/hr/employees", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...payload,
            temporary_password: general.temporary_password,
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error ?? "Erreur création");
      } else if (employeeId) {
        const res = await fetch(`/api/admin/hr/employees/${employeeId}/profile`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error ?? "Erreur enregistrement");
      }

      onSuccess();
      onClose();
      resetForm();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erreur");
    } finally {
      setSaving(false);
    }
  }

  if (!open || typeof document === "undefined") return null;

  const modal = (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-6"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget && !saving) onClose();
      }}
    >
      <div
        className="absolute inset-0 bg-black/55 backdrop-blur-[2px]"
        aria-hidden
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="employee-form-modal-title"
        className="relative flex h-[min(90vh,900px)] w-[95vw] max-w-6xl min-h-0 flex-col overflow-hidden rounded-2xl border border-[var(--ccme-border)] bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header fixe */}
        <header className="shrink-0 border-b border-[var(--ccme-border)] bg-white px-4 py-4 sm:px-6">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <h2
                id="employee-form-modal-title"
                className="text-lg font-semibold text-[var(--ccme-primary)] sm:text-xl"
              >
                {isCreate ? "Ajouter un collaborateur" : "Modifier le collaborateur"}
              </h2>
              <p className="mt-1 text-xs text-[var(--ccme-muted)] sm:text-sm">
                Fiche RH complète — les données sont conservées entre les onglets
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="shrink-0 rounded-lg p-2 text-[var(--ccme-muted)] transition-colors hover:bg-[var(--ccme-surface)] hover:text-[var(--ccme-primary)] disabled:opacity-50"
              aria-label="Fermer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </header>

        {/* Onglets fixes sous le header */}
        {!loading && (
          <div className="shrink-0 border-b border-[var(--ccme-border)] bg-white px-4 sm:px-6">
            <EmployeeTabs
              activeTab={activeTab}
              onChange={setActiveTab}
              canViewSensitive={canViewSensitive}
              variant="modal"
            />
          </div>
        )}

        {/* Zone scrollable — champs uniquement */}
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-5 sm:px-6">
          {loading ? (
            <p className="py-16 text-center text-sm text-[var(--ccme-muted)]">
              Chargement de la fiche…
            </p>
          ) : (
            <div className="pb-4">
              <EmployeeFormPanels
                activeTab={activeTab}
                isCreate={isCreate}
                canViewSensitive={canViewSensitive}
                canEditSensitive={canEditSensitive}
                referentialOptions={referentialOptions}
                general={general}
                setGeneralField={setGeneralField}
                compForm={compForm}
                setCompForm={setCompForm}
                socialForm={socialForm}
                setSocialForm={setSocialForm}
                arabicForm={arabicForm}
                setArabicForm={setArabicForm}
                notesForm={notesForm}
                setNotesForm={setNotesForm}
                documents={documents}
                setDocuments={setDocuments}
                allocations={allocations}
                setAllocations={setAllocations}
                history={history}
              />
            </div>
          )}
        </div>

        {/* Footer fixe */}
        <footer className="shrink-0 border-t border-[var(--ccme-border)] bg-white px-4 py-4 sm:px-6">
          {error && (
            <p className="mb-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
              {error}
            </p>
          )}
          <div className="flex flex-wrap items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="btn-secondary min-w-[100px]"
              disabled={saving}
            >
              Annuler
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={saving || loading}
              className="btn-primary inline-flex min-w-[140px] items-center justify-center gap-2"
            >
              <Save className="h-4 w-4" />
              {saving ? "Enregistrement…" : "Enregistrer"}
            </button>
          </div>
        </footer>
      </div>
    </div>
  );

  return createPortal(modal, document.body);
}
