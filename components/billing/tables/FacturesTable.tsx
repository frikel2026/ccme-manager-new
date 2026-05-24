"use client";

import { useState } from "react";
import Link from "next/link";
import { Eye, Pencil, Printer, Download, Mail, MessageCircle, Send, CheckCircle2, XCircle, Trash2 } from "lucide-react";
import { BillingDataTable, BillingRowActions } from "@/components/billing/BillingDataTable";
import { InvoiceStatusBadge } from "@/components/billing/BillingStatusBadge";
import { BillingButton } from "@/components/billing/ui/BillingButton";
import { BillingModal } from "@/components/billing/ui/BillingModal";
import { billingApi, useBillingRefresh } from "@/lib/billing/client-api";
import { BILLING_BASE, INVOICE_STATUS_LABELS, PAYMENT_METHOD_LABELS } from "@/lib/billing/constants";
import type { BillingInvoice, InvoiceStatus, PaymentMethod } from "@/lib/billing/types";
import { PAYMENT_METHODS } from "@/lib/billing/types";
import { InvoiceEmailActions } from "@/components/billing/InvoiceEmailActions";

type Props = { invoices: BillingInvoice[]; connected?: boolean };

export function FacturesTable({ invoices, connected }: Props) {
  const refresh = useBillingRefresh();
  const [payModal, setPayModal] = useState<BillingInvoice | null>(null);
  const [creditModal, setCreditModal] = useState<BillingInvoice | null>(null);
  const [saving, setSaving] = useState(false);
  const [payForm, setPayForm] = useState({
    amount: "",
    method: "bank_transfer",
    reference: "",
    payment_date: new Date().toISOString().slice(0, 10),
  });
  const [creditReason, setCreditReason] = useState("");

  async function markSent(invoice: BillingInvoice) {
    if (!connected) return;
    await billingApi("/api/admin/billing/invoices", {
      method: "PATCH",
      body: JSON.stringify({ id: invoice.id, status: "sent" }),
    });
    refresh();
  }

  async function cancelInvoice(id: string) {
    if (!connected) return;
    if (!confirm("Êtes-vous sûr de vouloir annuler cette facture ?")) return;
    await billingApi("/api/admin/billing/invoices", {
      method: "PATCH",
      body: JSON.stringify({ id, status: "cancelled" }),
    });
    refresh();
  }

  async function deleteInvoice(id: string) {
    if (!connected) return;
    if (!confirm("Supprimer définitivement cette facture ? Cette action est irréversible.")) return;
    await billingApi(`/api/admin/billing/invoices?id=${id}`, { method: "DELETE" });
    refresh();
  }

  async function markPaid(invoice: BillingInvoice) {
    if (!connected) return;
    await billingApi("/api/admin/billing/invoices", {
      method: "PATCH",
      body: JSON.stringify({ id: invoice.id, status: "paid", paid_amount: invoice.total }),
    });
    refresh();
  }

  function handlePrint(id: string, docType: string) {
    window.open(`${BILLING_BASE}/documents/${id}?type=${docType}`, "_blank");
  }

  function handleEmail(id: string, docType: string) {
    window.open(`${BILLING_BASE}/documents/${id}?type=${docType}#send-email`, "_blank");
  }

  function handleWhatsApp(id: string, docType: string) {
    window.open(`${BILLING_BASE}/documents/${id}?type=${docType}#send-whatsapp`, "_blank");
  }

  async function submitPayment() {
    if (!connected || !payModal || !payForm.amount) return;
    setSaving(true);
    await billingApi("/api/admin/billing/payments", {
      method: "POST",
      body: JSON.stringify({
        invoice_id: payModal.id,
        amount: Number(payForm.amount),
        method: payForm.method,
        reference: payForm.reference || null,
        payment_date: payForm.payment_date,
      }),
    });
    setSaving(false);
    setPayModal(null);
    setPayForm({ amount: "", method: "bank_transfer", reference: "", payment_date: new Date().toISOString().slice(0, 10) });
    refresh();
  }

  async function submitCreditNote() {
    if (!connected || !creditModal) return;
    setSaving(true);
    await billingApi("/api/admin/billing/credit-notes", {
      method: "POST",
      body: JSON.stringify({
        invoice_id: creditModal.id,
        reason: creditReason,
      }),
    });
    setSaving(false);
    setCreditModal(null);
    setCreditReason("");
    refresh();
  }

  function openPayModal(invoice: BillingInvoice) {
    const remaining = invoice.total - invoice.paidAmount;
    setPayForm({ ...payForm, amount: String(remaining) });
    setPayModal(invoice);
  }

  return (
    <>
      <BillingDataTable
        data={invoices}
        searchFields={["number", "clientName", "status", "total", "documentType"]}
        filterField="status"
        filterOptions={(Object.keys(INVOICE_STATUS_LABELS) as InvoiceStatus[]).map((s) => ({
          value: s,
          label: INVOICE_STATUS_LABELS[s],
        }))}
        mobileTitleKey="number"
        mobileSubtitleKey="clientName"
        emptyTitle="Aucune facture"
        emptyDescription="Créez votre première facture professionnelle."
        emptyActionLabel={connected ? "Créer une facture" : undefined}
        onEmptyAction={connected ? () => window.location.assign(`${BILLING_BASE}/factures/nouveau`) : undefined}
        emptyTips={[
          "La numérotation séquentielle est automatique (FAC-2026-0001)",
          "Associez chaque facture à un client pour le suivi des encours",
          "Enregistrez les paiements pour un suivi du solde en temps réel",
        ]}
        exportFileName="factures-export.csv"
        actions={
          <div className="flex flex-wrap gap-2">
            <Link href={`${BILLING_BASE}/factures/nouveau`}>
              <BillingButton>+ Facture</BillingButton>
            </Link>
            <BillingButton variant="secondary" disabled={!connected} onClick={() => setCreditModal(invoices[0] || null)}>
              + Avoir
            </BillingButton>
          </div>
        }
        columns={[
          {
            key: "number",
            header: "N°",
            sortValue: (i) => i.number,
            exportValue: (i) => i.number,
            render: (i) => <span className="font-semibold text-[var(--billing-navy)]">{i.number}</span>,
          },
          {
            key: "type",
            header: "Type",
            sortValue: (i) => i.documentType,
            exportValue: (i) => (i.documentType === "credit_note" ? "Avoir" : "Facture"),
            render: (i) => (
              <span className={i.documentType === "credit_note" ? "text-amber-700 font-medium" : ""}>
                {i.documentType === "credit_note" ? "Avoir" : "Facture"}
              </span>
            ),
          },
          {
            key: "client",
            header: "Client",
            sortValue: (i) => i.clientName ?? "",
            exportValue: (i) => i.clientName ?? "",
            render: (i) => i.clientName ?? "—",
          },
          {
            key: "issue",
            header: "Émission",
            sortValue: (i) => i.issueDate,
            exportValue: (i) => i.issueDate,
            render: (i) => i.issueDate,
          },
          {
            key: "due",
            header: "Échéance",
            sortValue: (i) => i.dueDate ?? "",
            exportValue: (i) => i.dueDate ?? "",
            render: (i) => i.dueDate ?? "—",
          },
          {
            key: "total",
            header: "TTC",
            sortValue: (i) => i.total,
            exportValue: (i) => String(i.total),
            render: (i) => (
              <span className={`tabular-nums font-medium ${i.total < 0 ? "text-red-600" : ""}`}>
                {i.total.toLocaleString("fr-MA")} {i.currency}
              </span>
            ),
          },
          {
            key: "paid",
            header: "Payé",
            sortValue: (i) => i.paidAmount,
            exportValue: (i) => String(i.paidAmount),
            render: (i) => {
              const remaining = i.total - i.paidAmount;
              return (
                <div className="text-right">
                  <span className="tabular-nums">{i.paidAmount.toLocaleString("fr-MA")}</span>
                  {remaining > 0 && i.documentType !== "credit_note" && (
                    <span className="ml-1 text-[10px] text-red-500">(-{remaining.toLocaleString("fr-MA")})</span>
                  )}
                </div>
              );
            },
          },
          {
            key: "balance",
            header: "Solde dû",
            sortValue: (i) => i.balanceDue ?? i.total - i.paidAmount,
            exportValue: (i) => String(i.balanceDue ?? i.total - i.paidAmount),
            render: (i) => (
              <span className="tabular-nums text-[12px]">
                {(i.balanceDue ?? i.total - i.paidAmount).toLocaleString("fr-MA")} {i.currency}
              </span>
            ),
          },
          {
            key: "sendMode",
            header: "Envoi",
            render: (i) => (
              <span className="text-[10px] rounded-full bg-slate-100 px-2 py-0.5">
                {i.sendMode === "automatic" ? "Auto" : i.sendMode === "disabled" ? "Off" : "Manuel"}
              </span>
            ),
          },
          {
            key: "status",
            header: "Statut",
            sortValue: (i) => i.status,
            exportValue: (i) => INVOICE_STATUS_LABELS[i.status as InvoiceStatus] ?? i.status,
            render: (i) => <InvoiceStatusBadge status={i.status} />,
          },
          {
            key: "receipt",
            header: "Accusé",
            render: (i) => (
              <span className="text-[10px]">{i.receiptSentAt ? "Oui" : "Non"}</span>
            ),
          },
          {
            key: "emailActions",
            header: "Actions e-mail",
            render: (i) => (
              <InvoiceEmailActions invoice={i} connected={connected} compact />
            ),
          },
          {
            key: "actions",
            header: "",
            render: (i) => {
              const docType = i.documentType === "credit_note" ? "credit_note" : "invoice";
              return (
                <BillingRowActions>
                  <Link
                    href={`${BILLING_BASE}/documents/${i.id}?type=${docType}`}
                    className="flex items-center gap-2 px-3 py-2 text-[12px] font-medium text-[var(--billing-navy)] hover:bg-[var(--billing-hover)]"
                  >
                    <Eye className="h-3.5 w-3.5" /> Aperçu / PDF
                  </Link>
                  <Link
                    href={`${BILLING_BASE}/factures/nouveau?edit=${i.id}`}
                    className="flex items-center gap-2 px-3 py-2 text-[12px] hover:bg-[var(--billing-hover)]"
                  >
                    <Pencil className="h-3.5 w-3.5" /> Modifier
                  </Link>
                  <button
                    type="button"
                    className="flex w-full items-center gap-2 px-3 py-2 text-left text-[12px] hover:bg-[var(--billing-hover)]"
                    onClick={() => handlePrint(i.id, docType)}
                  >
                    <Printer className="h-3.5 w-3.5" /> Imprimer
                  </button>
                  <button
                    type="button"
                    className="flex w-full items-center gap-2 px-3 py-2 text-left text-[12px] hover:bg-[var(--billing-hover)]"
                    onClick={() => handlePrint(i.id, docType)}
                  >
                    <Download className="h-3.5 w-3.5" /> Télécharger PDF
                  </button>
                  <button
                    type="button"
                    className="flex w-full items-center gap-2 px-3 py-2 text-left text-[12px] hover:bg-[var(--billing-hover)]"
                    onClick={() => handleEmail(i.id, docType)}
                  >
                    <Mail className="h-3.5 w-3.5" /> Envoyer par email
                  </button>
                  <button
                    type="button"
                    className="flex w-full items-center gap-2 px-3 py-2 text-left text-[12px] hover:bg-[var(--billing-hover)]"
                    onClick={() => handleWhatsApp(i.id, docType)}
                  >
                    <MessageCircle className="h-3.5 w-3.5" /> Envoyer par WhatsApp
                  </button>
                  <div className="my-1 border-t border-[var(--billing-border)]" />
                  {(i.status === "draft" || i.status === "sent") && (
                    <button
                      type="button"
                      className="flex w-full items-center gap-2 px-3 py-2 text-left text-[12px] hover:bg-[var(--billing-hover)]"
                      disabled={!connected}
                      onClick={() => markSent(i)}
                    >
                      <Send className="h-3.5 w-3.5" /> Marquer envoyée
                    </button>
                  )}
                  {i.status !== "paid" && i.status !== "cancelled" && i.documentType !== "credit_note" && (
                    <button
                      type="button"
                      className="flex w-full items-center gap-2 px-3 py-2 text-left text-[12px] font-medium text-emerald-700 hover:bg-emerald-50"
                      disabled={!connected}
                      onClick={() => markPaid(i)}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" /> Marquer payée
                    </button>
                  )}
                  {i.status !== "paid" && i.status !== "cancelled" && i.documentType !== "credit_note" && (
                    <button
                      type="button"
                      className="flex w-full items-center gap-2 px-3 py-2 text-left text-[12px] font-medium text-emerald-700 hover:bg-emerald-50"
                      disabled={!connected}
                      onClick={() => openPayModal(i)}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" /> Enregistrer paiement
                    </button>
                  )}
                  {i.documentType !== "credit_note" && i.status !== "cancelled" && (
                    <button
                      type="button"
                      className="flex w-full items-center gap-2 px-3 py-2 text-left text-[12px] text-amber-700 hover:bg-amber-50"
                      disabled={!connected}
                      onClick={() => setCreditModal(i)}
                    >
                      <XCircle className="h-3.5 w-3.5" /> Créer un avoir
                    </button>
                  )}
                  <div className="my-1 border-t border-[var(--billing-border)]" />
                  {i.status !== "cancelled" && (
                    <button
                      type="button"
                      className="flex w-full items-center gap-2 px-3 py-2 text-left text-[12px] text-red-600 hover:bg-red-50"
                      disabled={!connected}
                      onClick={() => cancelInvoice(i.id)}
                    >
                      <XCircle className="h-3.5 w-3.5" /> Annuler la facture
                    </button>
                  )}
                  <button
                    type="button"
                    className="flex w-full items-center gap-2 px-3 py-2 text-left text-[12px] text-red-600 hover:bg-red-50"
                    disabled={!connected}
                    onClick={() => deleteInvoice(i.id)}
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Supprimer
                  </button>
                </BillingRowActions>
              );
            },
          },
        ]}
      />

      {/* Payment modal */}
      <BillingModal open={!!payModal} title={`Paiement — ${payModal?.number ?? ""}`} onClose={() => setPayModal(null)}>
          <div className="space-y-4">
            {payModal && (
            <div className="rounded-lg bg-[var(--billing-bg)] p-3 text-[12px]">
              <div className="flex justify-between">
                <span>Total facture:</span>
                <span className="font-semibold">{payModal.total.toLocaleString("fr-MA")} MAD</span>
              </div>
              <div className="flex justify-between text-emerald-700">
                <span>Déjà payé:</span>
                <span>{payModal.paidAmount.toLocaleString("fr-MA")} MAD</span>
              </div>
              <div className="flex justify-between border-t border-[var(--billing-border)] pt-1 font-semibold">
                <span>Reste à payer:</span>
                <span>{(payModal.total - payModal.paidAmount).toLocaleString("fr-MA")} MAD</span>
              </div>
            </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-[11px] font-semibold uppercase text-[var(--billing-text-muted)]">Montant</label>
                <input
                  type="number"
                  min={0}
                  step={0.01}
                  value={payForm.amount}
                  onChange={(e) => setPayForm((f) => ({ ...f, amount: e.target.value }))}
                  className="h-10 w-full rounded-lg border border-[var(--billing-border)] bg-white px-3 text-[13px] tabular-nums"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold uppercase text-[var(--billing-text-muted)]">Mode</label>
                <select
                  value={payForm.method}
                  onChange={(e) => setPayForm((f) => ({ ...f, method: e.target.value }))}
                  className="h-10 w-full rounded-lg border border-[var(--billing-border)] bg-white px-3 text-[13px]"
                >
                  {PAYMENT_METHODS.map((m) => (
                    <option key={m} value={m}>{PAYMENT_METHOD_LABELS[m]}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-[11px] font-semibold uppercase text-[var(--billing-text-muted)]">Date</label>
                <input
                  type="date"
                  value={payForm.payment_date}
                  onChange={(e) => setPayForm((f) => ({ ...f, payment_date: e.target.value }))}
                  className="h-10 w-full rounded-lg border border-[var(--billing-border)] bg-white px-3 text-[13px]"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold uppercase text-[var(--billing-text-muted)]">Référence</label>
                <input
                  value={payForm.reference}
                  onChange={(e) => setPayForm((f) => ({ ...f, reference: e.target.value }))}
                  placeholder="N° chèque, virement…"
                  className="h-10 w-full rounded-lg border border-[var(--billing-border)] bg-white px-3 text-[13px]"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <BillingButton variant="secondary" onClick={() => setPayModal(null)}>Annuler</BillingButton>
              <BillingButton loading={saving} disabled={!payForm.amount} onClick={submitPayment}>
                Enregistrer le paiement
              </BillingButton>
            </div>
          </div>
      </BillingModal>

      {/* Credit note modal */}
      <BillingModal open={!!creditModal} title={`Avoir — ${creditModal?.number ?? ""}`} onClose={() => setCreditModal(null)}>
          <div className="space-y-4">
            {creditModal && (
            <div className="rounded-lg bg-amber-50 p-3 text-[12px] text-amber-800">
              Un avoir de <span className="font-semibold">{creditModal.total.toLocaleString("fr-MA")} MAD</span> sera
              généré pour la facture <span className="font-semibold">{creditModal.number}</span>.
            </div>
            )}

            <div>
              <label className="mb-1 block text-[11px] font-semibold uppercase text-[var(--billing-text-muted)]">
                Motif de l&apos;avoir
              </label>
              <textarea
                value={creditReason}
                onChange={(e) => setCreditReason(e.target.value)}
                rows={3}
                placeholder="Retour marchandise, erreur de facturation…"
                className="w-full rounded-lg border border-[var(--billing-border)] bg-white px-3 py-2 text-[13px]"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <BillingButton variant="secondary" onClick={() => setCreditModal(null)}>Annuler</BillingButton>
              <BillingButton loading={saving} onClick={submitCreditNote}>
                Générer l&apos;avoir
              </BillingButton>
            </div>
          </div>
      </BillingModal>
    </>
  );
}
