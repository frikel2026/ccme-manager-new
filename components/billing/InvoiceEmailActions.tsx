"use client";

import { useState } from "react";
import { BillingButton } from "@/components/billing/ui/BillingButton";
import { BillingModal } from "@/components/billing/ui/BillingModal";
import { billingApi, useBillingRefresh } from "@/lib/billing/client-api";
import type { BillingInvoice } from "@/lib/billing/types";

type Props = {
  invoice: BillingInvoice;
  connected?: boolean;
  compact?: boolean;
};

export function InvoiceEmailActions({ invoice, connected, compact }: Props) {
  const refresh = useBillingRefresh();
  const [loading, setLoading] = useState<string | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [history, setHistory] = useState<Array<Record<string, unknown>>>([]);
  const [payModal, setPayModal] = useState(false);
  const [payForm, setPayForm] = useState({
    amount: String(Math.max(0, invoice.total - invoice.paidAmount)),
    payment_date: new Date().toISOString().slice(0, 10),
    payment_method: "bank_transfer",
    reference: "",
    send_receipt: false,
  });

  async function runAction(action: string, endpoint: string, body: Record<string, unknown>) {
    if (!connected) return;
    if (action === "reminder" && !confirm("Envoyer un rappel de paiement à ce client ?")) return;
    setLoading(action);
    const res = await billingApi(endpoint, { method: "POST", body: JSON.stringify(body) });
    setLoading(null);
    if (res.ok) {
      alert(res.data && typeof res.data === "object" && "simulated" in res.data && res.data.simulated
        ? "Action enregistrée (simulation — ENABLE_EMAIL_SENDING désactivé)"
        : "Action effectuée");
      refresh();
    } else {
      alert(res.error || "Erreur");
    }
  }

  async function loadHistory() {
    setHistoryOpen(true);
    const res = await billingApi<{ timeline: Array<Record<string, unknown>> }>(
      `/api/invoices/${invoice.id}/history`
    );
    if (res.ok && res.data?.timeline) setHistory(res.data.timeline);
  }

  async function submitPayment() {
    setLoading("pay");
    const res = await billingApi("/api/invoices/register-payment", {
      method: "POST",
      body: JSON.stringify({
        invoice_id: invoice.id,
        amount: Number(payForm.amount),
        payment_date: payForm.payment_date,
        payment_method: payForm.payment_method,
        payment_reference: payForm.reference || null,
        send_receipt: payForm.send_receipt,
      }),
    });
    setLoading(null);
    if (res.ok) {
      setPayModal(false);
      refresh();
    } else {
      alert(res.error || "Erreur");
    }
  }

  const btnClass = compact ? "text-[10px] px-2 py-1" : "";

  return (
    <>
      <div className={`flex flex-wrap gap-1 ${compact ? "" : "gap-2"}`}>
        <BillingButton
          size="sm"
          variant="secondary"
          className={btnClass}
          disabled={!connected || !!loading}
          loading={loading === "send"}
          onClick={() => runAction("send", "/api/invoices/send", { invoice_id: invoice.id })}
        >
          Envoyer
        </BillingButton>
        <BillingButton
          size="sm"
          variant="ghost"
          className={btnClass}
          disabled={!connected || !!loading}
          loading={loading === "resend"}
          onClick={() =>
            runAction("resend", "/api/invoices/send", { invoice_id: invoice.id, resend: true })
          }
        >
          Renvoyer
        </BillingButton>
        <BillingButton
          size="sm"
          variant="ghost"
          className={btnClass}
          disabled={!connected || invoice.status === "paid" || !!loading}
          loading={loading === "reminder"}
          onClick={() =>
            runAction("reminder", "/api/invoices/send-reminder", { invoice_id: invoice.id })
          }
        >
          Rappel
        </BillingButton>
        <BillingButton
          size="sm"
          variant="ghost"
          className={btnClass}
          disabled={!connected || !!loading}
          onClick={() => setPayModal(true)}
        >
          Paiement
        </BillingButton>
        <BillingButton
          size="sm"
          variant="ghost"
          className={btnClass}
          disabled={!connected || !!loading}
          loading={loading === "receipt"}
          onClick={() =>
            runAction("receipt", "/api/invoices/send-receipt", {
              invoice_id: invoice.id,
              payment_amount: invoice.paidAmount || invoice.total,
            })
          }
        >
          Accusé
        </BillingButton>
        <BillingButton
          size="sm"
          variant="ghost"
          className={btnClass}
          disabled={!connected}
          onClick={loadHistory}
        >
          Historique
        </BillingButton>
      </div>

      <BillingModal open={historyOpen} onClose={() => setHistoryOpen(false)} title="Historique">
        <ul className="max-h-80 space-y-2 overflow-y-auto text-sm">
          {history.length === 0 && <li className="text-[var(--billing-text-muted)]">Aucun événement</li>}
          {history.map((item, i) => (
            <li key={i} className="rounded-lg border border-[var(--billing-border)] px-3 py-2">
              <span className="font-medium">{String(item.label ?? item.type)}</span>
              <span className="ml-2 text-xs text-[var(--billing-text-muted)]">
                {item.at ? new Date(String(item.at)).toLocaleString("fr-MA") : ""}
              </span>
            </li>
          ))}
        </ul>
      </BillingModal>

      <BillingModal open={payModal} onClose={() => setPayModal(false)} title="Enregistrer un paiement">
        <div className="space-y-3">
          <label className="block text-sm">
            Montant (MAD)
            <input
              type="number"
              value={payForm.amount}
              onChange={(e) => setPayForm({ ...payForm, amount: e.target.value })}
              className="mt-1 w-full rounded-lg border px-3 py-2"
            />
          </label>
          <label className="block text-sm">
            Date
            <input
              type="date"
              value={payForm.payment_date}
              onChange={(e) => setPayForm({ ...payForm, payment_date: e.target.value })}
              className="mt-1 w-full rounded-lg border px-3 py-2"
            />
          </label>
          <label className="block text-sm">
            Mode
            <select
              value={payForm.payment_method}
              onChange={(e) => setPayForm({ ...payForm, payment_method: e.target.value })}
              className="mt-1 w-full rounded-lg border px-3 py-2"
            >
              <option value="bank_transfer">Virement</option>
              <option value="bank_deposit">Versement</option>
              <option value="cash">Espèces</option>
              <option value="cheque">Chèque</option>
              <option value="online_payment">Paiement en ligne</option>
            </select>
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={payForm.send_receipt}
              onChange={(e) => setPayForm({ ...payForm, send_receipt: e.target.checked })}
            />
            Envoyer accusé de règlement
          </label>
          <BillingButton className="w-full" loading={loading === "pay"} onClick={submitPayment}>
            Enregistrer
          </BillingButton>
        </div>
      </BillingModal>
    </>
  );
}
