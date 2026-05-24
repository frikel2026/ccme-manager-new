"use client";

import type { ClientSendPrefs } from "@/lib/billing/client-send-prefs";
import { DEFAULT_REMINDER_SCHEDULE } from "@/lib/invoices/types";

export type InvoiceSendDraft = {
  send_mode: "manual" | "automatic" | "disabled";
  send_action: "save_only" | "send_later" | "send_now" | "auto_send";
  reminder_mode: "manual" | "automatic" | "disabled";
  email_to: string;
  email_cc: string;
  auto_send_at: string;
  reminders_enabled: boolean;
  reminder_schedule: ClientSendPrefs["payment_reminder_schedule"];
};

export const EMPTY_INVOICE_SEND_DRAFT: InvoiceSendDraft = {
  send_mode: "manual",
  send_action: "save_only",
  reminder_mode: "manual",
  email_to: "",
  email_cc: "",
  auto_send_at: "",
  reminders_enabled: false,
  reminder_schedule: DEFAULT_REMINDER_SCHEDULE,
};

type Props = {
  draft: InvoiceSendDraft;
  onChange: (draft: InvoiceSendDraft) => void;
};

export function InvoiceSendSection({ draft, onChange }: Props) {
  function update<K extends keyof InvoiceSendDraft>(key: K, value: InvoiceSendDraft[K]) {
    onChange({ ...draft, [key]: value });
  }

  return (
    <div className="rounded-xl border border-[var(--billing-border)] bg-[var(--billing-bg)]/50 p-4">
      <h3 className="mb-1 text-[13px] font-semibold text-[var(--billing-text)]">
        Mode d&apos;envoi et rappels
      </h3>
      <p className="mb-4 text-[11px] text-[var(--billing-text-muted)]">
        Reprend les préférences client ; modifiable pour cette facture.
      </p>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block text-[11px]">
          <span className="font-semibold text-[var(--billing-text-muted)]">Mode d&apos;envoi</span>
          <select
            value={draft.send_mode}
            onChange={(e) => update("send_mode", e.target.value as InvoiceSendDraft["send_mode"])}
            className="mt-1 h-9 w-full rounded-lg border border-[var(--billing-border)] px-2 text-[12px]"
          >
            <option value="manual">Envoi manuel</option>
            <option value="automatic">Envoi automatique</option>
            <option value="disabled">Aucun envoi</option>
          </select>
        </label>
        <label className="block text-[11px]">
          <span className="font-semibold text-[var(--billing-text-muted)]">Action après génération</span>
          <select
            value={draft.send_action}
            onChange={(e) =>
              update("send_action", e.target.value as InvoiceSendDraft["send_action"])
            }
            className="mt-1 h-9 w-full rounded-lg border border-[var(--billing-border)] px-2 text-[12px]"
          >
            <option value="save_only">Enregistrer seulement</option>
            <option value="send_later">Enregistrer et envoyer plus tard</option>
            <option value="send_now">Envoyer maintenant par e-mail</option>
            <option value="auto_send">Programmer l&apos;envoi automatique</option>
          </select>
        </label>
        <label className="block text-[11px]">
          <span className="font-semibold text-[var(--billing-text-muted)]">Mode de rappel</span>
          <select
            value={draft.reminder_mode}
            onChange={(e) =>
              update("reminder_mode", e.target.value as InvoiceSendDraft["reminder_mode"])
            }
            className="mt-1 h-9 w-full rounded-lg border border-[var(--billing-border)] px-2 text-[12px]"
          >
            <option value="manual">Rappels manuels</option>
            <option value="automatic">Rappels automatiques</option>
            <option value="disabled">Aucun rappel</option>
          </select>
        </label>
        <label className="block text-[11px]">
          <span className="font-semibold text-[var(--billing-text-muted)]">E-mail destinataire</span>
          <input
            type="email"
            value={draft.email_to}
            onChange={(e) => update("email_to", e.target.value)}
            className="mt-1 h-9 w-full rounded-lg border border-[var(--billing-border)] px-2 text-[12px]"
          />
        </label>
        <label className="block text-[11px]">
          <span className="font-semibold text-[var(--billing-text-muted)]">E-mail CC</span>
          <input
            type="email"
            value={draft.email_cc}
            onChange={(e) => update("email_cc", e.target.value)}
            className="mt-1 h-9 w-full rounded-lg border border-[var(--billing-border)] px-2 text-[12px]"
          />
        </label>
        {(draft.send_action === "auto_send" || draft.send_mode === "automatic") && (
          <label className="block text-[11px] sm:col-span-2">
            <span className="font-semibold text-[var(--billing-text-muted)]">
              Date d&apos;envoi automatique
            </span>
            <input
              type="datetime-local"
              value={draft.auto_send_at}
              onChange={(e) => update("auto_send_at", e.target.value)}
              className="mt-1 h-9 w-full rounded-lg border border-[var(--billing-border)] px-2 text-[12px]"
            />
          </label>
        )}
      </div>
    </div>
  );
}

export function applyClientPrefsToInvoiceSend(
  client: Record<string, unknown>
): InvoiceSendDraft {
  const sendMode = (client.invoice_send_mode as InvoiceSendDraft["send_mode"]) || "manual";
  return {
    send_mode: sendMode,
    send_action: sendMode === "automatic" ? "auto_send" : "save_only",
    reminder_mode: (client.payment_reminder_mode as InvoiceSendDraft["reminder_mode"]) || "manual",
    email_to: String(client.billing_email ?? client.email ?? ""),
    email_cc: String(client.billing_cc_email ?? ""),
    auto_send_at: "",
    reminders_enabled: Boolean(client.allow_automatic_payment_reminders),
    reminder_schedule: Array.isArray(client.payment_reminder_schedule)
      ? (client.payment_reminder_schedule as InvoiceSendDraft["reminder_schedule"])
      : DEFAULT_REMINDER_SCHEDULE,
  };
}
