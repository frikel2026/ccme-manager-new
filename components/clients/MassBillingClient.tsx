"use client";

import { useState } from "react";

type Step = "config" | "preview" | "generating" | "done";

interface PreviewClient {
  client_id: number;
  client_name: string;
  monthly_fee_ht: number;
  billing_frequency: string;
  lines: Array<{ description: string; amount_ht: number; vat_rate: number }>;
  subtotal: number;
  vat_amount: number;
  total: number;
  extra_fees_count: number;
}

interface PreviewSummary {
  total_eligible: number;
  total_duplicates: number;
  total_amount: number;
}

const MONTH_NAMES = [
  "Janvier", "Février", "Mars", "Avril", "Mai", "Juin",
  "Juillet", "Août", "Septembre", "Octobre", "Novembre", "Décembre",
];

export function MassBillingClient() {
  const now = new Date();
  const [step, setStep] = useState<Step>("config");
  const [periodType, setPeriodType] = useState("monthly");
  const [periodStart, setPeriodStart] = useState(`${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-01`);
  const [periodEnd, setPeriodEnd] = useState(new Date(now.getFullYear(), now.getMonth() + 1, 0).toISOString().slice(0, 10));
  const [includeAnnual, setIncludeAnnual] = useState(false);
  const [includeExtra, setIncludeExtra] = useState(true);
  const [preview, setPreview] = useState<PreviewClient[]>([]);
  const [summary, setSummary] = useState<PreviewSummary | null>(null);
  const [excluded, setExcluded] = useState<Set<number>>(new Set());
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{ total_generated: number; total_amount: number } | null>(null);
  const [error, setError] = useState("");

  function updatePeriod(type: string) {
    setPeriodType(type);
    const year = now.getFullYear();
    const month = now.getMonth();
    if (type === "monthly") {
      setPeriodStart(`${year}-${String(month + 1).padStart(2, "0")}-01`);
      setPeriodEnd(new Date(year, month + 1, 0).toISOString().slice(0, 10));
    } else if (type === "quarterly") {
      const qStart = Math.floor(month / 3) * 3;
      setPeriodStart(`${year}-${String(qStart + 1).padStart(2, "0")}-01`);
      setPeriodEnd(new Date(year, qStart + 3, 0).toISOString().slice(0, 10));
    } else {
      setPeriodStart(`${year}-01-01`);
      setPeriodEnd(`${year}-12-31`);
    }
  }

  async function handlePreview() {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/admin/billing/recurring?action=preview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          period_type: periodType,
          period_start: periodStart,
          period_end: periodEnd,
          include_annual_fees: includeAnnual,
          include_extra_fees: includeExtra,
        }),
      });
      const data = await res.json();
      if (data.ok) {
        setPreview(data.preview);
        setSummary(data.summary);
        setStep("preview");
      } else {
        setError(data.error || "Erreur");
      }
    } catch (e) {
      setError(String(e));
    } finally {
      setLoading(false);
    }
  }

  async function handleGenerate() {
    setStep("generating");
    setLoading(true);
    setError("");
    const clientIds = preview
      .filter((p) => !excluded.has(p.client_id))
      .map((p) => p.client_id);

    try {
      const res = await fetch("/api/admin/billing/recurring?action=generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          period_type: periodType,
          period_start: periodStart,
          period_end: periodEnd,
          client_ids: clientIds,
          include_annual_fees: includeAnnual,
          include_extra_fees: includeExtra,
        }),
      });
      const data = await res.json();
      if (data.ok) {
        setResult({ total_generated: data.total_generated, total_amount: data.total_amount });
        setStep("done");
      } else {
        setError(data.error || "Erreur de génération");
        setStep("preview");
      }
    } catch (e) {
      setError(String(e));
      setStep("preview");
    } finally {
      setLoading(false);
    }
  }

  function toggleExclude(clientId: number) {
    const next = new Set(excluded);
    if (next.has(clientId)) next.delete(clientId);
    else next.add(clientId);
    setExcluded(next);
  }

  return (
    <div className="space-y-6">
      {/* Step 1: Configuration */}
      {step === "config" && (
        <div className="rounded-xl border border-[var(--ccme-border)] bg-white p-6 space-y-4">
          <h3 className="text-sm font-semibold">1. Configurer la période de facturation</h3>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
            <div>
              <label className="mb-1 block text-xs text-[var(--ccme-muted)]">Fréquence</label>
              <select
                value={periodType}
                onChange={(e) => updatePeriod(e.target.value)}
                className="w-full rounded-lg border border-[var(--ccme-border)] px-3 py-2 text-sm"
              >
                <option value="monthly">Mensuelle</option>
                <option value="quarterly">Trimestrielle</option>
                <option value="annual">Annuelle</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs text-[var(--ccme-muted)]">Début période</label>
              <input
                type="date"
                value={periodStart}
                onChange={(e) => setPeriodStart(e.target.value)}
                className="w-full rounded-lg border border-[var(--ccme-border)] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-[var(--ccme-muted)]">Fin période</label>
              <input
                type="date"
                value={periodEnd}
                onChange={(e) => setPeriodEnd(e.target.value)}
                className="w-full rounded-lg border border-[var(--ccme-border)] px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div className="flex gap-4">
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={includeAnnual} onChange={(e) => setIncludeAnnual(e.target.checked)} />
              Inclure honoraires annuels
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={includeExtra} onChange={(e) => setIncludeExtra(e.target.checked)} />
              Inclure frais extra non facturés
            </label>
          </div>
          <button
            onClick={handlePreview}
            disabled={loading}
            className="rounded-lg bg-[var(--ccme-primary)] px-6 py-2.5 text-sm font-medium text-white hover:opacity-90 disabled:opacity-50"
          >
            {loading ? "Chargement..." : "Aperçu des factures"}
          </button>
        </div>
      )}

      {/* Step 2: Preview */}
      {step === "preview" && summary && (
        <div className="space-y-4">
          <div className="rounded-xl border border-[var(--ccme-border)] bg-white p-6">
            <h3 className="mb-4 text-sm font-semibold">2. Aperçu — {summary.total_eligible} client(s) éligible(s)</h3>
            <div className="grid grid-cols-3 gap-4 mb-4">
              <div className="text-center">
                <div className="text-2xl font-bold">{summary.total_eligible}</div>
                <div className="text-xs text-[var(--ccme-muted)]">Clients éligibles</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-green-600">{summary.total_amount.toLocaleString()} MAD</div>
                <div className="text-xs text-[var(--ccme-muted)]">Montant total TTC</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-blue-600">{summary.total_duplicates}</div>
                <div className="text-xs text-[var(--ccme-muted)]">Déjà facturés (ignorés)</div>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-[var(--ccme-border)] bg-white overflow-hidden">
            <table className="w-full text-sm">
              <thead className="border-b border-[var(--ccme-border)] bg-[var(--ccme-surface)]">
                <tr>
                  <th className="px-4 py-2.5 text-left text-xs font-medium">Inclure</th>
                  <th className="px-4 py-2.5 text-left text-xs font-medium">Client</th>
                  <th className="px-4 py-2.5 text-left text-xs font-medium">Honoraires</th>
                  <th className="px-4 py-2.5 text-left text-xs font-medium">Lignes</th>
                  <th className="px-4 py-2.5 text-left text-xs font-medium">Total TTC</th>
                  <th className="px-4 py-2.5 text-left text-xs font-medium">Extras</th>
                </tr>
              </thead>
              <tbody>
                {preview.map((p) => (
                  <tr key={p.client_id} className={`border-b last:border-0 ${excluded.has(p.client_id) ? "opacity-40" : ""}`}>
                    <td className="px-4 py-2.5">
                      <input
                        type="checkbox"
                        checked={!excluded.has(p.client_id)}
                        onChange={() => toggleExclude(p.client_id)}
                      />
                    </td>
                    <td className="px-4 py-2.5 font-medium">{p.client_name}</td>
                    <td className="px-4 py-2.5">{Number(p.monthly_fee_ht).toLocaleString()} MAD</td>
                    <td className="px-4 py-2.5 text-xs">{p.lines.length} ligne(s)</td>
                    <td className="px-4 py-2.5 font-medium">{p.total.toLocaleString()} MAD</td>
                    <td className="px-4 py-2.5 text-xs">{p.extra_fees_count > 0 ? `${p.extra_fees_count} extra(s)` : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex gap-3">
            <button
              onClick={handleGenerate}
              disabled={loading}
              className="rounded-lg bg-green-600 px-6 py-2.5 text-sm font-medium text-white hover:opacity-90 disabled:opacity-50"
            >
              Générer {preview.length - excluded.size} facture(s) brouillon
            </button>
            <button
              onClick={() => setStep("config")}
              className="rounded-lg border border-[var(--ccme-border)] px-6 py-2.5 text-sm hover:bg-[var(--ccme-surface)]"
            >
              Modifier
            </button>
          </div>
        </div>
      )}

      {/* Step 3: Generating */}
      {step === "generating" && (
        <div className="rounded-lg border border-blue-200 bg-blue-50 p-6 text-sm text-blue-800">
          Génération des factures en cours... Veuillez patienter.
        </div>
      )}

      {/* Step 4: Done */}
      {step === "done" && result && (
        <div className="rounded-xl border border-green-200 bg-green-50 p-6">
          <h3 className="mb-3 text-sm font-semibold text-green-800">Facturation terminée</h3>
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div><strong>Factures générées:</strong> {result.total_generated}</div>
            <div><strong>Montant total:</strong> {result.total_amount.toLocaleString()} MAD</div>
          </div>
          <p className="mt-4 text-xs text-green-700">
            Les factures ont été créées en brouillon. Validez-les depuis le module Facturation.
          </p>
          <div className="mt-4 flex gap-3">
            <button
              onClick={() => { setStep("config"); setPreview([]); setSummary(null); setResult(null); }}
              className="rounded-lg bg-[var(--ccme-primary)] px-4 py-2 text-sm text-white"
            >
              Nouvelle facturation
            </button>
          </div>
        </div>
      )}

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          {error}
        </div>
      )}
    </div>
  );
}
