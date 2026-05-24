"use client";

import { useEffect, useState, type ReactNode } from "react";
import type { TimesheetCategory, TimesheetEntryRow } from "@/lib/hr/timesheet/types";
import { BILLING_STATUS_LABELS, VALIDATION_STATUS_LABELS } from "@/lib/hr/timesheet/types";
import { useTimesheetContext } from "@/lib/hr/timesheet/use-timesheet-context";
import { TimesheetLinkedFields } from "@/components/hr/timesheet/TimesheetLinkedFields";
import {
  EMPTY_SELECTED_OBLIGATION,
  obligationFieldsForApi,
  type TimesheetObligationSelection,
} from "@/lib/hr/timesheet/obligation-form-state";
import {
  TIMESHEET_CLIENT_REQUIRED_MSG,
  timesheetHasRequiredClient,
} from "@/lib/hr/timesheet/client-rules";

type Option = { id: string; label: string };

type Props = {
  categories: TimesheetCategory[];
  staffId?: string;
  canSelectStaff?: boolean;
  staffOptions?: Option[];
  entry?: TimesheetEntryRow;
  onClose: () => void;
  onSaved: () => void;
};

export function TimesheetEntryModal({
  categories,
  staffId: defaultStaffId,
  canSelectStaff,
  staffOptions = [],
  entry,
  onClose,
  onSaved,
}: Props) {
  const isEdit = Boolean(entry);

  const [staffId, setStaffId] = useState(entry?.staffId ?? defaultStaffId ?? "");
  const [categoryCode, setCategoryCode] = useState(entry?.categoryCode ?? categories[0]?.code ?? "comptabilite");
  const [subcategory, setSubcategory] = useState(entry?.subcategory ?? "");
  const [clientId, setClientId] = useState(entry?.clientId ?? "");
  const [dossierId, setDossierId] = useState(entry?.dossierId ?? "");
  const [obligationId, setObligationId] = useState(entry?.obligationId ?? entry?.formalityId ?? "");
  const [selectedObligation, setSelectedObligation] = useState<TimesheetObligationSelection>({
    ...EMPTY_SELECTED_OBLIGATION,
    label: entry?.obligationLabel ?? entry?.obligationTitle ?? "",
    category: entry?.obligationCategory ?? "",
  });
  const [missionId, setMissionId] = useState(entry?.missionId ?? "");
  const [taskId, setTaskId] = useState(entry?.taskId ?? "");
  const [description, setDescription] = useState(entry?.description ?? "");
  const [workedOn, setWorkedOn] = useState(entry?.workedOn ?? new Date().toISOString().slice(0, 10));
  const [startTime, setStartTime] = useState(entry?.startTime?.slice(0, 16) ?? "");
  const [endTime, setEndTime] = useState(entry?.endTime?.slice(0, 16) ?? "");
  const [durationMinutes, setDurationMinutes] = useState(entry?.durationMinutes ?? 60);
  const [isBillable, setIsBillable] = useState(entry?.isBillable ?? true);
  const [billingStatus, setBillingStatus] = useState(entry?.billingStatus ?? "non_facture");
  const [validationStatus, setValidationStatus] = useState(entry?.validationStatus ?? "brouillon");
  const { context, loading: contextLoading, errors: contextErrors } = useTimesheetContext({
    clientId,
    staffId,
    dossierId,
    obligationId,
    missionId,
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const cat = categories.find((c) => c.code === categoryCode);

  useEffect(() => {
    if (!isEdit && cat) setIsBillable(cat.isBillableDefault);
  }, [categoryCode, cat, isEdit]);

  const save = async () => {
    if (!staffId) {
      setError("Collaborateur requis");
      return;
    }
    if (!timesheetHasRequiredClient(isBillable, clientId)) {
      setError(TIMESHEET_CLIENT_REQUIRED_MSG);
      return;
    }
    setSaving(true);
    setError("");
    try {
      const payload = {
        staff_id: staffId,
        category_code: categoryCode,
        subcategory: subcategory || null,
        client_id: clientId || null,
        dossier_id: dossierId || null,
        ...obligationFieldsForApi({ ...selectedObligation, id: obligationId || selectedObligation.id }),
        mission_id: missionId || null,
        task_id: taskId || null,
        description,
        worked_on: workedOn,
        start_time: startTime || null,
        end_time: endTime || null,
        duration_minutes: durationMinutes,
        is_billable: isBillable,
        billing_status: billingStatus,
        validation_status: validationStatus,
      };

      const res = await fetch(
        isEdit ? "/api/admin/hr/timesheets" : "/api/admin/hr/timesheets",
        {
          method: isEdit ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(isEdit ? { id: entry!.id, ...payload } : payload),
        }
      );
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Erreur");
      onSaved();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erreur");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl bg-white p-6 shadow-xl">
        <h3 className="text-lg font-semibold text-[var(--ccme-primary)]">
          {isEdit ? "Modifier l'entrée" : "Entrée manuelle"}
        </h3>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {canSelectStaff && (
            <Select label="Collaborateur *" value={staffId} onChange={setStaffId}>
              <option value="">—</option>
              {staffOptions.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </Select>
          )}
          <Select label="Catégorie *" value={categoryCode} onChange={setCategoryCode}>
            {categories.map((c) => (
              <option key={c.code} value={c.code}>
                {c.label}
                {!c.isProductive ? " (non productif)" : ""}
              </option>
            ))}
          </Select>
          <Input label="Sous-catégorie" value={subcategory} onChange={setSubcategory} />
          <TimesheetLinkedFields
            context={context}
            loading={contextLoading}
            errors={contextErrors}
            clientRequired={isBillable}
            values={{ clientId, dossierId, obligationId, missionId, taskId }}
            onChange={(patch) => {
              if (patch.clientId !== undefined) setClientId(patch.clientId);
              if (patch.dossierId !== undefined) setDossierId(patch.dossierId);
              if (patch.obligationId !== undefined) setObligationId(patch.obligationId);
              if (patch.selectedObligation !== undefined) setSelectedObligation(patch.selectedObligation);
              if (patch.missionId !== undefined) setMissionId(patch.missionId);
              if (patch.taskId !== undefined) setTaskId(patch.taskId);
            }}
          />
          <Input label="Date" type="date" value={workedOn} onChange={setWorkedOn} />
          <Input
            label="Durée (min)"
            type="number"
            value={String(durationMinutes)}
            onChange={(v) => setDurationMinutes(Number(v))}
          />
          <Input label="Début" type="datetime-local" value={startTime} onChange={setStartTime} />
          <Input label="Fin" type="datetime-local" value={endTime} onChange={setEndTime} />
          <Select
            label="Facturation"
            value={billingStatus}
            onChange={(v) => setBillingStatus(v as typeof billingStatus)}
          >
            {Object.entries(BILLING_STATUS_LABELS).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </Select>
          <Select
            label="Validation"
            value={validationStatus}
            onChange={(v) => setValidationStatus(v as typeof validationStatus)}
          >
            {Object.entries(VALIDATION_STATUS_LABELS).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </Select>
          <div className="sm:col-span-2">
            <Input label="Description" value={description} onChange={setDescription} />
          </div>
          <label className="flex items-center gap-2 text-sm sm:col-span-2">
            <input
              type="checkbox"
              checked={isBillable}
              onChange={(e) => setIsBillable(e.target.checked)}
            />
            Temps facturable au client
          </label>
        </div>
        {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
        <div className="mt-6 flex justify-end gap-2">
          <button type="button" onClick={onClose} className="rounded-lg border px-4 py-2 text-sm">
            Annuler
          </button>
          <button
            type="button"
            disabled={Boolean(saving)}
            onClick={save}
            className="rounded-lg bg-[var(--ccme-primary)] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
          >
            {saving ? "Enregistrement…" : isEdit ? "Mettre à jour" : "Enregistrer"}
          </button>
        </div>
      </div>
    </div>
  );
}

function Select({
  label,
  value,
  onChange,
  children,
  disabled,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  children: ReactNode;
  disabled?: boolean;
}) {
  return (
    <div>
      <span className="text-xs text-[var(--ccme-muted)]">{label}</span>
      <select
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        className="mt-1 w-full rounded-lg border border-[var(--ccme-border)] px-3 py-2 text-sm disabled:opacity-50"
      >
        {children}
      </select>
    </div>
  );
}

function Input({
  label,
  value,
  onChange,
  type = "text",
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
}) {
  return (
    <div>
      <span className="text-xs text-[var(--ccme-muted)]">{label}</span>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="mt-1 w-full rounded-lg border border-[var(--ccme-border)] px-3 py-2 text-sm"
      />
    </div>
  );
}
