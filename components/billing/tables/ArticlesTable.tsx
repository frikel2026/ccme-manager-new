"use client";

import { useState } from "react";
import { BillingDataTable, BillingRowActions } from "@/components/billing/BillingDataTable";
import { BillingButton } from "@/components/billing/ui/BillingButton";
import { BillingModal } from "@/components/billing/ui/BillingModal";
import { billingApi, useBillingRefresh } from "@/lib/billing/client-api";
import type { BillingArticle } from "@/lib/billing/types";
import { VAT_RATES_MA } from "@/lib/billing/types";

type Props = { articles: BillingArticle[]; connected?: boolean };

export function ArticlesTable({ articles, connected }: Props) {
  const refresh = useBillingRefresh();
  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: "",
    description: "",
    article_type: "service",
    unit: "u",
    selling_price: "",
    purchase_price: "",
    vat_rate: "20",
  });

  async function handleSave() {
    if (!connected || !form.name) return;
    setSaving(true);
    await billingApi("/api/admin/billing/articles", {
      method: "POST",
      body: JSON.stringify({
        name: form.name,
        description: form.description || null,
        article_type: form.article_type,
        unit: form.unit,
        selling_price: Number(form.selling_price) || 0,
        purchase_price: Number(form.purchase_price) || 0,
        vat_rate: Number(form.vat_rate),
      }),
    });
    setSaving(false);
    setShowModal(false);
    setForm({ name: "", description: "", article_type: "service", unit: "u", selling_price: "", purchase_price: "", vat_rate: "20" });
    refresh();
  }

  async function deactivate(id: string) {
    if (!connected) return;
    await billingApi(`/api/admin/billing/articles?id=${id}`, { method: "DELETE" });
    refresh();
  }

  return (
    <>
      <BillingDataTable
        data={articles}
        searchFields={["name", "articleType", "unit", "sellingPrice", "vatRate"]}
        emptyTitle="Catalogue vide"
        emptyDescription="Ajoutez vos prestations et produits pour accélérer la facturation."
        emptyActionLabel={connected ? "Ajouter un article" : undefined}
        onEmptyAction={connected ? () => setShowModal(true) : undefined}
        actions={
          <BillingButton disabled={!connected} onClick={() => setShowModal(true)}>
            + Article / service
          </BillingButton>
        }
        columns={[
          { key: "name", header: "Désignation", sortValue: (a) => a.name, render: (a) => <span className="font-semibold">{a.name}</span> },
          { key: "type", header: "Type", render: (a) => (a.articleType === "product" ? "Produit" : "Service") },
          { key: "unit", header: "Unité", render: (a) => a.unit },
          { key: "price", header: "Prix HT", sortValue: (a) => a.sellingPrice, render: (a) => <span className="tabular-nums">{a.sellingPrice.toLocaleString("fr-MA")} MAD</span> },
          { key: "vat", header: "TVA", render: (a) => `${a.vatRate}%` },
          { key: "stock", header: "Stock", sortValue: (a) => a.stockQuantity, render: (a) => (a.articleType === "product" ? String(a.stockQuantity) : "—") },
          {
            key: "actions",
            header: "",
            render: (a) => (
              <BillingRowActions>
                <button
                  type="button"
                  className="block w-full px-3 py-2 text-left text-[12px] text-red-600 hover:bg-red-50"
                  disabled={!connected}
                  onClick={() => deactivate(a.id)}
                >
                  Désactiver
                </button>
              </BillingRowActions>
            ),
          },
        ]}
      />

      <BillingModal open={showModal} title="Nouvel article / service" onClose={() => setShowModal(false)}>
          <div className="space-y-4">
            <div>
              <label className="mb-1 block text-[11px] font-semibold uppercase text-[var(--billing-text-muted)]">Désignation</label>
              <input
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                placeholder="Nom de l'article ou service"
                className="h-10 w-full rounded-lg border border-[var(--billing-border)] bg-white px-3 text-[13px]"
                autoFocus
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold uppercase text-[var(--billing-text-muted)]">Description</label>
              <input
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                placeholder="Description optionnelle"
                className="h-10 w-full rounded-lg border border-[var(--billing-border)] bg-white px-3 text-[13px]"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-[11px] font-semibold uppercase text-[var(--billing-text-muted)]">Type</label>
                <select
                  value={form.article_type}
                  onChange={(e) => setForm((f) => ({ ...f, article_type: e.target.value }))}
                  className="h-10 w-full rounded-lg border border-[var(--billing-border)] bg-white px-3 text-[13px]"
                >
                  <option value="service">Service</option>
                  <option value="product">Produit</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold uppercase text-[var(--billing-text-muted)]">Unité</label>
                <select
                  value={form.unit}
                  onChange={(e) => setForm((f) => ({ ...f, unit: e.target.value }))}
                  className="h-10 w-full rounded-lg border border-[var(--billing-border)] bg-white px-3 text-[13px]"
                >
                  <option value="u">Unité</option>
                  <option value="h">Heure</option>
                  <option value="j">Jour</option>
                  <option value="kg">Kg</option>
                  <option value="m">Mètre</option>
                  <option value="forfait">Forfait</option>
                </select>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="mb-1 block text-[11px] font-semibold uppercase text-[var(--billing-text-muted)]">Prix vente HT</label>
                <input
                  type="number"
                  min={0}
                  step={0.01}
                  value={form.selling_price}
                  onChange={(e) => setForm((f) => ({ ...f, selling_price: e.target.value }))}
                  className="h-10 w-full rounded-lg border border-[var(--billing-border)] bg-white px-3 text-[13px] tabular-nums"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold uppercase text-[var(--billing-text-muted)]">Prix achat HT</label>
                <input
                  type="number"
                  min={0}
                  step={0.01}
                  value={form.purchase_price}
                  onChange={(e) => setForm((f) => ({ ...f, purchase_price: e.target.value }))}
                  className="h-10 w-full rounded-lg border border-[var(--billing-border)] bg-white px-3 text-[13px] tabular-nums"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold uppercase text-[var(--billing-text-muted)]">TVA %</label>
                <select
                  value={form.vat_rate}
                  onChange={(e) => setForm((f) => ({ ...f, vat_rate: e.target.value }))}
                  className="h-10 w-full rounded-lg border border-[var(--billing-border)] bg-white px-3 text-[13px]"
                >
                  {VAT_RATES_MA.map((r) => (
                    <option key={r} value={r}>{r}%</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <BillingButton variant="secondary" onClick={() => setShowModal(false)}>Annuler</BillingButton>
              <BillingButton loading={saving} disabled={!form.name} onClick={handleSave}>Enregistrer</BillingButton>
            </div>
          </div>
      </BillingModal>
    </>
  );
}
