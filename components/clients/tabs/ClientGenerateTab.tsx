"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

interface Props {
  clientId: number;
  clientName: string;
  settings: Record<string, unknown> | null;
}

const MONTH_NAMES = [
  "Janvier", "Février", "Mars", "Avril", "Mai", "Juin",
  "Juillet", "Août", "Septembre", "Octobre", "Novembre", "Décembre",
];

export function ClientGenerateTab({ clientId, clientName, settings }: Props) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null);

  const monthlyFee = Number(settings?.monthly_fee_ht ?? 0);
  const billingFreq = String(settings?.billing_frequency || "monthly");
  const now = new Date();
  const currentMonth = now.getMonth();
  const currentYear = now.getFullYear();

  async function generateInvoice(periodType: string, periodStart: string, periodEnd: string, includeAnnualFees = false, includeExtraFees = false) {
    setLoading(true);
    setResult(null);
    try {
      const res = await fetch("/api/admin/billing/recurring?action=generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          period_type: periodType,
          period_start: periodStart,
          period_end: periodEnd,
          client_ids: [clientId],
          include_annual_fees: includeAnnualFees,
          include_extra_fees: includeExtraFees,
        }),
      });
      const data = await res.json();
      if (data.ok) {
        setResult({ ok: true, message: `${data.total_generated} facture(s) générée(s) pour ${data.total_amount?.toLocaleString()} MAD` });
        router.refresh();
      } else {
        setResult({ ok: false, message: data.error || "Erreur de génération" });
      }
    } catch (e) {
      setResult({ ok: false, message: String(e) });
    } finally {
      setLoading(false);
    }
  }

  function getMonthPeriod() {
    const start = `${currentYear}-${String(currentMonth + 1).padStart(2, "0")}-01`;
    const end = new Date(currentYear, currentMonth + 1, 0).toISOString().slice(0, 10);
    return { start, end };
  }

  function getQuarterPeriod() {
    const qStart = Math.floor(currentMonth / 3) * 3;
    const start = `${currentYear}-${String(qStart + 1).padStart(2, "0")}-01`;
    const end = new Date(currentYear, qStart + 3, 0).toISOString().slice(0, 10);
    return { start, end };
  }

  function getAnnualPeriod() {
    return { start: `${currentYear}-01-01`, end: `${currentYear}-12-31` };
  }

  if (!settings || monthlyFee === 0) {
    return (
      <div className="rounded-lg border border-amber-200 bg-amber-50 p-6 text-sm text-amber-800">
        <strong>Configuration facturation manquante.</strong>
        <p className="mt-2">Configurez les honoraires dans l&apos;onglet &quot;Honoraires&quot; avant de générer des factures.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-[var(--ccme-border)] bg-white p-5">
        <h3 className="mb-4 text-sm font-semibold">Générer une facture pour: {clientName}</h3>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <ActionButton
            label={`Facture mensuelle — ${MONTH_NAMES[currentMonth]} ${currentYear}`}
            amount={monthlyFee}
            onClick={() => {
              const { start, end } = getMonthPeriod();
              generateInvoice("monthly", start, end);
            }}
            disabled={loading}
          />
          <ActionButton
            label={`Facture trimestrielle — T${Math.floor(currentMonth / 3) + 1} ${currentYear}`}
            amount={monthlyFee * 3}
            onClick={() => {
              const { start, end } = getQuarterPeriod();
              generateInvoice("quarterly", start, end);
            }}
            disabled={loading}
          />
          <ActionButton
            label={`Facture annuelle — Exercice ${currentYear}`}
            amount={monthlyFee * 12}
            onClick={() => {
              const { start, end } = getAnnualPeriod();
              generateInvoice("annual", start, end);
            }}
            disabled={loading}
          />
          <ActionButton
            label={`Annuelle + Honoraires annuels`}
            amount={monthlyFee * 12 + Number(settings.annual_balance_sheet_fee_ht || 0) + Number(settings.annual_pv_fee_ht || 0)}
            onClick={() => {
              const { start, end } = getAnnualPeriod();
              generateInvoice("annual", start, end, true);
            }}
            disabled={loading}
          />
          <ActionButton
            label="Avec frais extra non facturés"
            amount={null}
            onClick={() => {
              const p = billingFreq === "quarterly" ? getQuarterPeriod() : billingFreq === "annual" ? getAnnualPeriod() : getMonthPeriod();
              generateInvoice(billingFreq, p.start, p.end, false, true);
            }}
            disabled={loading}
          />
        </div>
      </div>

      {loading && (
        <div className="rounded-lg border border-blue-200 bg-blue-50 p-4 text-sm text-blue-800">
          Génération en cours...
        </div>
      )}

      {result && (
        <div className={`rounded-lg border p-4 text-sm ${result.ok ? "border-green-200 bg-green-50 text-green-800" : "border-red-200 bg-red-50 text-red-800"}`}>
          {result.message}
        </div>
      )}

      <div className="rounded-lg border border-[var(--ccme-border)] bg-[var(--ccme-surface)] p-4 text-xs text-[var(--ccme-muted)]">
        <strong>Note:</strong> Les factures sont générées en tant que brouillons. Validez-les depuis l&apos;onglet Factures avant envoi.
      </div>
    </div>
  );
}

function ActionButton({ label, amount, onClick, disabled }: { label: string; amount: number | null; onClick: () => void; disabled: boolean }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className="rounded-lg border border-[var(--ccme-border)] p-4 text-left hover:bg-[var(--ccme-surface)] disabled:opacity-50 transition-colors"
    >
      <div className="text-sm font-medium">{label}</div>
      {amount !== null && (
        <div className="mt-1 text-xs text-[var(--ccme-muted)]">{amount.toLocaleString()} MAD HT</div>
      )}
    </button>
  );
}
