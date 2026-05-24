"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { CalendarDays, Check, Plus, Search, Trash2, User } from "lucide-react";
import { AnimatedNumber } from "@/components/billing/ui/AnimatedNumber";
import { BillingButton } from "@/components/billing/ui/BillingButton";
import { BillingInput } from "@/components/billing/ui/BillingInput";
import { BillingPageContainer } from "@/components/billing/ui/BillingPageContainer";
import { BillingSectionHeader } from "@/components/billing/ui/BillingSectionHeader";
import { billingApi, useBillingRefresh } from "@/lib/billing/client-api";
import { BILLING_BASE } from "@/lib/billing/constants";
import { calculateDocumentTotals } from "@/lib/billing/engines/vat";
import type { BillingArticle } from "@/lib/billing/types";
import { VAT_RATES_MA } from "@/lib/billing/types";
import {
  InvoiceSendSection,
  EMPTY_INVOICE_SEND_DRAFT,
  applyClientPrefsToInvoiceSend,
  type InvoiceSendDraft,
} from "@/components/billing/InvoiceSendSection";
import { computeNextReminderAt } from "@/lib/invoices/schedulePaymentReminders";

type Line = {
  id: string;
  description: string;
  quantity: number;
  unitPrice: number;
  vatRate: number;
  articleId?: string;
};

type Client = {
  id: string;
  name: string;
  email?: string;
  ice?: string;
};

function newLine(): Line {
  return {
    id: crypto.randomUUID(),
    description: "",
    quantity: 1,
    unitPrice: 0,
    vatRate: 20,
  };
}

type Props = {
  connected?: boolean;
  articles?: BillingArticle[];
  editId?: string;
};

export function InvoiceComposer({ connected, articles = [], editId }: Props) {
  const router = useRouter();
  const refresh = useBillingRefresh();
  const [selectedClient, setSelectedClient] = useState<Client | null>(null);
  const [clientQuery, setClientQuery] = useState("");
  const [clients, setClients] = useState<Client[]>([]);
  const [showClientDropdown, setShowClientDropdown] = useState(false);
  const [issueDate, setIssueDate] = useState(new Date().toISOString().slice(0, 10));
  const [paymentTerms, setPaymentTerms] = useState(30);
  const [lines, setLines] = useState<Line[]>([newLine()]);
  const [discountPct, setDiscountPct] = useState(0);
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [productQuery, setProductQuery] = useState("");
  const [loadingEdit, setLoadingEdit] = useState(!!editId);
  const [sendDraft, setSendDraft] = useState<InvoiceSendDraft>(EMPTY_INVOICE_SEND_DRAFT);

  useEffect(() => {
    if (!editId || !connected) return;
    setLoadingEdit(true);
    billingApi<{ invoice: Record<string, unknown> }>(`/api/admin/billing/invoices?id=${editId}`)
      .then((res) => {
        if (res.ok && res.data?.invoice) {
          const inv = res.data.invoice;
          if (inv.clients && typeof inv.clients === "object") {
            const c = inv.clients as { id?: string; name?: string };
            if (c.id && c.name) setSelectedClient({ id: String(c.id), name: c.name });
          }
          if (inv.issue_date) setIssueDate(String(inv.issue_date));
          if (inv.payment_terms_days) setPaymentTerms(Number(inv.payment_terms_days));
          setSendDraft({
            send_mode: (inv.send_mode as InvoiceSendDraft["send_mode"]) || "manual",
            send_action: (inv.send_action as InvoiceSendDraft["send_action"]) || "save_only",
            reminder_mode: (inv.reminder_mode as InvoiceSendDraft["reminder_mode"]) || "manual",
            email_to: String(inv.email_to ?? ""),
            email_cc: String(inv.email_cc ?? ""),
            auto_send_at: inv.auto_send_at ? String(inv.auto_send_at).slice(0, 16) : "",
            reminders_enabled: Boolean(inv.reminders_enabled),
            reminder_schedule: Array.isArray(inv.reminder_schedule)
              ? (inv.reminder_schedule as InvoiceSendDraft["reminder_schedule"])
              : EMPTY_INVOICE_SEND_DRAFT.reminder_schedule,
          });
          if (inv.notes) setNotes(String(inv.notes));
          if (inv.discount_pct) setDiscountPct(Number(inv.discount_pct));
          const invLines = inv.invoice_lines as Array<Record<string, unknown>> | undefined;
          if (invLines && invLines.length > 0) {
            setLines(
              invLines
                .sort((a, b) => Number(a.position ?? 0) - Number(b.position ?? 0))
                .map((l) => ({
                  id: String(l.id ?? crypto.randomUUID()),
                  description: String(l.description ?? ""),
                  quantity: Number(l.quantity ?? 1),
                  unitPrice: Number(l.unit_price ?? 0),
                  vatRate: Number(l.vat_rate ?? 20),
                  articleId: l.article_id ? String(l.article_id) : undefined,
                }))
            );
          }
        }
      })
      .finally(() => setLoadingEdit(false));
  }, [editId, connected]);

  const dueDate = useMemo(() => {
    const d = new Date(issueDate);
    d.setDate(d.getDate() + paymentTerms);
    return d.toISOString().slice(0, 10);
  }, [issueDate, paymentTerms]);

  const searchClients = useCallback(async (q: string) => {
    if (!connected) return;
    const res = await billingApi<{ clients: Client[] }>(
      `/api/admin/billing/clients?q=${encodeURIComponent(q)}`
    );
    if (res.ok && res.data?.clients) {
      setClients(res.data.clients);
    }
  }, [connected]);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (clientQuery.length >= 1) {
        searchClients(clientQuery);
        setShowClientDropdown(true);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [clientQuery, searchClients]);

  useEffect(() => {
    if (!selectedClient || !connected) return;
    billingApi<{ client: Record<string, unknown> }>(
      `/api/admin/billing/clients?id=${selectedClient.id}`
    ).then((res) => {
      if (res.ok && res.data?.client) {
        const prefs = applyClientPrefsToInvoiceSend(res.data.client);
        setSendDraft(prefs);
        if (res.data.client.default_payment_delay_days) {
          setPaymentTerms(Number(res.data.client.default_payment_delay_days));
        }
      }
    });
  }, [selectedClient?.id, connected]);

  const lineInputs = useMemo(
    () => lines.map((l) => ({ quantity: l.quantity, unitPrice: l.unitPrice, vatRate: l.vatRate })),
    [lines]
  );

  const docTotals = useMemo(() => {
    const sub = lineInputs.reduce((s, l) => s + l.quantity * l.unitPrice, 0);
    const discountAmount = Math.round(sub * (discountPct / 100) * 100) / 100;
    return calculateDocumentTotals(lineInputs, discountAmount);
  }, [lineInputs, discountPct]);

  const lineTotals = docTotals.lines;

  const catalogHits = useMemo(() => {
    if (!productQuery.trim()) return articles.slice(0, 6);
    const q = productQuery.toLowerCase();
    return articles.filter((a) => a.name.toLowerCase().includes(q)).slice(0, 8);
  }, [articles, productQuery]);

  function updateLine(id: string, patch: Partial<Line>) {
    setLines((prev) => prev.map((l) => (l.id === id ? { ...l, ...patch } : l)));
  }

  function addFromArticle(a: BillingArticle) {
    setLines((p) => [
      ...p,
      {
        id: crypto.randomUUID(),
        description: a.name,
        quantity: 1,
        unitPrice: a.sellingPrice,
        vatRate: a.vatRate,
        articleId: a.id,
      },
    ]);
    setProductQuery("");
  }

  async function save(asDraft = true, redirectTo?: "list" | "preview") {
    if (!connected) return;
    setSaving(true);

    const validLines = lines.filter((l) => l.description && l.unitPrice > 0);
    const sub = lineInputs.reduce((s, l) => s + l.quantity * l.unitPrice, 0);
    const discountAmount = Math.round(sub * (discountPct / 100) * 100) / 100;

    const nextReminder =
      sendDraft.reminder_mode === "automatic" && dueDate
        ? computeNextReminderAt(dueDate, sendDraft.reminder_schedule)
        : null;

    const payload = {
      client_id: selectedClient?.id ?? null,
      issue_date: issueDate,
      due_date: dueDate,
      status: asDraft ? "draft" : sendDraft.send_action === "send_now" ? "issued" : "draft",
      subtotal: docTotals.subtotal,
      vat_amount: docTotals.vatAmount,
      discount_amount: discountAmount,
      discount_pct: discountPct,
      total: docTotals.total,
      payment_terms_days: paymentTerms,
      notes: notes || null,
      send_mode: sendDraft.send_mode,
      send_action: sendDraft.send_action,
      reminder_mode: sendDraft.reminder_mode,
      email_to: sendDraft.email_to || null,
      email_cc: sendDraft.email_cc || null,
      auto_send_at: sendDraft.auto_send_at || null,
      reminders_enabled: sendDraft.reminders_enabled || sendDraft.reminder_mode === "automatic",
      reminder_schedule: sendDraft.reminder_schedule,
      next_reminder_at: nextReminder,
      lines: validLines.map((l, idx) => ({
        description: l.description,
        quantity: l.quantity,
        unit_price: l.unitPrice,
        vat_rate: l.vatRate,
        amount: l.quantity * l.unitPrice,
        article_id: l.articleId ?? null,
        position: idx + 1,
      })),
    };

    let invoiceId = editId;

    if (editId) {
      const res = await billingApi("/api/admin/billing/invoices", {
        method: "PATCH",
        body: JSON.stringify({ id: editId, ...payload }),
      });
      if (!res.ok) { setSaving(false); return; }
    } else {
      const res = await billingApi<{ id: string; number: string }>("/api/admin/billing/invoices", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      if (!res.ok || !res.data) { setSaving(false); return; }
      invoiceId = res.data.id;
    }

    if (invoiceId && sendDraft.send_action === "send_now" && connected) {
      await billingApi("/api/invoices/send", {
        method: "POST",
        body: JSON.stringify({ invoice_id: invoiceId }),
      });
    }

    setSaving(false);
    setSaved(true);
    refresh();
    if (redirectTo === "preview" && invoiceId) {
      setTimeout(() => router.push(`${BILLING_BASE}/documents/${invoiceId}?type=invoice`), 600);
    } else {
      setTimeout(() => router.push(`${BILLING_BASE}/factures`), 1200);
    }
  }

  return (
    <BillingPageContainer className="pb-12">
      <BillingSectionHeader
        title={editId ? "Modifier la facture" : "Nouvelle facture"}
        description={editId ? "Modification des données de la facture" : "Saisie assistée · TVA Maroc · numérotation automatique"}
        actions={
          <Link href={`${BILLING_BASE}/factures`}>
            <BillingButton variant="secondary">Retour</BillingButton>
          </Link>
        }
      />

      {loadingEdit && (
        <div className="mb-4 rounded-xl border border-blue-200 bg-blue-50 p-4 text-blue-800 text-sm">
          Chargement de la facture...
        </div>
      )}

      {saved && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-emerald-800"
        >
          <Check className="h-5 w-5" />
          <span className="font-medium">{editId ? "Facture modifiée avec succès !" : "Facture créée avec succès !"}</span>
        </motion.div>
      )}

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_400px]">
        <motion.div
          initial={{ opacity: 0, x: -8 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.4 }}
          className="space-y-5 rounded-[var(--billing-radius-lg)] border border-[var(--billing-border)] bg-[var(--billing-gradient-card)] p-5 shadow-[var(--billing-shadow-md)]"
        >
          {/* Client & dates */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="relative">
              <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-[var(--billing-text-muted)]">
                <User className="mr-1 inline h-3 w-3" /> Client
              </label>
              {selectedClient ? (
                <div className="flex h-10 items-center justify-between rounded-[var(--billing-radius)] border border-emerald-300 bg-emerald-50 px-3">
                  <span className="text-[13px] font-medium text-emerald-900">{selectedClient.name}</span>
                  <button
                    type="button"
                    onClick={() => { setSelectedClient(null); setClientQuery(""); }}
                    className="text-emerald-600 hover:text-red-500"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ) : (
                <>
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--billing-text-muted)]" />
                    <input
                      value={clientQuery}
                      onChange={(e) => setClientQuery(e.target.value)}
                      onFocus={() => clientQuery.length >= 1 && setShowClientDropdown(true)}
                      onBlur={() => setTimeout(() => setShowClientDropdown(false), 200)}
                      placeholder="Rechercher un client…"
                      className="h-10 w-full rounded-[var(--billing-radius)] border border-[var(--billing-border)] bg-[var(--billing-card)] py-2 pl-9 pr-3 text-[13px] shadow-sm outline-none transition focus:ring-2 focus:ring-[var(--billing-navy)]/10"
                    />
                  </div>
                  {showClientDropdown && clients.length > 0 && (
                    <ul className="absolute left-0 right-0 top-full z-20 mt-1 max-h-48 overflow-y-auto rounded-lg border border-[var(--billing-border)] bg-white shadow-lg">
                      {clients.map((c) => (
                        <li key={c.id}>
                          <button
                            type="button"
                            onMouseDown={() => {
                              setSelectedClient(c);
                              setClientQuery("");
                              setShowClientDropdown(false);
                            }}
                            className="flex w-full items-center gap-2 px-3 py-2.5 text-left text-[12px] transition hover:bg-[var(--billing-hover)]"
                          >
                            <User className="h-3.5 w-3.5 text-[var(--billing-text-muted)]" />
                            <span className="font-medium">{c.name}</span>
                            {c.ice && <span className="text-[var(--billing-text-muted)]">ICE: {c.ice}</span>}
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-[var(--billing-text-muted)]">
                  <CalendarDays className="mr-1 inline h-3 w-3" /> Émission
                </label>
                <input
                  type="date"
                  value={issueDate}
                  onChange={(e) => setIssueDate(e.target.value)}
                  className="h-10 w-full rounded-[var(--billing-radius)] border border-[var(--billing-border)] bg-[var(--billing-card)] px-3 text-[12px]"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-[var(--billing-text-muted)]">
                  Délai (jours)
                </label>
                <input
                  type="number"
                  min={0}
                  value={paymentTerms}
                  onChange={(e) => setPaymentTerms(Number(e.target.value))}
                  className="h-10 w-full rounded-[var(--billing-radius)] border border-[var(--billing-border)] bg-[var(--billing-card)] px-3 text-[12px]"
                />
              </div>
            </div>
          </div>

          {/* Article catalog */}
          <div className="rounded-xl border border-[var(--billing-border)] bg-[var(--billing-bg)]/80 p-4 shadow-inner">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--billing-text-muted)]">
              Catalogue articles
            </p>
            <div className="relative mt-2">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--billing-text-muted)]" />
              <input
                value={productQuery}
                onChange={(e) => setProductQuery(e.target.value)}
                placeholder="Rechercher un produit ou service…"
                className="h-10 w-full rounded-[var(--billing-radius)] border border-[var(--billing-border)] bg-[var(--billing-card)] py-2 pl-10 pr-3 text-[13px] shadow-sm outline-none transition focus:ring-2 focus:ring-[var(--billing-navy)]/10"
              />
            </div>
            {catalogHits.length > 0 && (
              <ul className="mt-2 max-h-40 space-y-1 overflow-y-auto executive-scroll">
                {catalogHits.map((a) => (
                  <li key={a.id}>
                    <button
                      type="button"
                      onClick={() => addFromArticle(a)}
                      className="flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left text-[12px] transition hover:bg-[var(--billing-card)] hover:shadow-sm"
                    >
                      <span className="font-medium text-[var(--billing-text)]">{a.name}</span>
                      <span className="tabular-nums text-[var(--billing-text-muted)]">
                        {a.sellingPrice.toLocaleString("fr-MA")} · TVA {a.vatRate}%
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Invoice lines */}
          <div className="flex items-center justify-between border-b border-[var(--billing-border)] pb-2">
            <h2 className="text-[15px] font-semibold tracking-tight text-[var(--billing-text)]">Lignes de facturation</h2>
            <BillingButton variant="ghost" size="sm" onClick={() => setLines((p) => [...p, newLine()])}>
              <Plus className="h-3.5 w-3.5" /> Ligne
            </BillingButton>
          </div>

          <div className="space-y-3">
            {lines.map((line, idx) => (
              <motion.div
                key={line.id}
                layout
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                className="grid gap-2 rounded-xl border border-[var(--billing-border)] bg-white/60 p-3 shadow-sm backdrop-blur-sm sm:grid-cols-12"
              >
                <input
                  value={line.description}
                  onChange={(e) => updateLine(line.id, { description: e.target.value })}
                  placeholder="Description"
                  className="sm:col-span-5 h-9 rounded-lg border border-[var(--billing-border)] bg-[var(--billing-card)] px-2 text-[12px] transition focus:ring-2 focus:ring-[var(--billing-navy)]/8"
                />
                <input
                  type="number"
                  min={0}
                  value={line.quantity}
                  onChange={(e) => updateLine(line.id, { quantity: Number(e.target.value) })}
                  className="sm:col-span-2 h-9 rounded-lg border border-[var(--billing-border)] bg-[var(--billing-card)] px-2 text-[12px] tabular-nums"
                  aria-label="Quantité"
                />
                <input
                  type="number"
                  min={0}
                  value={line.unitPrice}
                  onChange={(e) => updateLine(line.id, { unitPrice: Number(e.target.value) })}
                  className="sm:col-span-2 h-9 rounded-lg border border-[var(--billing-border)] bg-[var(--billing-card)] px-2 text-[12px] tabular-nums"
                  aria-label="Prix unitaire HT"
                />
                <select
                  value={line.vatRate}
                  onChange={(e) => updateLine(line.id, { vatRate: Number(e.target.value) })}
                  className="sm:col-span-2 h-9 rounded-lg border border-[var(--billing-border)] bg-[var(--billing-card)] px-2 text-[12px]"
                >
                  {VAT_RATES_MA.map((r) => (
                    <option key={r} value={r}>
                      TVA {r}%
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => lines.length > 1 && setLines((p) => p.filter((l) => l.id !== line.id))}
                  className="sm:col-span-1 flex h-9 items-center justify-center rounded-lg text-red-500 transition hover:bg-red-50"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
                <p className="sm:col-span-12 text-right text-[11px] font-medium tabular-nums text-[var(--billing-text-muted)]">
                  TTC ligne : {lineTotals[idx]?.amountTtc.toLocaleString("fr-MA")} MAD
                </p>
              </motion.div>
            ))}
          </div>

          <InvoiceSendSection draft={sendDraft} onChange={setSendDraft} />

          <div className="grid gap-4 sm:grid-cols-2">
            <BillingInput
              label="Remise %"
              type="number"
              min={0}
              max={100}
              value={discountPct}
              onChange={(e) => setDiscountPct(Number(e.target.value))}
              hint="Pourcentage appliqué sur le total HT"
            />
            <div>
              <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-[var(--billing-text-muted)]">
                Notes / conditions
              </label>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={2}
                placeholder="Conditions de paiement, remarques…"
                className="w-full rounded-[var(--billing-radius)] border border-[var(--billing-border)] bg-[var(--billing-card)] px-3 py-2 text-[12px] shadow-sm outline-none transition focus:ring-2 focus:ring-[var(--billing-navy)]/10"
              />
            </div>
          </div>
        </motion.div>

        {/* Preview panel */}
        <motion.div
          initial={{ opacity: 0, x: 8 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.4, delay: 0.08 }}
          className="h-fit space-y-4 xl:sticky xl:top-28"
        >
          <div className="overflow-hidden rounded-[var(--billing-radius-lg)] border border-[var(--billing-border)] shadow-[var(--billing-shadow-lg)]">
            <div className="bg-[var(--billing-navy)] px-5 py-3">
              <p className="text-[10px] font-semibold uppercase tracking-widest text-white/55">Aperçu facture</p>
            </div>
            <div className="bg-white p-6">
              <div className="flex items-start justify-between gap-4 border-b border-[var(--billing-border)] pb-4">
                <div>
                  <p className="text-[10px] font-semibold uppercase text-[var(--billing-text-muted)]">Client</p>
                  <p className="mt-1 text-[14px] font-semibold text-[var(--billing-text)]">
                    {selectedClient?.name || "—"}
                  </p>
                  {selectedClient?.ice && (
                    <p className="text-[11px] text-[var(--billing-text-muted)]">ICE: {selectedClient.ice}</p>
                  )}
                </div>
                <div className="text-right">
                  <p className="text-[10px] font-semibold uppercase text-[var(--billing-text-muted)]">Date</p>
                  <p className="mt-1 text-[12px] text-[var(--billing-text)]">{issueDate}</p>
                  <p className="text-[10px] text-[var(--billing-text-muted)]">Éch. {dueDate}</p>
                </div>
              </div>
              <table className="mt-4 w-full text-[11px]">
                <thead>
                  <tr className="border-b border-[var(--billing-border)] text-[var(--billing-text-muted)]">
                    <th className="pb-2 text-left font-semibold">Désignation</th>
                    <th className="pb-2 text-right font-semibold">Qté</th>
                    <th className="pb-2 text-right font-semibold">P.U. HT</th>
                    <th className="pb-2 text-right font-semibold">TVA</th>
                    <th className="pb-2 text-right font-semibold">Total HT</th>
                  </tr>
                </thead>
                <tbody>
                  {lines
                    .filter((l) => l.description)
                    .map((l) => (
                      <tr key={l.id} className="border-b border-[var(--billing-border)]/60">
                        <td className="py-2 pr-2 text-[var(--billing-text)]">{l.description}</td>
                        <td className="py-2 text-right tabular-nums">{l.quantity}</td>
                        <td className="py-2 text-right tabular-nums">{l.unitPrice.toLocaleString("fr-MA")}</td>
                        <td className="py-2 text-right tabular-nums">{l.vatRate}%</td>
                        <td className="py-2 text-right tabular-nums">
                          {(l.quantity * l.unitPrice).toLocaleString("fr-MA")}
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
              <div className="mt-5 space-y-2 rounded-lg bg-[var(--billing-bg)] p-4 text-[13px]">
                <div className="flex justify-between text-[var(--billing-text-muted)]">
                  <span>Total HT</span>
                  <span className="tabular-nums font-medium text-[var(--billing-text)]">
                    {docTotals.subtotal.toLocaleString("fr-MA")} MAD
                  </span>
                </div>
                {discountPct > 0 && (
                  <div className="flex justify-between text-[var(--billing-text-muted)]">
                    <span>Remise ({discountPct}%)</span>
                    <span className="tabular-nums font-medium text-red-600">
                      -{Math.round(docTotals.subtotal * discountPct / 100).toLocaleString("fr-MA")} MAD
                    </span>
                  </div>
                )}
                <div className="flex justify-between text-[var(--billing-text-muted)]">
                  <span>TVA</span>
                  <span className="tabular-nums font-medium text-[var(--billing-text)]">
                    {docTotals.vatAmount.toLocaleString("fr-MA")} MAD
                  </span>
                </div>
                <div className="flex justify-between border-t border-[var(--billing-border)] pt-2">
                  <span className="font-semibold text-[var(--billing-navy)]">Total TTC</span>
                  <span className="text-[20px] font-semibold tabular-nums text-[var(--billing-navy)]">
                    <AnimatedNumber value={docTotals.total} format={(n) => n.toLocaleString("fr-MA")} /> MAD
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="grid gap-2">
            <BillingButton className="w-full" size="lg" loading={saving} disabled={!connected || saved} onClick={() => save(true, "list")}>
              Enregistrer brouillon
            </BillingButton>
            <BillingButton
              variant="secondary"
              className="w-full"
              size="lg"
              loading={saving}
              disabled={!connected || saved}
              onClick={() => save(true, "preview")}
            >
              Enregistrer & prévisualiser
            </BillingButton>
            <BillingButton
              variant="secondary"
              className="w-full"
              size="lg"
              loading={saving}
              disabled={!connected || saved}
              onClick={() => save(false, "preview")}
            >
              Enregistrer & envoyer
            </BillingButton>
          </div>

          {!connected && (
            <p className="rounded-lg bg-amber-50 px-3 py-2 text-center text-[11px] text-amber-800 ring-1 ring-amber-200/80">
              Connexion Supabase requise pour enregistrer.
            </p>
          )}
        </motion.div>
      </div>
    </BillingPageContainer>
  );
}
