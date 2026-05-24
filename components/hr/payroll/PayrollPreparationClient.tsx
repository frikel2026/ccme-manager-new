"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  RefreshCw,
  Save,
  FileSpreadsheet,
  CheckCircle2,
  AlertTriangle,
  Wallet,
} from "lucide-react";
import { HrDataTable } from "@/components/hr/HrDataTable";
import { HrEmptyState } from "@/components/hr/HrEmptyState";
import type { PayrollPrepareResult, PayrollPreparationRow } from "@/lib/hr/payroll/types";
import { cn } from "@/lib/utils";

type Props = {
  initialPeriod: string;
  canEdit: boolean;
};

function currentPeriod(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

function formatMad(n: number): string {
  return `${n.toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} MAD`;
}

function statusBadge(status: string) {
  const map: Record<string, string> = {
    draft: "bg-slate-100 text-slate-700 ring-slate-200",
    ready: "bg-emerald-50 text-emerald-800 ring-emerald-200",
    exported: "bg-sky-50 text-sky-800 ring-sky-200",
  };
  const labels: Record<string, string> = {
    draft: "Brouillon",
    ready: "Prêt",
    exported: "Exporté",
  };
  return (
    <span
      className={cn(
        "inline-flex rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset",
        map[status] ?? map.draft
      )}
    >
      {labels[status] ?? status}
    </span>
  );
}

function exportCsv(rows: PayrollPreparationRow[], period: string) {
  const headers = [
    "Matricule",
    "Collaborateur",
    "Département",
    "Heures",
    "Heures sup.",
    "Retards",
    "Absences",
    "Brut estimé",
    "Net estimé",
    "Statut",
  ];
  const lines = rows.map((r) =>
    [
      r.matricule ?? "",
      r.name,
      r.department ?? "",
      r.worked_hours,
      r.overtime_hours,
      r.delay_count,
      r.absence_days,
      r.gross_pay,
      r.estimated_net,
      r.export_status,
    ]
      .map((c) => `"${String(c).replace(/"/g, '""')}"`)
      .join(",")
  );
  const blob = new Blob([[headers.join(","), ...lines].join("\n")], {
    type: "text/csv;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `paie-${period}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export function PayrollPreparationClient({ initialPeriod, canEdit }: Props) {
  const [period, setPeriod] = useState(initialPeriod || currentPeriod());
  const [data, setData] = useState<PayrollPrepareResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`/api/admin/hr/payroll?period=${encodeURIComponent(period)}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Erreur chargement");
      setData(json as PayrollPrepareResult);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erreur");
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [period]);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      setLoading(true);
      setError("");
      try {
        const res = await fetch(`/api/admin/hr/payroll?period=${encodeURIComponent(period)}`);
        const json = await res.json();
        if (!res.ok) throw new Error(json.error ?? "Erreur chargement");
        if (!cancelled) setData(json as PayrollPrepareResult);
      } catch (e) {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : "Erreur");
          setData(null);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [period]);

  async function handleSave(exportStatus: "draft" | "ready" = "draft") {
    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/admin/hr/payroll", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: exportStatus === "ready" ? "mark_ready" : "save",
          period,
          export_status: exportStatus,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Erreur enregistrement");
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erreur");
    } finally {
      setSaving(false);
    }
  }

  const rows = data?.rows ?? [];
  const summary = data?.summary;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <label htmlFor="payroll-period" className="text-xs font-medium text-[var(--ccme-muted)]">
            Période de paie
          </label>
          <input
            id="payroll-period"
            type="month"
            value={period}
            onChange={(e) => setPeriod(e.target.value)}
            className="mt-1 block rounded-lg border border-[var(--ccme-border)] px-3 py-2 text-sm"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => void load()}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-lg border border-[var(--ccme-border)] bg-white px-4 py-2 text-sm font-medium hover:bg-[var(--ccme-surface)] disabled:opacity-50"
          >
            <RefreshCw className={cn("h-4 w-4", loading && "animate-spin")} />
            Actualiser
          </button>
          {canEdit && (
            <>
              <button
                type="button"
                onClick={() => void handleSave("draft")}
                disabled={saving || loading || rows.length === 0}
                className="inline-flex items-center gap-2 rounded-lg bg-[var(--ccme-primary)] px-4 py-2 text-sm font-medium text-white hover:opacity-90 disabled:opacity-50"
              >
                <Save className="h-4 w-4" />
                {saving ? "Enregistrement…" : "Enregistrer brouillon"}
              </button>
              <button
                type="button"
                onClick={() => void handleSave("ready")}
                disabled={saving || loading || rows.length === 0}
                className="inline-flex items-center gap-2 rounded-lg bg-[var(--ccme-accent)] px-4 py-2 text-sm font-medium text-white hover:opacity-90 disabled:opacity-50"
              >
                <CheckCircle2 className="h-4 w-4" />
                Valider la période
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => rows.length > 0 && exportCsv(rows, period)}
            disabled={rows.length === 0}
            className="inline-flex items-center gap-2 rounded-lg border border-[var(--ccme-border)] px-4 py-2 text-sm font-medium hover:bg-white disabled:opacity-50"
          >
            <FileSpreadsheet className="h-4 w-4" />
            Export CSV
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {summary && summary.missing_compensation > 0 && (
        <div className="flex gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <AlertTriangle className="h-5 w-5 shrink-0" />
          <p>
            {summary.missing_compensation} collaborateur(s) sans rémunération renseignée. Complétez les fiches dans{" "}
            <Link href="/admin/hr/employees" className="font-medium underline">
              Collaborateurs
            </Link>{" "}
            (onglet Rémunération) ou le{" "}
            <Link href="/admin/hr/parametrage" className="font-medium underline">
              paramétrage RH
            </Link>
            .
          </p>
        </div>
      )}

      {summary && rows.length > 0 && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-[var(--ccme-border)] bg-white p-4 shadow-sm">
            <p className="text-xs text-[var(--ccme-muted)]">Effectif</p>
            <p className="mt-1 text-2xl font-semibold text-[var(--ccme-primary)]">{summary.staff_count}</p>
          </div>
          <div className="rounded-xl border border-[var(--ccme-border)] bg-white p-4 shadow-sm">
            <p className="text-xs text-[var(--ccme-muted)]">Heures totales</p>
            <p className="mt-1 text-2xl font-semibold text-[var(--ccme-primary)]">{summary.total_hours}h</p>
          </div>
          <div className="rounded-xl border border-[var(--ccme-border)] bg-white p-4 shadow-sm">
            <p className="text-xs text-[var(--ccme-muted)]">Masse brute estimée</p>
            <p className="mt-1 text-lg font-semibold text-[var(--ccme-primary)]">
              {formatMad(summary.total_gross)}
            </p>
          </div>
          <div className="rounded-xl border border-[var(--ccme-border)] bg-white p-4 shadow-sm">
            <p className="text-xs text-[var(--ccme-muted)]">Net estimé total</p>
            <p className="mt-1 text-lg font-semibold text-emerald-700">{formatMad(summary.total_net)}</p>
          </div>
        </div>
      )}

      {loading ? (
        <p className="py-16 text-center text-sm text-[var(--ccme-muted)]">Calcul de la paie en cours…</p>
      ) : rows.length === 0 ? (
        <HrEmptyState
          title="Aucune donnée de paie pour cette période"
          description="Ajoutez des collaborateurs actifs, des timesheets et des fiches rémunération pour préparer la paie."
          action={
            <Link
              href="/admin/hr/employees"
              className="inline-flex items-center gap-2 rounded-lg bg-[var(--ccme-primary)] px-4 py-2 text-sm font-medium text-white"
            >
              <Wallet className="h-4 w-4" />
              Gérer les collaborateurs
            </Link>
          }
        />
      ) : (
        <HrDataTable
          data={rows}
          columns={[
            {
              key: "name",
              header: "Collaborateur",
              render: (r) => (
                <div>
                  <p className="font-medium">{r.name}</p>
                  {r.matricule && (
                    <p className="text-xs text-[var(--ccme-muted)]">{r.matricule}</p>
                  )}
                </div>
              ),
            },
            {
              key: "dept",
              header: "Service",
              render: (r) => r.department ?? "—",
            },
            {
              key: "worked",
              header: "Heures",
              render: (r) => `${r.worked_hours}h`,
            },
            {
              key: "ot",
              header: "Heures sup.",
              render: (r) => `${r.overtime_hours}h`,
            },
            {
              key: "delays",
              header: "Retards",
              render: (r) => r.delay_count,
            },
            {
              key: "abs",
              header: "Absences",
              render: (r) => r.absence_days,
            },
            {
              key: "gross",
              header: "Brut estimé",
              render: (r) =>
                r.has_compensation ? (
                  formatMad(r.gross_pay)
                ) : (
                  <span className="text-amber-700">À compléter</span>
                ),
            },
            {
              key: "net",
              header: "Net estimé",
              render: (r) =>
                r.has_compensation ? formatMad(r.estimated_net) : "—",
            },
            {
              key: "status",
              header: "Statut",
              render: (r) => statusBadge(r.export_status),
            },
          ]}
        />
      )}

      <p className="text-xs text-[var(--ccme-muted)]">
        Calcul basé sur les timesheets, le pointage et les fiches rémunération (`staff_compensation`). Les montants
        sont indicatifs — validation paie Maroc (CNSS, IR, AMO) via le paramétrage des rubriques.
      </p>
    </div>
  );
}
