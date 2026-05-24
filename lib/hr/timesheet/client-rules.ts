/** Règles métier client / facturable pour timesheet */
export function timesheetRequiresClient(isBillable: boolean): boolean {
  return isBillable;
}

export function timesheetHasRequiredClient(isBillable: boolean, clientId: string): boolean {
  return !timesheetRequiresClient(isBillable) || Boolean(clientId?.trim());
}

export const TIMESHEET_CLIENT_REQUIRED_MSG =
  "Sélectionnez un client pour démarrer un temps facturable.";

/** Dossier, obligation, mission et tâche ne bloquent pas le démarrage */
export function canStartTimesheet(opts: {
  mounted: boolean;
  sessionReady: boolean;
  staffId: string;
  categoryCode: string;
  isBillable: boolean;
  clientId: string;
}): boolean {
  if (!opts.mounted || !opts.sessionReady) return false;
  if (!opts.staffId?.trim() || !opts.categoryCode?.trim()) return false;
  if (opts.isBillable && !opts.clientId?.trim()) return false;
  return true;
}
