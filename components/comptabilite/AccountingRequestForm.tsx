"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const LEGAL_FORMS = [
  "SARL", "SARL AU", "SA", "SNC", "SCS", "GIE",
  "Auto-entrepreneur", "Personne physique (commerçant)",
];

const ACCOUNTING_REGIMES = [
  { value: "rni",           label: "Régime du Résultat Net Réel (RNR)" },
  { value: "rns",           label: "Régime du Résultat Net Simplifié (RNS)" },
  { value: "auto_entrepreneur", label: "Auto-entrepreneur" },
];

const VAT_REGIMES = [
  { value: "monthly",     label: "TVA mensuelle" },
  { value: "quarterly",   label: "TVA trimestrielle" },
  { value: "not_subject", label: "Non assujetti à la TVA" },
];

const SERVICES = [
  { value: "tenue_comptable",           label: "Tenue comptable" },
  { value: "revision_comptable",        label: "Révision comptable" },
  { value: "declaration_tva",           label: "Déclarations TVA" },
  { value: "declarations_fiscales",     label: "Déclarations fiscales (IS, IR…)" },
  { value: "paie_cnss",                 label: "Paie & CNSS" },
  { value: "etats_financiers",          label: "États financiers" },
  { value: "reporting_mensuel",         label: "Reporting mensuel" },
  { value: "conseil_fiscal",            label: "Conseil fiscal" },
  { value: "assistance_controle_fiscal","label": "Assistance lors d'un contrôle fiscal" },
];

type FormState = {
  company_name: string;
  legal_form: string;
  ice: string;
  identifiant_fiscal: string;
  rc_number: string;
  cnss_number: string;
  city: string;
  accounting_regime: string;
  vat_regime: string;
  payroll: string;
  number_of_employees: string;
  estimated_monthly_invoices: string;
  bank_accounts_count: string;
  requested_services: string[];
  contact_name: string;
  contact_email: string;
  contact_phone: string;
  notes: string;
};

const INITIAL: FormState = {
  company_name: "",
  legal_form: "",
  ice: "",
  identifiant_fiscal: "",
  rc_number: "",
  cnss_number: "",
  city: "",
  accounting_regime: "",
  vat_regime: "",
  payroll: "",
  number_of_employees: "",
  estimated_monthly_invoices: "",
  bank_accounts_count: "",
  requested_services: [],
  contact_name: "",
  contact_email: "",
  contact_phone: "",
  notes: "",
};

const inputCls =
  "mt-1 block w-full rounded-lg border border-[var(--ccme-border)] bg-white px-3 py-2 text-sm text-[var(--ccme-primary)] placeholder:text-[var(--ccme-muted)] focus:border-[var(--ccme-accent)] focus:outline-none";
const errCls =
  "mt-1 block w-full rounded-lg border border-red-400 bg-red-50 px-3 py-2 text-sm";

function Field({ label, req, error, children }: {
  label: string; req?: boolean; error?: string; children: React.ReactNode;
}) {
  return (
    <div>
      <label className="text-sm font-medium text-[var(--ccme-primary)]">
        {label}{req && <span className="ml-0.5 text-red-500">*</span>}
      </label>
      {children}
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  );
}

export function AccountingRequestForm() {
  const router = useRouter();
  const [form, setForm] = useState<FormState>(INITIAL);
  const [errors, setErrors] = useState<Partial<FormState>>({});
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const patch = (p: Partial<FormState>) => {
    setForm((f) => ({ ...f, ...p }));
    setErrors({});
  };

  const toggleService = (v: string) => {
    patch({
      requested_services: form.requested_services.includes(v)
        ? form.requested_services.filter((s) => s !== v)
        : [...form.requested_services, v],
    });
  };

  function validate(): boolean {
    const e: Partial<FormState> = {};
    if (!form.company_name.trim()) e.company_name = "Obligatoire.";
    if (!form.contact_name.trim()) e.contact_name = "Obligatoire.";
    if (!form.contact_email.trim() || !form.contact_email.includes("@"))
      e.contact_email = "Email valide requis.";
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function handleSubmit(ev: React.FormEvent) {
    ev.preventDefault();
    if (!validate()) return;
    setSubmitting(true);
    setServerError(null);

    try {
      const res = await fetch("/api/comptabilite/requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          payroll: form.payroll === "yes",
          number_of_employees: form.number_of_employees ? Number(form.number_of_employees) : null,
          estimated_monthly_invoices: form.estimated_monthly_invoices
            ? Number(form.estimated_monthly_invoices)
            : null,
          bank_accounts_count: form.bank_accounts_count
            ? Number(form.bank_accounts_count)
            : null,
        }),
      });

      const json = (await res.json()) as {
        ok?: boolean;
        id?: string;
        error?: string;
        warning?: string;
      };

      if (!res.ok || !json.ok) {
        throw new Error(json.error ?? "Erreur lors de l'envoi.");
      }

      router.push("/comptabilite-en-ligne/demande/confirmation");
    } catch (e) {
      setServerError(e instanceof Error ? e.message : "Erreur réseau.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      {/* Société */}
      <section className="rounded-xl border border-[var(--ccme-border)] bg-white p-6 shadow-sm">
        <h2 className="text-base font-semibold text-[var(--ccme-primary)]">
          Informations sur la société
        </h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <Field label="Dénomination sociale" req error={errors.company_name as string}>
            <input
              type="text"
              value={form.company_name}
              onChange={(e) => patch({ company_name: e.target.value })}
              className={errors.company_name ? errCls : inputCls}
              placeholder="SARL EXEMPLE"
            />
          </Field>
          <Field label="Forme juridique">
            <select
              value={form.legal_form}
              onChange={(e) => patch({ legal_form: e.target.value })}
              className={`${inputCls} cursor-pointer`}
            >
              <option value="">Sélectionnez</option>
              {LEGAL_FORMS.map((f) => (
                <option key={f} value={f}>{f}</option>
              ))}
            </select>
          </Field>
          <Field label="ICE">
            <input
              type="text"
              value={form.ice}
              onChange={(e) => patch({ ice: e.target.value })}
              className={inputCls}
              placeholder="000000000000000"
            />
          </Field>
          <Field label="Identifiant fiscal">
            <input
              type="text"
              value={form.identifiant_fiscal}
              onChange={(e) => patch({ identifiant_fiscal: e.target.value })}
              className={inputCls}
            />
          </Field>
          <Field label="N° RC">
            <input
              type="text"
              value={form.rc_number}
              onChange={(e) => patch({ rc_number: e.target.value })}
              className={inputCls}
            />
          </Field>
          <Field label="N° CNSS">
            <input
              type="text"
              value={form.cnss_number}
              onChange={(e) => patch({ cnss_number: e.target.value })}
              className={inputCls}
            />
          </Field>
          <Field label="Ville">
            <input
              type="text"
              value={form.city}
              onChange={(e) => patch({ city: e.target.value })}
              className={inputCls}
              placeholder="Casablanca"
            />
          </Field>
        </div>
      </section>

      {/* Régime & activité */}
      <section className="rounded-xl border border-[var(--ccme-border)] bg-white p-6 shadow-sm">
        <h2 className="text-base font-semibold text-[var(--ccme-primary)]">
          Régime comptable et fiscal
        </h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <Field label="Régime comptable">
            <select
              value={form.accounting_regime}
              onChange={(e) => patch({ accounting_regime: e.target.value })}
              className={`${inputCls} cursor-pointer`}
            >
              <option value="">Sélectionnez</option>
              {ACCOUNTING_REGIMES.map((r) => (
                <option key={r.value} value={r.value}>{r.label}</option>
              ))}
            </select>
          </Field>
          <Field label="Régime TVA">
            <select
              value={form.vat_regime}
              onChange={(e) => patch({ vat_regime: e.target.value })}
              className={`${inputCls} cursor-pointer`}
            >
              <option value="">Sélectionnez</option>
              {VAT_REGIMES.map((r) => (
                <option key={r.value} value={r.value}>{r.label}</option>
              ))}
            </select>
          </Field>
          <Field label="Gestion de la paie ?">
            <select
              value={form.payroll}
              onChange={(e) => patch({ payroll: e.target.value })}
              className={`${inputCls} cursor-pointer`}
            >
              <option value="">Sélectionnez</option>
              <option value="yes">Oui</option>
              <option value="no">Non</option>
            </select>
          </Field>
          <Field label="Nombre de salariés">
            <input
              type="number"
              min="0"
              value={form.number_of_employees}
              onChange={(e) => patch({ number_of_employees: e.target.value })}
              className={inputCls}
              placeholder="0"
            />
          </Field>
          <Field label="Volume de factures / mois (estimé)">
            <input
              type="number"
              min="0"
              value={form.estimated_monthly_invoices}
              onChange={(e) => patch({ estimated_monthly_invoices: e.target.value })}
              className={inputCls}
              placeholder="50"
            />
          </Field>
          <Field label="Nombre de comptes bancaires">
            <input
              type="number"
              min="0"
              value={form.bank_accounts_count}
              onChange={(e) => patch({ bank_accounts_count: e.target.value })}
              className={inputCls}
              placeholder="1"
            />
          </Field>
        </div>
      </section>

      {/* Services demandés */}
      <section className="rounded-xl border border-[var(--ccme-border)] bg-white p-6 shadow-sm">
        <h2 className="text-base font-semibold text-[var(--ccme-primary)]">
          Prestations souhaitées
        </h2>
        <p className="mt-1 text-sm text-[var(--ccme-muted)]">
          Cochez les services que vous souhaitez confier à CCME.
        </p>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2">
          {SERVICES.map((s) => (
            <li key={s.value}>
              <label className="flex cursor-pointer items-center gap-3 rounded-lg border border-[var(--ccme-border)] px-4 py-3 text-sm hover:bg-[var(--ccme-surface)]">
                <input
                  type="checkbox"
                  className="h-4 w-4"
                  checked={form.requested_services.includes(s.value)}
                  onChange={() => toggleService(s.value)}
                />
                <span className="text-[var(--ccme-primary)]">{s.label}</span>
              </label>
            </li>
          ))}
        </ul>
      </section>

      {/* Contact */}
      <section className="rounded-xl border border-[var(--ccme-border)] bg-white p-6 shadow-sm">
        <h2 className="text-base font-semibold text-[var(--ccme-primary)]">
          Vos coordonnées
        </h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <Field label="Nom et prénom" req error={errors.contact_name as string}>
            <input
              type="text"
              value={form.contact_name}
              onChange={(e) => patch({ contact_name: e.target.value })}
              className={errors.contact_name ? errCls : inputCls}
            />
          </Field>
          <Field label="Email" req error={errors.contact_email as string}>
            <input
              type="email"
              value={form.contact_email}
              onChange={(e) => patch({ contact_email: e.target.value })}
              className={errors.contact_email ? errCls : inputCls}
              placeholder="vous@exemple.ma"
            />
          </Field>
          <Field label="Téléphone">
            <input
              type="tel"
              value={form.contact_phone}
              onChange={(e) => patch({ contact_phone: e.target.value })}
              className={inputCls}
              placeholder="+212 6 XX XX XX XX"
            />
          </Field>
        </div>
        <div className="mt-4">
          <Field label="Informations complémentaires">
            <textarea
              rows={4}
              value={form.notes}
              onChange={(e) => patch({ notes: e.target.value })}
              className={`${inputCls} resize-y`}
              placeholder="Situation particulière, questions spécifiques…"
            />
          </Field>
        </div>
      </section>

      {/* Erreur serveur */}
      {serverError && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {serverError}
        </div>
      )}

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={submitting}
          className="inline-flex h-12 min-w-[200px] items-center justify-center rounded-lg bg-[var(--ccme-primary)] px-8 text-sm font-semibold text-white shadow hover:opacity-90 disabled:opacity-60"
        >
          {submitting ? "Envoi en cours…" : "Envoyer ma demande"}
        </button>
      </div>
    </form>
  );
}
