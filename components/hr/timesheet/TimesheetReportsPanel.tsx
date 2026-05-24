"use client";

import { useCallback, useState } from "react";
import { formatMinutes } from "@/lib/hr/timesheet/reports";
import { TimesheetPerformancePanel } from "@/components/hr/timesheet/TimesheetPerformancePanel";
import { BILLING_STATUS_LABELS } from "@/lib/hr/timesheet/types";

type Period = "today" | "week" | "month" | "quarter" | "year" | "custom";

type Props = {
  canViewAll: boolean;
  canEditPerformance: boolean;
  staffOptions: { id: string; label: string }[];
};

export function TimesheetReportsPanel({ canViewAll, canEditPerformance, staffOptions }: Props) {
  const [reportType, setReportType] = useState<
    "employee" | "client" | "obligation" | "mission" | "history"
  >("employee");
  const [period, setPeriod] = useState<Period>("month");
  const [customFrom, setCustomFrom] = useState("");
  const [customTo, setCustomTo] = useState(new Date().toISOString().slice(0, 10));
  const [data, setData] = useState<Record<string, unknown>[]>([]);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ type: reportType, period });
      if (period === "custom" && customFrom) {
        params.set("from", customFrom);
        params.set("to", customTo);
      }
      const res = await fetch(`/api/admin/hr/timesheets/reports?${params}`);
      const json = await res.json();
      setData(json.data ?? []);
    } finally {
      setLoading(false);
    }
  }, [reportType, period, customFrom, customTo]);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap gap-3">
        <select
          value={reportType}
          onChange={(e) => setReportType(e.target.value as typeof reportType)}
          className="rounded-lg border border-[var(--ccme-border)] px-3 py-2 text-sm"
        >
          <option value="employee">Par collaborateur</option>
          <option value="client">Par client</option>
          <option value="obligation">Par obligation / formalité</option>
          <option value="mission">Par mission</option>
          <option value="history">Historique détaillé</option>
        </select>
        <select
          value={period}
          onChange={(e) => setPeriod(e.target.value as Period)}
          className="rounded-lg border border-[var(--ccme-border)] px-3 py-2 text-sm"
        >
          <option value="today">Aujourd&apos;hui</option>
          <option value="week">Cette semaine</option>
          <option value="month">Ce mois</option>
          <option value="quarter">Ce trimestre</option>
          <option value="year">Cette année</option>
          <option value="custom">Période personnalisée</option>
        </select>
        {period === "custom" && (
          <>
            <input
              type="date"
              value={customFrom}
              onChange={(e) => setCustomFrom(e.target.value)}
              className="rounded-lg border border-[var(--ccme-border)] px-3 py-2 text-sm"
            />
            <input
              type="date"
              value={customTo}
              onChange={(e) => setCustomTo(e.target.value)}
              className="rounded-lg border border-[var(--ccme-border)] px-3 py-2 text-sm"
            />
          </>
        )}
        <button
          type="button"
          onClick={load}
          disabled={loading || (period === "custom" && !customFrom)}
          className="rounded-lg bg-[var(--ccme-primary)] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
        >
          {loading ? "Chargement…" : "Générer le rapport"}
        </button>
      </div>

      {data.length > 0 && (
        <div className="rounded-lg border border-[var(--ccme-border)] bg-[var(--ccme-surface)] px-4 py-3 text-sm">
          <span className="font-semibold text-[var(--ccme-primary)]">Synthèse période — </span>
          {reportType === "employee" && (
            <>
              Total temps :{" "}
              {formatMinutes(
                (data as Array<{ totalMinutes: number }>).reduce((s, r) => s + Number(r.totalMinutes), 0)
              )}
              {" · "}
              Facturable :{" "}
              {formatMinutes(
                (data as Array<{ billableMinutes: number }>).reduce((s, r) => s + Number(r.billableMinutes), 0)
              )}
              {" · "}
              Non facturable :{" "}
              {formatMinutes(
                (data as Array<{ nonBillableMinutes?: number; totalMinutes: number; billableMinutes: number }>).reduce(
                  (s, r) => s + (Number(r.nonBillableMinutes) || Number(r.totalMinutes) - Number(r.billableMinutes)),
                  0
                )
              )}
            </>
          )}
          {reportType === "client" && (
            <>
              Clients : {(data as unknown[]).length} · Temps total :{" "}
              {formatMinutes(
                (data as Array<{ totalMinutes: number }>).reduce((s, r) => s + Number(r.totalMinutes), 0)
              )}
            </>
          )}
          {reportType === "mission" && (
            <>
              Missions : {(data as unknown[]).length} · Temps :{" "}
              {formatMinutes(
                (data as Array<{ totalMinutes: number }>).reduce((s, r) => s + Number(r.totalMinutes), 0)
              )}
            </>
          )}
        </div>
      )}

      {reportType === "employee" && data.length > 0 && (
        <div className="overflow-x-auto rounded-xl border border-[var(--ccme-border)]">
          <table className="w-full text-left text-sm">
            <thead className="bg-[var(--ccme-surface)] text-xs uppercase text-[var(--ccme-muted)]">
              <tr>
                <th className="px-4 py-3">Collaborateur</th>
                <th className="px-4 py-3">Total</th>
                <th className="px-4 py-3">Productif</th>
                <th className="px-4 py-3">Non productif</th>
                <th className="px-4 py-3">Facturable</th>
                <th className="px-4 py-3">% Prod.</th>
                <th className="px-4 py-3">% Fact.</th>
                <th className="px-4 py-3">Clients</th>
                <th className="px-4 py-3">Missions</th>
                <th className="px-4 py-3">Obligations</th>
                <th className="px-4 py-3">Tâches faites</th>
                <th className="px-4 py-3">Retards</th>
              </tr>
            </thead>
            <tbody>
              {(data as Array<Record<string, unknown>>).map((row) => (
                <tr key={String(row.employeeId)} className="border-t border-[var(--ccme-border)]">
                  <td className="px-4 py-3 font-medium">{String(row.employeeName)}</td>
                  <td className="px-4 py-3">{formatMinutes(Number(row.totalMinutes))}</td>
                  <td className="px-4 py-3">{formatMinutes(Number(row.productiveMinutes))}</td>
                  <td className="px-4 py-3">{formatMinutes(Number(row.nonProductiveMinutes))}</td>
                  <td className="px-4 py-3">{formatMinutes(Number(row.billableMinutes))}</td>
                  <td className="px-4 py-3">{Number(row.productivityPct)}%</td>
                  <td className="px-4 py-3">{Number(row.billablePct)}%</td>
                  <td className="px-4 py-3">{Number(row.clientsHandled)}</td>
                  <td className="px-4 py-3">{Number(row.missionsHandled)}</td>
                  <td className="px-4 py-3">{Number(row.obligationsHandled)}</td>
                  <td className="px-4 py-3">{Number(row.completedTasks ?? 0)}</td>
                  <td className="px-4 py-3">{Number(row.lateTasks ?? 0)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {reportType === "mission" && data.length > 0 && (
        <div className="overflow-x-auto rounded-xl border border-[var(--ccme-border)]">
          <table className="w-full text-left text-sm">
            <thead className="bg-[var(--ccme-surface)] text-xs uppercase text-[var(--ccme-muted)]">
              <tr>
                <th className="px-4 py-3">Mission</th>
                <th className="px-4 py-3">Client</th>
                <th className="px-4 py-3">Temps total</th>
                <th className="px-4 py-3">Facturable</th>
                <th className="px-4 py-3">Collaborateurs</th>
              </tr>
            </thead>
            <tbody>
              {(data as Array<Record<string, unknown>>).map((row) => (
                <tr key={String(row.missionId)} className="border-t border-[var(--ccme-border)]">
                  <td className="px-4 py-3 font-medium">{String(row.title)}</td>
                  <td className="px-4 py-3">{String(row.clientName ?? "—")}</td>
                  <td className="px-4 py-3">{formatMinutes(Number(row.totalMinutes))}</td>
                  <td className="px-4 py-3">{formatMinutes(Number(row.billableMinutes))}</td>
                  <td className="px-4 py-3 text-xs">
                    {(row.staffNames as string[] | undefined)?.join(", ") ?? "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {reportType === "client" && data.length > 0 && (
        <div className="grid gap-4">
          {(data as Array<Record<string, unknown>>).map((row) => (
            <div
              key={String(row.clientId)}
              className="rounded-xl border border-[var(--ccme-border)] p-4"
            >
              <p className="font-semibold text-[var(--ccme-primary)]">{String(row.clientName)}</p>
              <p className="mt-1 text-sm text-[var(--ccme-muted)]">
                Total {formatMinutes(Number(row.totalMinutes))} · Facturable{" "}
                {formatMinutes(Number(row.billableMinutes))} · Coût {Number(row.totalCost).toLocaleString("fr-MA")}{" "}
                MAD · Montant facturable {Number(row.billableAmount).toLocaleString("fr-MA")} MAD
              </p>
              <p className="mt-1 text-xs text-[var(--ccme-muted)]">
                Obligations : {Number(row.openObligations)} ouvertes, {Number(row.completedObligations)}{" "}
                clôturées, {Number(row.lateObligations)} en retard
                {row.profitabilityPct != null && (
                  <> · Rentabilité estimée : {Number(row.profitabilityPct)}%</>
                )}
                {Number(row.amountInvoiced) > 0 && (
                  <> · Facturé : {Number(row.amountInvoiced).toLocaleString("fr-MA")} MAD</>
                )}
              </p>
              {(row.byStaff as Array<{ staffName: string; minutes: number }>)?.length > 0 && (
                <div className="mt-3">
                  <p className="text-[10px] font-semibold uppercase text-[var(--ccme-muted)]">Par collaborateur</p>
                  <ul className="mt-1 space-y-0.5 text-xs">
                    {(row.byStaff as Array<{ staffName: string; minutes: number }>).map((s, i) => (
                      <li key={i}>
                        {s.staffName} — {formatMinutes(s.minutes)}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {(row.byCategory as Array<{ code: string; label: string; minutes: number }>)?.length > 0 && (
                <div className="mt-2">
                  <p className="text-[10px] font-semibold uppercase text-[var(--ccme-muted)]">Par catégorie</p>
                  <ul className="mt-1 space-y-0.5 text-xs">
                    {(row.byCategory as Array<{ code: string; label: string; minutes: number }>).map((c, i) => (
                      <li key={i}>
                        {c.label || c.code} — {formatMinutes(c.minutes)}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {reportType === "history" && data.length > 0 && (
        <div className="overflow-x-auto rounded-xl border border-[var(--ccme-border)]">
          <table className="w-full text-left text-sm">
            <thead className="bg-[var(--ccme-surface)] text-xs uppercase text-[var(--ccme-muted)]">
              <tr>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Collaborateur</th>
                <th className="px-4 py-3">Client</th>
                <th className="px-4 py-3">Obligation</th>
                <th className="px-4 py-3">Catégorie</th>
                <th className="px-4 py-3">Durée</th>
                <th className="px-4 py-3">Facturable</th>
                <th className="px-4 py-3">Montant HT</th>
                <th className="px-4 py-3">Validation</th>
                <th className="px-4 py-3">Source</th>
              </tr>
            </thead>
            <tbody>
              {(data as Array<Record<string, unknown>>).map((row) => (
                <tr key={String(row.id)} className="border-t border-[var(--ccme-border)]">
                  <td className="px-4 py-3">{String(row.workedOn)}</td>
                  <td className="px-4 py-3">{String(row.staffName)}</td>
                  <td className="px-4 py-3">{String(row.clientName ?? "—")}</td>
                  <td className="px-4 py-3">{String(row.obligationTitle ?? "—")}</td>
                  <td className="px-4 py-3">{String(row.categoryLabel)}</td>
                  <td className="px-4 py-3">{formatMinutes(Number(row.durationMinutes))}</td>
                  <td className="px-4 py-3">{row.isBillable ? "Oui" : "Non"}</td>
                  <td className="px-4 py-3">
                    {row.billableAmount != null
                      ? `${Number(row.billableAmount).toLocaleString("fr-MA")} MAD`
                      : "—"}
                  </td>
                  <td className="px-4 py-3">{String(row.validationStatus)}</td>
                  <td className="px-4 py-3 text-xs">
                    {row.isTimerEntry ? "Chronomètre" : "Manuel"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {reportType === "obligation" && data.length > 0 && (
        <div className="overflow-x-auto rounded-xl border border-[var(--ccme-border)]">
          <table className="w-full text-left text-sm">
            <thead className="bg-[var(--ccme-surface)] text-xs uppercase text-[var(--ccme-muted)]">
              <tr>
                <th className="px-4 py-3">Obligation</th>
                <th className="px-4 py-3">Client</th>
                <th className="px-4 py-3">Collaborateur</th>
                <th className="px-4 py-3">Temps</th>
                <th className="px-4 py-3">Statut</th>
                <th className="px-4 py-3">Échéance</th>
                <th className="px-4 py-3">Facturation</th>
                <th className="px-4 py-3">Retard</th>
              </tr>
            </thead>
            <tbody>
              {(data as Array<Record<string, unknown>>).map((row) => (
                <tr key={String(row.obligationId)} className="border-t border-[var(--ccme-border)]">
                  <td className="px-4 py-3">{String(row.title)}</td>
                  <td className="px-4 py-3">{String(row.clientName ?? "—")}</td>
                  <td className="px-4 py-3">{String(row.staffName ?? "—")}</td>
                  <td className="px-4 py-3">{formatMinutes(Number(row.totalMinutes))}</td>
                  <td className="px-4 py-3">{String(row.status ?? "—")}</td>
                  <td className="px-4 py-3">{String(row.dueDate ?? "—")}</td>
                  <td className="px-4 py-3">
                    {BILLING_STATUS_LABELS[row.billingStatus as keyof typeof BILLING_STATUS_LABELS] ??
                      String(row.billingStatus)}
                  </td>
                  <td className="px-4 py-3">{row.isLate ? "Oui" : "Non"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {data.length === 0 && !loading && (
        <p className="text-sm text-[var(--ccme-muted)]">
          Sélectionnez une période et générez un rapport pour analyser la rentabilité clients et la
          productivité des collaborateurs.
        </p>
      )}

      <TimesheetPerformancePanel
        canEdit={canEditPerformance}
        staffOptions={staffOptions}
      />
    </div>
  );
}
