"use client";

import type { ClientSendPrefs } from "@/lib/billing/client-send-prefs";
import { DEFAULT_REMINDER_SCHEDULE } from "@/lib/invoices/types";

type Props = {
  prefs: ClientSendPrefs;
  onChange: (prefs: ClientSendPrefs) => void;
  defaultEmail?: string;
  validationError?: string | null;
};

const DELAY_OPTIONS = [7, 15, 30] as const;

export function ClientBillingSendPreferences({
  prefs,
  onChange,
  defaultEmail,
  validationError,
}: Props) {
  function update<K extends keyof ClientSendPrefs>(key: K, value: ClientSendPrefs[K]) {
    onChange({ ...prefs, [key]: value });
  }

  function toggleReminderStep(key: string, enabled: boolean) {
    const schedule = prefs.payment_reminder_schedule.map((s) =>
      s.key === key ? { ...s, enabled } : s
    );
    update("payment_reminder_schedule", schedule);
  }

  const needsEmail =
    prefs.invoice_send_mode === "automatic" || prefs.payment_reminder_mode === "automatic";

  return (
    <div className="rounded-xl border border-[var(--ccme-border)] bg-white p-5">
      <h3 className="text-[14px] font-semibold text-[var(--ccme-primary)]">
        Préférences de facturation et d&apos;envoi
      </h3>
      <p className="mt-1 mb-4 text-xs text-[var(--ccme-muted)]">
        Définissez le mode d&apos;envoi des factures, les rappels de paiement et l&apos;e-mail de
        facturation par défaut pour ce client.
      </p>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Méthode d'envoi des factures">
          <select
            value={prefs.invoice_send_mode}
            onChange={(e) =>
              update("invoice_send_mode", e.target.value as ClientSendPrefs["invoice_send_mode"])
            }
            className="w-full rounded-lg border border-[var(--ccme-border)] px-3 py-2 text-sm"
          >
            <option value="manual">Envoi manuel</option>
            <option value="automatic">Envoi automatique par e-mail</option>
            <option value="disabled">Aucun envoi automatique</option>
          </select>
        </Field>

        <Field label="Méthode de rappel de paiement">
          <select
            value={prefs.payment_reminder_mode}
            onChange={(e) =>
              update(
                "payment_reminder_mode",
                e.target.value as ClientSendPrefs["payment_reminder_mode"]
              )
            }
            className="w-full rounded-lg border border-[var(--ccme-border)] px-3 py-2 text-sm"
          >
            <option value="manual">Rappels manuels uniquement</option>
            <option value="automatic">Rappels automatiques</option>
            <option value="disabled">Aucun rappel</option>
          </select>
        </Field>

        <Field label="E-mail de facturation">
          <input
            type="email"
            value={prefs.billing_email}
            onChange={(e) => update("billing_email", e.target.value)}
            placeholder={defaultEmail || "facturation@client.ma"}
            className="w-full rounded-lg border border-[var(--ccme-border)] px-3 py-2 text-sm"
          />
        </Field>

        <Field label="E-mail en copie (CC)">
          <input
            type="email"
            value={prefs.billing_cc_email}
            onChange={(e) => update("billing_cc_email", e.target.value)}
            className="w-full rounded-lg border border-[var(--ccme-border)] px-3 py-2 text-sm"
          />
        </Field>

        <Field label="Canal préféré d'envoi">
          <select
            value={prefs.preferred_invoice_channel}
            onChange={(e) =>
              update(
                "preferred_invoice_channel",
                e.target.value as ClientSendPrefs["preferred_invoice_channel"]
              )
            }
            className="w-full rounded-lg border border-[var(--ccme-border)] px-3 py-2 text-sm"
          >
            <option value="email">E-mail</option>
            <option value="whatsapp_future">WhatsApp (bientôt)</option>
            <option value="email_and_whatsapp_future">E-mail + WhatsApp (bientôt)</option>
          </select>
        </Field>

        <Field label="Délai de paiement habituel (jours)">
          <select
            value={prefs.default_payment_delay_days}
            onChange={(e) => update("default_payment_delay_days", Number(e.target.value))}
            className="w-full rounded-lg border border-[var(--ccme-border)] px-3 py-2 text-sm"
          >
            {DELAY_OPTIONS.map((d) => (
              <option key={d} value={d}>
                {d} jours
              </option>
            ))}
            <option value={45}>45 jours (personnalisé)</option>
            <option value={60}>60 jours (personnalisé)</option>
          </select>
        </Field>

        <div className="sm:col-span-2 flex items-center gap-2">
          <input
            id="allow-auto-reminders"
            type="checkbox"
            checked={prefs.allow_automatic_payment_reminders}
            onChange={(e) => update("allow_automatic_payment_reminders", e.target.checked)}
            className="rounded"
          />
          <label htmlFor="allow-auto-reminders" className="text-sm">
            Autoriser les rappels automatiques
          </label>
        </div>
      </div>

      {prefs.payment_reminder_mode === "automatic" && (
        <div className="mt-4 rounded-lg border border-slate-100 bg-slate-50 p-4">
          <p className="mb-2 text-xs font-semibold text-slate-600">Planning des rappels automatiques</p>
          <ul className="space-y-2">
            {(prefs.payment_reminder_schedule.length
              ? prefs.payment_reminder_schedule
              : DEFAULT_REMINDER_SCHEDULE
            ).map((step) => (
              <li key={step.key} className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={step.enabled}
                  onChange={(e) => toggleReminderStep(step.key, e.target.checked)}
                />
                {step.label}
              </li>
            ))}
          </ul>
        </div>
      )}

      {(validationError || (needsEmail && !prefs.billing_email.trim())) && (
        <p className="mt-3 text-sm text-red-600">
          {validationError ||
            "Veuillez renseigner un e-mail de facturation pour activer l'envoi automatique."}
        </p>
      )}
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
