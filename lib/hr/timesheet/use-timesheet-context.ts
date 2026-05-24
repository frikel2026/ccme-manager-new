"use client";

import { useCallback, useEffect, useState } from "react";
import type { TimesheetContextErrors, TimesheetContextPayload } from "./types";

const EMPTY: TimesheetContextPayload = {
  clients: [],
  staff: [],
  dossiers: [],
  obligations: [],
  missions: [],
  tasks: [],
  hints: {
    dossiers: null,
    obligations: null,
    missions: null,
    tasks: null,
  },
  errors: {},
};

export type TimesheetContextLoading = {
  clients: boolean;
  dossiers: boolean;
  obligations: boolean;
  missions: boolean;
  tasks: boolean;
};

export function useTimesheetContext(params: {
  clientId: string;
  staffId: string;
  dossierId: string;
  obligationId: string;
  missionId: string;
}) {
  const [context, setContext] = useState<TimesheetContextPayload>(EMPTY);
  const [loading, setLoading] = useState<TimesheetContextLoading>({
    clients: true,
    dossiers: false,
    obligations: false,
    missions: false,
    tasks: false,
  });
  const [fetchError, setFetchError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    const q = new URLSearchParams();
    if (params.clientId) q.set("client_id", params.clientId);
    if (params.staffId) q.set("staff_id", params.staffId);
    if (params.dossierId) q.set("dossier_id", params.dossierId);
    if (params.obligationId) q.set("obligation_id", params.obligationId);
    if (params.missionId) q.set("mission_id", params.missionId);

    setLoading({
      clients: true,
      dossiers: Boolean(params.clientId),
      obligations: Boolean(params.clientId),
      missions: Boolean(params.clientId),
      tasks: Boolean(params.missionId),
    });
    setFetchError(null);

    try {
      const res = await fetch(`/api/admin/hr/timesheets/context?${q}`);
      const json = await res.json();
      if (!res.ok) {
        setFetchError(json.error ?? `Erreur ${res.status}`);
        setContext(EMPTY);
        return;
      }
      if (json.context) {
        setContext(json.context);
        if (process.env.NODE_ENV === "development") {
          console.log("Timesheet data", {
            clients: json.context.clients,
            selectedClientId: params.clientId,
            dossiers: json.context.dossiers,
            obligations: json.context.obligationOptions ?? json.context.obligations,
            obligationGroups: json.context.obligationGroups,
            missions: json.context.missions,
            tasks: json.context.tasks,
            errors: json.context.errors,
          });
        }
      }
    } catch (e) {
      setFetchError(e instanceof Error ? e.message : "Erreur réseau");
      setContext(EMPTY);
    } finally {
      setLoading({
        clients: false,
        dossiers: false,
        obligations: false,
        missions: false,
        tasks: false,
      });
    }
  }, [
    params.clientId,
    params.staffId,
    params.dossierId,
    params.obligationId,
    params.missionId,
  ]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const errors: TimesheetContextErrors = {
    ...context.errors,
    ...(fetchError ? { clients: fetchError } : {}),
  };

  return { context, loading, errors, refresh };
}
