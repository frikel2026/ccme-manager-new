"use client";

import { useCallback, useEffect, useState, type ReactNode } from "react";
import { useTimesheetTimer } from "@/lib/hr/stores/timesheet-timer";
import { formatDuration, getElapsedSeconds } from "@/lib/hr/engines/timesheet";
import type { TimesheetCategory } from "@/lib/hr/timesheet/types";
import type { TimeCategory } from "@/lib/hr/types";
import { useTimesheetContext } from "@/lib/hr/timesheet/use-timesheet-context";
import { TimesheetLinkedFields } from "@/components/hr/timesheet/TimesheetLinkedFields";
import {
  EMPTY_SELECTED_OBLIGATION,
  obligationFieldsForApi,
  selectionFromOption,
  type TimesheetObligationSelection,
} from "@/lib/hr/timesheet/obligation-form-state";
import {
  TIMESHEET_CLIENT_REQUIRED_MSG,
  canStartTimesheet,
  timesheetHasRequiredClient,
} from "@/lib/hr/timesheet/client-rules";

type Option = { id: string; label: string };

type Props = {
  staffId?: string;
  categories: TimesheetCategory[];
  canSelectStaff?: boolean;
  staffOptions?: Option[];
  onSaved?: () => void;
};

function restoreObligationFromSession(session: Record<string, unknown>): {
  obligationId: string;
  selected: TimesheetObligationSelection;
} {
  const rawObl = String(session.obligation_id ?? session.formality_id ?? "");
  const code = session.obligation_code ? String(session.obligation_code) : null;
  const label = String(session.obligation_label ?? "");
  const category = String(session.obligation_category ?? "");
  const isUuid = /^[0-9a-f-]{36}$/i.test(rawObl);

  if (isUuid) {
    return {
      obligationId: rawObl,
      selected: {
        id: rawObl,
        obligationId: rawObl,
        fiscalObligationId: null,
        label,
        category,
        source: "client",
        catalogCode: code,
      },
    };
  }

  if (code) {
    return {
      obligationId: "",
      selected: {
        id: null,
        obligationId: null,
        fiscalObligationId: null,
        label,
        category,
        source: "catalog",
        catalogCode: code,
      },
    };
  }

  return { obligationId: "", selected: { ...EMPTY_SELECTED_OBLIGATION } };
}

export function TimesheetSaisieChrono({
  staffId: defaultStaffId,
  categories,
  canSelectStaff,
  staffOptions = [],
  onSaved,
}: Props) {
  const { session, setSession, incrementTick, reset } = useTimesheetTimer();
  const [staffId, setStaffId] = useState(defaultStaffId ?? staffOptions[0]?.id ?? "");
  const [categoryCode, setCategoryCode] = useState(categories[0]?.code ?? "comptabilite");
  const [subcategory, setSubcategory] = useState("");
  const [clientId, setClientId] = useState("");
  const [dossierId, setDossierId] = useState("");
  const [obligationId, setObligationId] = useState("");
  const [selectedObligation, setSelectedObligation] =
    useState<TimesheetObligationSelection>(EMPTY_SELECTED_OBLIGATION);
  const [missionId, setMissionId] = useState("");
  const [taskId, setTaskId] = useState("");
  const [description, setDescription] = useState("");
  const [isBillable, setIsBillable] = useState(true);
  const [loading, setLoading] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [sessionReady, setSessionReady] = useState(false);
  const [error, setError] = useState("");
  const [pendingObligationCode, setPendingObligationCode] = useState<string | null>(null);

  const { context, loading: contextLoading, errors: contextErrors } = useTimesheetContext({
    clientId,
    staffId,
    dossierId,
    obligationId,
    missionId,
  });

  const selectedCategory = categories.find((c) => c.code === categoryCode);

  useEffect(() => {
    if (defaultStaffId) setStaffId(defaultStaffId);
  }, [defaultStaffId]);

  useEffect(() => {
    if (canSelectStaff && !staffId && staffOptions[0]?.id) {
      setStaffId(staffOptions[0].id);
    }
  }, [canSelectStaff, staffOptions, staffId]);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (selectedCategory) setIsBillable(selectedCategory.isBillableDefault);
  }, [categoryCode, selectedCategory]);

  useEffect(() => {
    if (!staffId) {
      setSessionReady(true);
      return;
    }
    setSessionReady(false);
    fetch(`/api/admin/hr/timesheets/sessions?staff_id=${staffId}`)
      .then((r) => r.json())
      .then((j) => {
        if (j.session) {
          const s = j.session as Record<string, unknown>;
          setSession({
            id: s.id as string,
            staff_id: s.staff_id as string,
            status: s.status as "running" | "paused" | "stopped",
            started_at: s.started_at as string,
            paused_at: s.paused_at as string | null,
            accumulated_seconds: (s.accumulated_seconds as number) ?? 0,
            client_id: s.client_id != null ? String(s.client_id) : null,
            dossier_id: s.dossier_id as string | null,
            obligation_id: s.obligation_id as string | null,
            mission_id: s.mission_id as string | null,
            time_category: (s.time_category as TimeCategory) ?? "productive",
            description: s.description as string | null,
            billable: s.billable as boolean,
          });
          setClientId(s.client_id != null ? String(s.client_id) : "");
          setDossierId(String(s.dossier_id ?? ""));
          const restored = restoreObligationFromSession(s);
          setObligationId(restored.obligationId);
          setSelectedObligation(restored.selected);
          setPendingObligationCode(
            restored.selected.catalogCode && !restored.obligationId
              ? restored.selected.catalogCode
              : null
          );
          setMissionId(String(s.mission_id ?? ""));
          setTaskId(String(s.task_id ?? ""));
          setCategoryCode(String(s.category_code ?? categoryCode));
          setSubcategory(String(s.subcategory ?? ""));
          setDescription(String(s.description ?? ""));
          setIsBillable(Boolean(s.billable ?? true));
        }
        setSessionReady(true);
      })
      .catch(() => setSessionReady(true));
  }, [staffId, setSession, categoryCode]);

  useEffect(() => {
    if (!pendingObligationCode || !context.obligationOptions?.length) return;
    const match = context.obligationOptions.find(
      (o) => o.catalogCode === pendingObligationCode || o.id === pendingObligationCode
    );
    if (match) {
      setObligationId(match.id);
      setSelectedObligation(selectionFromOption(match));
      setPendingObligationCode(null);
    }
  }, [pendingObligationCode, context.obligationOptions]);

  useEffect(() => {
    if (!mounted || session?.status !== "running") return;
    const id = setInterval(incrementTick, 1000);
    return () => clearInterval(id);
  }, [mounted, session?.status, incrementTick]);

  const elapsed =
    mounted && session ? getElapsedSeconds(session) : (session?.accumulated_seconds ?? 0);

  useEffect(() => {
    if (!missionId) {
      if (taskId) setTaskId("");
      return;
    }
    if (taskId && context.tasks.length > 0 && !context.tasks.some((t) => t.id === taskId)) {
      setTaskId("");
    }
  }, [missionId, taskId, context.tasks]);

  const payload = useCallback(
    () => ({
      staff_id: staffId || undefined,
      category_code: categoryCode,
      subcategory: subcategory || undefined,
      client_id: clientId || undefined,
      dossier_id: dossierId || undefined,
      ...obligationFieldsForApi(selectedObligation),
      mission_id: missionId || undefined,
      mission_label: context.missions.find((m) => m.id === missionId)?.label,
      task_id: taskId || undefined,
      task_label: context.tasks.find((t) => t.id === taskId)?.label,
      description,
      is_billable: isBillable,
      accumulated_seconds: elapsed,
    }),
    [
      staffId,
      categoryCode,
      subcategory,
      clientId,
      dossierId,
      selectedObligation,
      missionId,
      taskId,
      description,
      isBillable,
      elapsed,
      context.missions,
      context.tasks,
    ]
  );

  const callSession = useCallback(
    async (action: "start" | "pause" | "resume" | "stop") => {
      if (!staffId && canSelectStaff) {
        setError("Sélectionnez un collaborateur.");
        return;
      }
      if (action === "start" && !categoryCode) {
        setError("Sélectionnez une catégorie.");
        return;
      }
      if (action === "start" && !timesheetHasRequiredClient(isBillable, clientId)) {
        setError(TIMESHEET_CLIENT_REQUIRED_MSG);
        return;
      }
      setLoading(true);
      setError("");
      try {
        const res = await fetch("/api/admin/hr/timesheets/sessions", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action, ...payload() }),
        });
        const json = await res.json();
        if (!res.ok) {
          console.error("[timesheet-saisie] session failed", json);
          setError(json.error ?? "Impossible de gérer le chronomètre");
          return;
        }
        if (json.session) {
          if (json.session.status === "stopped") {
            reset();
            setClientId("");
            setDossierId("");
            setObligationId("");
            setSelectedObligation({ ...EMPTY_SELECTED_OBLIGATION });
            setMissionId("");
            setTaskId("");
            setDescription("");
            setSubcategory("");
            onSaved?.();
          } else {
            setSession(json.session);
          }
        }
      } catch {
        setError("Erreur réseau");
      } finally {
        setLoading(false);
      }
    },
    [
      staffId,
      canSelectStaff,
      categoryCode,
      isBillable,
      clientId,
      payload,
      setSession,
      reset,
      onSaved,
    ]
  );

  const canStart = canStartTimesheet({
    mounted,
    sessionReady,
    staffId,
    categoryCode,
    isBillable,
    clientId,
  });
  const sessionActive =
    mounted && sessionReady && session && session.status !== "stopped";

  const statusLabel =
    sessionActive && session?.status === "running"
      ? "● En cours"
      : sessionActive && session?.status === "paused"
        ? "En pause"
        : "Arrêté";

  return (
    <div id="timesheet-timer" className="space-y-6">
      <div className="rounded-xl border border-[var(--ccme-border)] bg-white p-6 shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-widest text-[var(--ccme-muted)]">
          Chronomètre — Suivi temps cabinet
        </p>
        <div className="mt-4 flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="font-mono text-5xl font-bold tabular-nums tracking-tight text-[var(--ccme-primary)]">
              {formatDuration(elapsed)}
            </p>
            <p className="mt-1 text-sm text-[var(--ccme-muted)]">{statusLabel}</p>
          </div>
          <div className="flex flex-wrap gap-3">
            {!sessionActive ? (
              <button
                id="timesheet-timer-start"
                type="button"
                disabled={Boolean(!mounted || loading || !canStart)}
                onClick={() => callSession("start")}
                className="rounded-lg bg-emerald-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
              >
                Démarrer
              </button>
            ) : (
              <>
                {session!.status === "running" ? (
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => callSession("pause")}
                    className="rounded-lg bg-amber-500 px-6 py-2.5 text-sm font-semibold text-white hover:bg-amber-600 disabled:opacity-50"
                  >
                    Pause
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => callSession("resume")}
                    className="rounded-lg bg-emerald-600 px-6 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
                  >
                    Reprendre
                  </button>
                )}
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => callSession("stop")}
                  className="rounded-lg bg-red-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50"
                >
                  {loading ? "Sauvegarde…" : "Arrêter & Sauvegarder"}
                </button>
              </>
            )}
          </div>
        </div>

        {error && (
          <p className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </p>
        )}

        {mounted && isBillable && !clientId && (
          <p className="mt-4 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
            {TIMESHEET_CLIENT_REQUIRED_MSG}
          </p>
        )}
      </div>

      <div className="rounded-xl border border-[var(--ccme-border)] bg-white p-6">
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {canSelectStaff && (
            <Field label="Collaborateur *">
              <select
                value={staffId}
                onChange={(e) => setStaffId(e.target.value)}
                disabled={Boolean(sessionActive)}
                className="mt-1 w-full rounded-lg border border-[var(--ccme-border)] px-3 py-2 text-sm disabled:opacity-50"
              >
                <option value="">Sélectionner…</option>
                {staffOptions.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </select>
            </Field>
          )}
          <Field label="Catégorie *">
            <select
              value={categoryCode}
              onChange={(e) => setCategoryCode(e.target.value)}
              disabled={Boolean(sessionActive)}
              className="mt-1 w-full rounded-lg border border-[var(--ccme-border)] px-3 py-2 text-sm disabled:opacity-50"
            >
              {categories.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.label}
                  {!c.isProductive ? " (non productif)" : ""}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Sous-catégorie">
            <input
              value={subcategory}
              onChange={(e) => setSubcategory(e.target.value)}
              placeholder="Ex. Déclaration T2"
              disabled={Boolean(sessionActive)}
              className="mt-1 w-full rounded-lg border border-[var(--ccme-border)] px-3 py-2 text-sm disabled:opacity-50"
            />
          </Field>
          <TimesheetLinkedFields
            context={context}
            loading={contextLoading}
            errors={contextErrors}
            fieldsDisabled={Boolean(sessionActive)}
            clientRequired={isBillable}
            values={{ clientId, dossierId, obligationId, missionId, taskId }}
            onChange={(patch) => {
              if (patch.clientId !== undefined) setClientId(patch.clientId);
              if (patch.dossierId !== undefined) setDossierId(patch.dossierId);
              if (patch.obligationId !== undefined) setObligationId(patch.obligationId);
              if (patch.selectedObligation !== undefined)
                setSelectedObligation(patch.selectedObligation);
              if (patch.missionId !== undefined) setMissionId(patch.missionId);
              if (patch.taskId !== undefined) setTaskId(patch.taskId);
            }}
          />
          <Field label="Description">
            <input
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Nature du travail effectué…"
              disabled={Boolean(sessionActive)}
              className="mt-1 w-full rounded-lg border border-[var(--ccme-border)] px-3 py-2 text-sm disabled:opacity-50"
            />
          </Field>
          <Field label="Facturation">
            <label className="mt-2 flex cursor-pointer items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={isBillable}
                disabled={Boolean(sessionActive)}
                onChange={(e) => setIsBillable(e.target.checked)}
              />
              Temps facturable au client
            </label>
          </Field>
        </div>
      </div>
    </div>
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
