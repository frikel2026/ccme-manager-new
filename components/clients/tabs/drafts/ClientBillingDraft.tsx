"use client";

import { ClientBillingSendPreferences } from "@/components/clients/ClientBillingSendPreferences";
import { validateClientSendPrefs } from "@/lib/billing/client-send-prefs";
import type { BillingDraft } from "./index";

type Props = {
  draft: BillingDraft;
  onChange: (draft: BillingDraft) => void;
  defaultEmail?: string;
};

export function ClientBillingDraft({ draft, onChange, defaultEmail }: Props) {
  function update<K extends keyof BillingDraft>(key: K, value: BillingDraft[K]) {
    onChange({ ...draft, [key]: value });
  }

  const sendPrefs = {
    invoice_send_mode: draft.invoice_send_mode,
    payment_reminder_mode: draft.payment_reminder_mode,
    billing_email: draft.billing_email,
    billing_cc_email: draft.billing_cc_email,
    preferred_invoice_channel: draft.preferred_invoice_channel,
    default_payment_delay_days: draft.default_payment_delay_days,
    allow_automatic_payment_reminders: draft.allow_automatic_payment_reminders,
    payment_reminder_schedule: draft.payment_reminder_schedule,
  };

  const validationError = validateClientSendPrefs(sendPrefs);

  return (
    <div className="space-y-5">
      <ClientBillingSendPreferences
        prefs={sendPrefs}
        defaultEmail={defaultEmail}
        validationError={validationError}
        onChange={(prefs) => onChange({ ...draft, ...prefs })}
      />
      <div className="rounded-xl border border-[var(--ccme-border)] bg-white p-5">
        <h3 className="mb-4 text-[14px] font-semibold text-[var(--ccme-primary)]">Honoraires mensuels & fréquence</h3>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Field label="Honoraires mensuels HT (MAD)">
            <input
              type="number"
              value={draft.monthly_fee_ht}
              onChange={(e) => update("monthly_fee_ht", Number(e.target.value))}
              className="w-full rounded-lg border border-[var(--ccme-border)] px-3 py-2 text-sm"
            />
          </Field>
          <Field label="Fréquence de facturation">
            <select
              value={draft.billing_frequency}
              onChange={(e) => update("billing_frequency", e.target.value as BillingDraft["billing_frequency"])}
              className="w-full rounded-lg border border-[var(--ccme-border)] px-3 py-2 text-sm"
            >
              <option value="monthly">Mensuelle</option>
              <option value="quarterly">Trimestrielle</option>
              <option value="annual">Annuelle</option>
            </select>
          </Field>
          <Field label="Statut facturation">
            <select
              value={draft.billing_status}
              onChange={(e) => update("billing_status", e.target.value as BillingDraft["billing_status"])}
              className="w-full rounded-lg border border-[var(--ccme-border)] px-3 py-2 text-sm"
            >
              <option value="active">Active</option>
              <option value="paused">En pause</option>
              <option value="stopped">Arrêtée</option>
            </select>
          </Field>
          <Field label="Taux TVA (%)">
            <input
              type="number"
              value={draft.vat_rate}
              onChange={(e) => update("vat_rate", Number(e.target.value))}
              className="w-full rounded-lg border border-[var(--ccme-border)] px-3 py-2 text-sm"
            />
          </Field>
          <Field label="Délai de paiement (jours)">
            <input
              type="number"
              value={draft.payment_terms_days}
              onChange={(e) => update("payment_terms_days", Number(e.target.value))}
              className="w-full rounded-lg border border-[var(--ccme-border)] px-3 py-2 text-sm"
            />
          </Field>
          <Field label="Moyen de paiement par défaut">
            <select
              value={draft.default_payment_method}
              onChange={(e) => update("default_payment_method", e.target.value as BillingDraft["default_payment_method"])}
              className="w-full rounded-lg border border-[var(--ccme-border)] px-3 py-2 text-sm"
            >
              <option value="bank_transfer">Virement bancaire</option>
              <option value="cheque">Chèque</option>
              <option value="cash">Espèces</option>
              <option value="card">Carte</option>
            </select>
          </Field>
          <Field label="Date début facturation">
            <input
              type="date"
              value={draft.billing_start_date}
              onChange={(e) => update("billing_start_date", e.target.value)}
              className="w-full rounded-lg border border-[var(--ccme-border)] px-3 py-2 text-sm"
            />
          </Field>
        </div>
      </div>

      <div className="rounded-xl border border-[var(--ccme-border)] bg-white p-5">
        <h3 className="mb-4 text-[14px] font-semibold text-[var(--ccme-primary)]">Honoraires annuels</h3>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Field label="Prime de bilan HT">
            <input
              type="number"
              value={draft.annual_balance_sheet_fee_ht}
              onChange={(e) => update("annual_balance_sheet_fee_ht", Number(e.target.value))}
              className="w-full rounded-lg border border-[var(--ccme-border)] px-3 py-2 text-sm"
            />
          </Field>
          <Field label="Honoraires PV annuel HT">
            <input
              type="number"
              value={draft.annual_pv_fee_ht}
              onChange={(e) => update("annual_pv_fee_ht", Number(e.target.value))}
              className="w-full rounded-lg border border-[var(--ccme-border)] px-3 py-2 text-sm"
            />
          </Field>
          <Field label="Liasse fiscale HT">
            <input
              type="number"
              value={draft.annual_tax_package_fee_ht}
              onChange={(e) => update("annual_tax_package_fee_ht", Number(e.target.value))}
              className="w-full rounded-lg border border-[var(--ccme-border)] px-3 py-2 text-sm"
            />
          </Field>
          <Field label="Suivi juridique annuel HT">
            <input
              type="number"
              value={draft.annual_legal_followup_fee_ht}
              onChange={(e) => update("annual_legal_followup_fee_ht", Number(e.target.value))}
              className="w-full rounded-lg border border-[var(--ccme-border)] px-3 py-2 text-sm"
            />
          </Field>
          <Field label="Autres honoraires annuels HT">
            <input
              type="number"
              value={draft.annual_other_fee_ht}
              onChange={(e) => update("annual_other_fee_ht", Number(e.target.value))}
              className="w-full rounded-lg border border-[var(--ccme-border)] px-3 py-2 text-sm"
            />
          </Field>
          <Field label="Description autres honoraires">
            <input
              value={draft.annual_other_fee_description}
              onChange={(e) => update("annual_other_fee_description", e.target.value)}
              className="w-full rounded-lg border border-[var(--ccme-border)] px-3 py-2 text-sm"
            />
          </Field>
        </div>
      </div>

      <div className="rounded-lg border border-blue-100 bg-blue-50 p-4 text-xs text-blue-800">
        <strong>Récapitulatif facturation :</strong>
        <ul className="mt-2 list-inside list-disc space-y-1">
          <li>Mensuel : {draft.monthly_fee_ht.toLocaleString()} MAD HT / mois</li>
          <li>Trimestriel : {(draft.monthly_fee_ht * 3).toLocaleString()} MAD HT / trimestre</li>
          <li>Annuel : {(draft.monthly_fee_ht * 12).toLocaleString()} MAD HT / an</li>
        </ul>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="mb-1 block text-xs text-[var(--ccme-muted)]">{label}</label>
      {children}
    </div>
  );
}
