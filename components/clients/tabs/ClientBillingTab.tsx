"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ClientBillingSendPreferences } from "@/components/clients/ClientBillingSendPreferences";
import {
  clientSendPrefsFromRow,
  clientSendPrefsPayload,
  validateClientSendPrefs,
  type ClientSendPrefs,
} from "@/lib/billing/client-send-prefs";

interface Props {
  clientId: number;
  settings: Record<string, unknown> | null;
  clientEmail?: string;
}

export function ClientBillingTab({ clientId, settings, clientEmail }: Props) {
  const router = useRouter();
  const [form, setForm] = useState({
    monthly_fee_ht: Number(settings?.monthly_fee_ht ?? 0),
    billing_frequency: String(settings?.billing_frequency || "monthly"),
    vat_rate: Number(settings?.vat_rate ?? 20),
    apply_vat: settings?.apply_vat !== false,
    invoice_generation_day: Number(settings?.invoice_generation_day ?? 1),
    payment_terms_days: Number(settings?.payment_terms_days ?? 30),
    billing_start_date: String(settings?.billing_start_date || ""),
    billing_end_date: String(settings?.billing_end_date || ""),
    billing_status: String(settings?.billing_status || "active"),
    annual_balance_sheet_fee_ht: Number(settings?.annual_balance_sheet_fee_ht ?? 0),
    annual_pv_fee_ht: Number(settings?.annual_pv_fee_ht ?? 0),
    annual_tax_package_fee_ht: Number(settings?.annual_tax_package_fee_ht ?? 0),
    annual_legal_followup_fee_ht: Number(settings?.annual_legal_followup_fee_ht ?? 0),
    annual_other_fee_ht: Number(settings?.annual_other_fee_ht ?? 0),
    annual_other_fee_description: String(settings?.annual_other_fee_description || ""),
    default_payment_method: String(settings?.default_payment_method || "bank_transfer"),
    notes: String(settings?.notes || ""),
  });
  const [sendPrefs, setSendPrefs] = useState<ClientSendPrefs>(clientSendPrefsFromRow(null));
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    fetch(`/api/admin/billing/clients?id=${clientId}`)
      .then((r) => r.json())
      .then((d) => {
        if (d.ok && d.client) {
          setSendPrefs(clientSendPrefsFromRow(d.client as Record<string, unknown>));
        }
      })
      .catch(() => {});
  }, [clientId]);

  async function handleSave() {
    const validationError = validateClientSendPrefs(sendPrefs);
    if (validationError) {
      setMsg(validationError);
      return;
    }

    setSaving(true);
    setMsg("");
    try {
      const [settingsRes, clientRes] = await Promise.all([
        fetch("/api/admin/billing/clients/billing-settings", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ client_id: clientId, ...form }),
        }),
        fetch("/api/admin/billing/clients", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: clientId, ...clientSendPrefsPayload(sendPrefs) }),
        }),
      ]);
      const settingsData = await settingsRes.json();
      const clientData = await clientRes.json();
      if (settingsData.ok && clientData.ok) {
        setMsg("Configuration sauvegardée");
        router.refresh();
      } else {
        setMsg("Erreur: " + (settingsData.error || clientData.error || "inconnue"));
      }
    } finally {
      setSaving(false);
    }
  }

  function updateField(key: string, value: unknown) {
    setForm({ ...form, [key]: value });
  }

  return (
    <div className="space-y-6">
      <ClientBillingSendPreferences
        prefs={sendPrefs}
        defaultEmail={clientEmail}
        onChange={setSendPrefs}
      />

      <div className="rounded-xl border border-[var(--ccme-border)] bg-white p-5">
        <h3 className="mb-4 text-sm font-semibold">Honoraires mensuels & fréquence</h3>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs text-[var(--ccme-muted)]">Honoraires mensuels HT (MAD)</label>
            <input
              type="number"
              value={form.monthly_fee_ht}
              onChange={(e) => updateField("monthly_fee_ht", Number(e.target.value))}
              className="w-full rounded-lg border border-[var(--ccme-border)] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-[var(--ccme-muted)]">Fréquence de facturation</label>
            <select
              value={form.billing_frequency}
              onChange={(e) => updateField("billing_frequency", e.target.value)}
              className="w-full rounded-lg border border-[var(--ccme-border)] px-3 py-2 text-sm"
            >
              <option value="monthly">Mensuelle</option>
              <option value="quarterly">Trimestrielle</option>
              <option value="annual">Annuelle</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs text-[var(--ccme-muted)]">Statut facturation</label>
            <select
              value={form.billing_status}
              onChange={(e) => updateField("billing_status", e.target.value)}
              className="w-full rounded-lg border border-[var(--ccme-border)] px-3 py-2 text-sm"
            >
              <option value="active">Active</option>
              <option value="paused">En pause</option>
              <option value="stopped">Arrêtée</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs text-[var(--ccme-muted)]">Taux TVA (%)</label>
            <input
              type="number"
              value={form.vat_rate}
              onChange={(e) => updateField("vat_rate", Number(e.target.value))}
              className="w-full rounded-lg border border-[var(--ccme-border)] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-[var(--ccme-muted)]">Délai de paiement (jours)</label>
            <input
              type="number"
              value={form.payment_terms_days}
              onChange={(e) => updateField("payment_terms_days", Number(e.target.value))}
              className="w-full rounded-lg border border-[var(--ccme-border)] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-[var(--ccme-muted)]">Moyen de paiement par défaut</label>
            <select
              value={form.default_payment_method}
              onChange={(e) => updateField("default_payment_method", e.target.value)}
              className="w-full rounded-lg border border-[var(--ccme-border)] px-3 py-2 text-sm"
            >
              <option value="bank_transfer">Virement bancaire</option>
              <option value="cheque">Chèque</option>
              <option value="cash">Espèces</option>
              <option value="card">Carte</option>
            </select>
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-[var(--ccme-border)] bg-white p-5">
        <h3 className="mb-4 text-sm font-semibold">Honoraires annuels</h3>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs text-[var(--ccme-muted)]">Prime de bilan HT</label>
            <input
              type="number"
              value={form.annual_balance_sheet_fee_ht}
              onChange={(e) => updateField("annual_balance_sheet_fee_ht", Number(e.target.value))}
              className="w-full rounded-lg border border-[var(--ccme-border)] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-[var(--ccme-muted)]">Honoraires PV annuel HT</label>
            <input
              type="number"
              value={form.annual_pv_fee_ht}
              onChange={(e) => updateField("annual_pv_fee_ht", Number(e.target.value))}
              className="w-full rounded-lg border border-[var(--ccme-border)] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-[var(--ccme-muted)]">Liasse fiscale HT</label>
            <input
              type="number"
              value={form.annual_tax_package_fee_ht}
              onChange={(e) => updateField("annual_tax_package_fee_ht", Number(e.target.value))}
              className="w-full rounded-lg border border-[var(--ccme-border)] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-[var(--ccme-muted)]">Suivi juridique annuel HT</label>
            <input
              type="number"
              value={form.annual_legal_followup_fee_ht}
              onChange={(e) => updateField("annual_legal_followup_fee_ht", Number(e.target.value))}
              className="w-full rounded-lg border border-[var(--ccme-border)] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-[var(--ccme-muted)]">Autres honoraires annuels HT</label>
            <input
              type="number"
              value={form.annual_other_fee_ht}
              onChange={(e) => updateField("annual_other_fee_ht", Number(e.target.value))}
              className="w-full rounded-lg border border-[var(--ccme-border)] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-[var(--ccme-muted)]">Description autres honoraires</label>
            <input
              value={form.annual_other_fee_description}
              onChange={(e) => updateField("annual_other_fee_description", e.target.value)}
              className="w-full rounded-lg border border-[var(--ccme-border)] px-3 py-2 text-sm"
            />
          </div>
        </div>
      </div>

      <div className="flex items-center gap-4">
        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className="rounded-lg bg-[var(--ccme-primary)] px-6 py-2.5 text-sm font-medium text-white hover:opacity-90 disabled:opacity-50"
        >
          {saving ? "Enregistrement..." : "Enregistrer la configuration"}
        </button>
        {msg && (
          <span className={`text-sm ${msg.startsWith("Erreur") || msg.includes("Veuillez") ? "text-red-600" : "text-green-600"}`}>
            {msg}
          </span>
        )}
      </div>
    </div>
  );
}
