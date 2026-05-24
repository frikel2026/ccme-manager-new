"use client";

import { useCallback, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Printer,
  Save,
  Pencil,
  Shield,
  Clock,
  Briefcase,
} from "lucide-react";
import { EmployeeTabs } from "./EmployeeTabs";
import { formatHrScore } from "@/lib/hr/types";
import type { EmployeeTabId } from "@/lib/hr/employee-tabs-config";
import type {
  StaffCompleteProfile,
  StaffDocumentRow,
  StaffCostAllocationRow,
} from "@/lib/hr/staff-complete/types";
import { EMPLOYEE_STATUS_OPTIONS } from "@/lib/hr/staff-complete/types";
import { compensationToForm } from "@/lib/hr/staff-complete/repository";
import {
  profileToGeneralState,
  socialToForm,
  arabicToForm,
  notesToForm,
  buildEmployeeSavePayload,
} from "@/lib/hr/staff-complete/form-helpers";
import { EmployeeFormPanels } from "./EmployeeFormPanels";
import { EmployeeTasksPanel } from "./EmployeeTasksPanel";
import { useEmployeeReferentialOptions } from "./useEmployeeReferentialOptions";
import { STAFF_ROLE_LABELS, staffFullName, type BackOfficeRole } from "@/lib/auth/staff-roles";
import { cn } from "@/lib/utils";

type Props = {
  initialProfile: StaffCompleteProfile;
  canViewSensitive: boolean;
  canEdit: boolean;
  canEditSensitive: boolean;
};

function statusBadge(status: string | null | undefined, isActive: boolean) {
  const s = status ?? (isActive ? "active" : "inactive");
  const map: Record<string, string> = {
    active: "bg-emerald-50 text-emerald-800 ring-emerald-200",
    inactive: "bg-slate-100 text-slate-600 ring-slate-200",
    suspended: "bg-amber-50 text-amber-800 ring-amber-200",
    exited: "bg-rose-50 text-rose-800 ring-rose-200",
  };
  const label =
    EMPLOYEE_STATUS_OPTIONS.find((o) => o.value === s)?.label ?? (isActive ? "Actif" : "Inactif");
  return (
    <span className={cn("inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset", map[s] ?? map.active)}>
      {label}
    </span>
  );
}

export function EmployeeProfileClient({
  initialProfile,
  canViewSensitive,
  canEdit,
  canEditSensitive,
}: Props) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [profile, setProfile] = useState(initialProfile);
  const [activeTab, setActiveTab] = useState<EmployeeTabId>("general");
  const [editing, setEditing] = useState(searchParams.get("edit") === "1");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [general, setGeneral] = useState(() => profileToGeneralState(profile));
  const [compForm, setCompForm] = useState(() => compensationToForm(profile.compensation));
  const [socialForm, setSocialForm] = useState(() => socialToForm(profile.social));
  const [arabicForm, setArabicForm] = useState(() => arabicToForm(profile.arabic));
  const [notesForm, setNotesForm] = useState(() => notesToForm(profile.notes));
  const [documents, setDocuments] = useState<StaffDocumentRow[]>(profile.documents ?? []);
  const [allocations, setAllocations] = useState<StaffCostAllocationRow[]>(profile.allocations ?? []);
  const { options: referentialOptions } = useEmployeeReferentialOptions(true);

  const name = staffFullName(profile.first_name, profile.last_name);
  const roleLabel = STAFF_ROLE_LABELS[profile.role as BackOfficeRole] ?? profile.role;
  const readOnly = !editing || !canEdit;

  const setGeneralField = useCallback((k: string, v: string) => {
    setGeneral((prev) => ({ ...prev, [k]: v }));
  }, []);

  async function handleSave() {
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      const body = buildEmployeeSavePayload({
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

      const res = await fetch(`/api/admin/hr/employees/${profile.id}/profile`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Erreur enregistrement");
      if (data.profile) setProfile(data.profile);
      setSuccess("Fiche enregistrée.");
      setEditing(false);
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erreur");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <Link
        href="/admin/hr/employees"
        className="mb-4 inline-block text-sm text-[var(--ccme-accent)] hover:underline"
      >
        ← Collaborateurs
      </Link>

      <div className="rounded-2xl border border-[var(--ccme-border)] bg-gradient-to-br from-white to-[var(--ccme-surface)] p-6 shadow-sm">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="flex gap-4">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-[var(--ccme-primary)]/10 text-xl font-semibold text-[var(--ccme-primary)]">
              {profile.first_name?.[0]}
              {profile.last_name?.[0]}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-semibold text-[var(--ccme-primary)]">{name}</h1>
                {statusBadge(profile.employee_status, profile.is_active)}
              </div>
              <p className="mt-1 text-sm text-[var(--ccme-muted)]">
                {roleLabel}
                {profile.department ? ` · ${profile.department}` : ""}
                {profile.job_title ? ` · ${profile.job_title}` : ""}
              </p>
              <div className="mt-2 flex flex-wrap gap-4 text-sm text-[var(--ccme-muted)]">
                {profile.email && <span>{profile.email}</span>}
                {profile.phone && <span>{profile.phone}</span>}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {canEdit && !editing && (
              <button
                type="button"
                onClick={() => setEditing(true)}
                className="inline-flex items-center gap-2 rounded-lg bg-[var(--ccme-primary)] px-4 py-2 text-sm font-medium text-white hover:opacity-90"
              >
                <Pencil className="h-4 w-4" />
                Modifier
              </button>
            )}
            {editing && (
              <button
                type="button"
                onClick={handleSave}
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-lg bg-[var(--ccme-accent)] px-4 py-2 text-sm font-medium text-white hover:opacity-90 disabled:opacity-50"
              >
                <Save className="h-4 w-4" />
                {saving ? "Enregistrementâ€¦" : "Enregistrer"}
              </button>
            )}
            <Link
              href={`/admin/hr/employees/${profile.id}/print?lang=fr`}
              target="_blank"
              className="inline-flex items-center gap-2 rounded-lg border border-[var(--ccme-border)] px-4 py-2 text-sm font-medium hover:bg-white"
            >
              <Printer className="h-4 w-4" />
              Imprimer
            </Link>
          </div>
        </div>

        <div className="mt-6 grid gap-3 sm:grid-cols-3">
          <div className="flex items-center gap-2 rounded-lg bg-white/80 px-3 py-2 text-sm ring-1 ring-[var(--ccme-border)]">
            <Briefcase className="h-4 w-4 text-[var(--ccme-muted)]" />
            <span>Productivité : {formatHrScore(profile.productivity_score)}</span>
          </div>
          <div className="flex items-center gap-2 rounded-lg bg-white/80 px-3 py-2 text-sm ring-1 ring-[var(--ccme-border)]">
            <Clock className="h-4 w-4 text-[var(--ccme-muted)]" />
            <span>Présence : {formatHrScore(profile.attendance_score)}</span>
          </div>
          {!canViewSensitive && (
            <div className="flex items-center gap-2 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800 ring-1 ring-amber-200">
              <Shield className="h-4 w-4" />
              Données sensibles masquées
            </div>
          )}
        </div>
      </div>

      {error && <p className="mt-4 text-sm text-red-600">{error}</p>}
      {success && <p className="mt-4 text-sm text-emerald-700">{success}</p>}

      <div className="mt-8">
        <EmployeeTabs activeTab={activeTab} onChange={setActiveTab} canViewSensitive={canViewSensitive} />
        <EmployeeFormPanels
          activeTab={activeTab}
          isCreate={false}
          readOnly={readOnly}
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
          history={profile.history}
        />
      </div>

      <EmployeeTasksPanel staffId={profile.id} />

      <div className="mt-8 flex flex-wrap gap-3 border-t border-[var(--ccme-border)] pt-6">
        <Link
          href={`/admin/hr/employees/${profile.id}/timesheet`}
          className="text-sm text-[var(--ccme-accent)] hover:underline"
        >
          Timesheet collaborateur
        </Link>
        <Link href="/admin/hr/attendance" className="text-sm text-[var(--ccme-accent)] hover:underline">
          Pointage
        </Link>
        <Link href="/admin/hr/tasks-internal" className="text-sm text-[var(--ccme-accent)] hover:underline">
          Tâches
        </Link>
      </div>
    </div>
  );
}
