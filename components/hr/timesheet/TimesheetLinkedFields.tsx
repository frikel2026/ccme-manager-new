"use client";

import type { ReactNode } from "react";
import {
  EMPTY_SELECTED_OBLIGATION,
  selectionFromCompositeId,
  type TimesheetObligationSelection,
} from "@/lib/hr/timesheet/obligation-form-state";
import type {
  TimesheetContextErrors,
  TimesheetContextPayload,
} from "@/lib/hr/timesheet/types";
import type { TimesheetContextLoading } from "@/lib/hr/timesheet/use-timesheet-context";

export type TimesheetLinkedValues = {
  clientId: string;
  dossierId: string;
  obligationId: string;
  missionId: string;
  taskId: string;
};

export type TimesheetLinkedChangePatch = Partial<TimesheetLinkedValues> & {
  selectedObligation?: TimesheetObligationSelection;
};

type Props = {
  values: TimesheetLinkedValues;
  onChange: (patch: TimesheetLinkedChangePatch) => void;
  context: TimesheetContextPayload;
  fieldsDisabled?: boolean;
  clientRequired?: boolean;
  loading?: TimesheetContextLoading;
  errors?: TimesheetContextErrors;
};

function FieldHint({ children }: { children: ReactNode }) {
  return <p className="mt-1 text-[11px] text-[var(--ccme-muted)]">{children}</p>;
}

export function TimesheetLinkedFields({
  values,
  onChange,
  context,
  fieldsDisabled = false,
  clientRequired = false,
  loading,
  errors,
}: Props) {
  const { clientId, dossierId, obligationId, missionId, taskId } = values;
  const obligationGroups = context.obligationGroups ?? [];
  const hasObligations =
    (context.obligationOptions?.length ?? context.obligations.length) > 0;

  const flatOptions = context.obligationOptions ?? [];

  const onClientChange = (v: string) => {
    onChange({
      clientId: v,
      dossierId: "",
      obligationId: "",
      missionId: "",
      taskId: "",
      selectedObligation: { ...EMPTY_SELECTED_OBLIGATION },
    });
  };

  const onDossierChange = (v: string) => {
    onChange({ dossierId: v, missionId: "", taskId: "" });
  };

  const onObligationChange = (v: string) => {
    const selectedObligation = selectionFromCompositeId(v, flatOptions);
    onChange({ obligationId: v, missionId: "", taskId: "", selectedObligation });
  };

  const onMissionChange = (v: string) => {
    onChange({ missionId: v, taskId: "" });
  };

  const clientDisabled = Boolean(fieldsDisabled);
  const childDisabled = Boolean(fieldsDisabled || !clientId);

  return (
    <>
      <Field label={clientRequired ? "Client *" : "Client"}>
        <select
          value={clientId}
          onChange={(e) => onClientChange(e.target.value)}
          disabled={clientDisabled}
          className="mt-1 w-full rounded-lg border border-[var(--ccme-border)] px-3 py-2 text-sm disabled:opacity-50"
        >
          <option value="">
            {loading?.clients
              ? "Chargement…"
              : clientRequired
                ? "— Choisir un client —"
                : "— Optionnel —"}
          </option>
          {context.clients.length === 0 && !loading?.clients ? (
            <option value="" disabled>
              Aucun client trouvé
            </option>
          ) : null}
          {context.clients.map((c) => (
            <option key={c.id} value={c.id}>
              {c.label}
            </option>
          ))}
        </select>
        {errors?.clients && <FieldHint>{errors.clients}</FieldHint>}
        {!errors?.clients && context.clients.length === 0 && !loading?.clients && (
          <FieldHint>Aucun client actif dans la base.</FieldHint>
        )}
      </Field>

      <Field label="Dossier">
        <select
          value={dossierId}
          onChange={(e) => onDossierChange(e.target.value)}
          disabled={childDisabled}
          className="mt-1 w-full rounded-lg border border-[var(--ccme-border)] px-3 py-2 text-sm disabled:opacity-50"
        >
          {!clientId ? (
            <option value="" disabled>
              Sélectionnez d&apos;abord un client
            </option>
          ) : loading?.dossiers ? (
            <option value="">Chargement…</option>
          ) : context.dossiers.length === 0 ? (
            <>
              <option value="" disabled>
                Aucun dossier pour ce client
              </option>
              <option value="">— Aucun —</option>
            </>
          ) : (
            <option value="">— Sélectionner —</option>
          )}
          {context.dossiers.map((d) => (
            <option key={d.id} value={d.id}>
              {d.label}
            </option>
          ))}
        </select>
        {errors?.dossiers && clientId && <FieldHint>{errors.dossiers}</FieldHint>}
      </Field>

      <Field label="Obligation / Formalité">
        <select
          value={obligationId}
          onChange={(e) => onObligationChange(e.target.value)}
          disabled={childDisabled}
          className="mt-1 w-full rounded-lg border border-[var(--ccme-border)] px-3 py-2 text-sm disabled:opacity-50"
        >
          {!clientId ? (
            <option value="" disabled>
              Sélectionnez d&apos;abord un client
            </option>
          ) : loading?.obligations ? (
            <option value="">Chargement…</option>
          ) : (
            <option value="">Sélectionner une obligation ou formalité</option>
          )}
          {clientId &&
            hasObligations &&
            obligationGroups.map((group) =>
              group.isSectionHeader ? (
                <option key={group.groupKey} value="" disabled>
                  — {group.label} —
                </option>
              ) : (
                <optgroup key={group.groupKey} label={group.label}>
                  {group.options.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.label}
                    </option>
                  ))}
                </optgroup>
              )
            )}
        </select>
        {clientId && hasObligations && (
          <FieldHint>
            Obligations du client en priorité, puis bibliothèque générale du cabinet (optionnel).
          </FieldHint>
        )}
        {errors?.obligations && clientId && <FieldHint>{errors.obligations}</FieldHint>}
      </Field>

      <Field label="Mission">
        <select
          value={missionId}
          onChange={(e) => onMissionChange(e.target.value)}
          disabled={childDisabled}
          className="mt-1 w-full rounded-lg border border-[var(--ccme-border)] px-3 py-2 text-sm disabled:opacity-50"
        >
          {!clientId ? (
            <option value="" disabled>
              Sélectionnez d&apos;abord un client
            </option>
          ) : loading?.missions ? (
            <option value="">Chargement…</option>
          ) : (
            <option value="">— Sélectionner —</option>
          )}
          {context.missions.map((m) => (
            <option key={m.id} value={m.id}>
              {m.label}
            </option>
          ))}
        </select>
        {context.usingFallbackMissions && clientId && (
          <FieldHint>{context.hints?.missions}</FieldHint>
        )}
      </Field>

      <Field label="Tâche">
        <select
          value={taskId}
          onChange={(e) => onChange({ taskId: e.target.value })}
          disabled={Boolean(fieldsDisabled || !missionId)}
          className="mt-1 w-full rounded-lg border border-[var(--ccme-border)] px-3 py-2 text-sm disabled:opacity-50"
        >
          {!missionId ? (
            <option value="" disabled>
              Sélectionnez d&apos;abord une mission
            </option>
          ) : loading?.tasks ? (
            <option value="">Chargement…</option>
          ) : (
            <option value="">— Sélectionner —</option>
          )}
          {context.tasks.map((t) => (
            <option key={t.id} value={t.id}>
              {t.label}
            </option>
          ))}
        </select>
        {context.usingFallbackTasks && missionId && (
          <FieldHint>{context.hints?.tasks}</FieldHint>
        )}
      </Field>
    </>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <span className="text-xs font-medium text-[var(--ccme-muted)]">{label}</span>
      {children}
    </div>
  );
}
