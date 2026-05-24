"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ClientTabs } from "./ClientTabs";
import { ClientObligationsTab } from "./tabs/ClientObligationsTab";
import { ClientCredentialsDraft } from "./tabs/drafts/ClientCredentialsDraft";
import { ClientBillingDraft } from "./tabs/drafts/ClientBillingDraft";
import { ClientExtraFeesDraft } from "./tabs/drafts/ClientExtraFeesDraft";
import { ClientCrmDraft } from "./tabs/drafts/ClientCrmDraft";
import {
  type CredentialDraft,
  type ExtraFeeDraft,
  type BillingDraft,
  type CrmDraft,
  EMPTY_BILLING_DRAFT,
  EMPTY_CRM_DRAFT,
} from "./tabs/drafts";
import { ClientCredentialsTab } from "./tabs/ClientCredentialsTab";
import { ClientBillingTab } from "./tabs/ClientBillingTab";
import { ClientExtraFeesTab } from "./tabs/ClientExtraFeesTab";
import { Info } from "lucide-react";
import { type ClientTabId } from "@/lib/clients/tabs-config";

interface Props {
  mode: "create" | "edit";
  initialData?: Record<string, unknown>;
  clientId?: number;
}

export function ClientFormClient({ mode, initialData = {}, clientId }: Props) {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [saveStep, setSaveStep] = useState<string>("");
  const [error, setError] = useState("");
  const [tab, setTab] = useState<ClientTabId>("general");

  // === État du formulaire principal (informations client) ===
  const [form, setForm] = useState<Record<string, unknown>>({
    raison_sociale: initialData.raison_sociale || "",
    client_code: initialData.client_code || "",
    trade_name: initialData.trade_name || "",
    forme_juridique: initialData.forme_juridique || "",
    activite: initialData.activite || "",
    adresse: initialData.adresse || "",
    postal_code: initialData.postal_code || "",
    ville: initialData.ville || "",
    country: initialData.country || "Maroc",
    telephone: initialData.telephone || "",
    whatsapp: initialData.whatsapp || "",
    email: initialData.email || "",
    fax: initialData.fax || "",
    website: initialData.website || "",
    statut_client: initialData.statut_client || "Actif",
    notes: initialData.notes || "",
    is_individual: initialData.is_individual || false,
    // Legal
    ice: initialData.ice || "",
    if_fiscal: initialData.if_fiscal || "",
    rc: initialData.rc || "",
    rc_city: initialData.rc_city || "",
    tp: initialData.tp || "",
    cnss: initialData.cnss || "",
    anapec_number: initialData.anapec_number || "",
    incorporation_date: initialData.incorporation_date || "",
    fiscal_year_start: initialData.fiscal_year_start || "",
    fiscal_year_end: initialData.fiscal_year_end || "",
    // Fiscal regime
    regime_fiscal: initialData.regime_fiscal || "",
    regime_tva: initialData.regime_tva || "",
    periodicite_tva: initialData.periodicite_tva || "",
    income_tax_regime: initialData.income_tax_regime || "",
    corporate_tax_regime: initialData.corporate_tax_regime || "",
    balance_sheet_regime: initialData.balance_sheet_regime || "",
    cloture_exercice: initialData.cloture_exercice || "",
    // Legacy flags (rétrocompat & import Excel)
    is_subject_to_vat: initialData.is_subject_to_vat || false,
    is_subject_to_is: initialData.is_subject_to_is || false,
    is_subject_to_ir: initialData.is_subject_to_ir || false,
    is_subject_to_cnss: initialData.is_subject_to_cnss || false,
    is_subject_to_anapec: initialData.is_subject_to_anapec || false,
    is_subject_to_wht: initialData.is_subject_to_wht || false,
    is_subject_to_local_taxes: initialData.is_subject_to_local_taxes || false,
    // Accounting
    accounting_software: initialData.accounting_software || "",
    accounting_start_date: initialData.accounting_start_date || "",
    accounting_frequency: initialData.accounting_frequency || "",
    document_collection_method: initialData.document_collection_method || "",
    // Representative
    gerant: initialData.gerant || "",
    legal_representative_cin: initialData.legal_representative_cin || "",
    legal_representative_phone: initialData.legal_representative_phone || "",
    legal_representative_email: initialData.legal_representative_email || "",
  });

  // === États "brouillon" pour la création (préservés entre changements d'onglets) ===
  const [pendingObligationCodes, setPendingObligationCodes] = useState<string[]>([]);
  const [editObligationCodes, setEditObligationCodes] = useState<string[]>([]);
  const [credentialDrafts, setCredentialDrafts] = useState<CredentialDraft[]>([]);
  const [billingDraft, setBillingDraft] = useState<BillingDraft>(EMPTY_BILLING_DRAFT);
  const [extraFeeDrafts, setExtraFeeDrafts] = useState<ExtraFeeDraft[]>([]);
  const [crmDraft, setCrmDraft] = useState<CrmDraft>(EMPTY_CRM_DRAFT);

  const [obligationsLoaded, setObligationsLoaded] = useState(mode === "create");

  useEffect(() => {
    if (mode === "edit" && clientId) {
      fetch(`/api/admin/clients/obligations?client_id=${clientId}`)
        .then((r) => r.json())
        .then((d) => { setEditObligationCodes(d.obligations || []); setObligationsLoaded(true); })
        .catch(() => setObligationsLoaded(true));
    }
  }, [mode, clientId]);

  function updateField(key: string, value: unknown) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  // === Persistance séquentielle après création client ===
  async function persistAllAfterCreate(newClientId: number) {
    // 1. Obligations
    if (pendingObligationCodes.length > 0) {
      setSaveStep("Enregistrement des obligations...");
      await fetch("/api/admin/clients/obligations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ client_id: String(newClientId), obligation_codes: pendingObligationCodes }),
      }).catch(() => {});
    }

    // 2. Honoraires & préférences d'envoi
    setSaveStep("Enregistrement des honoraires et préférences...");
    await fetch("/api/admin/billing/clients/billing-settings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ client_id: newClientId, ...billingDraft }),
    }).catch(() => {});

    await fetch("/api/admin/billing/clients", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: newClientId,
        invoice_send_mode: billingDraft.invoice_send_mode,
        payment_reminder_mode: billingDraft.payment_reminder_mode,
        billing_email: billingDraft.billing_email || form.email || null,
        billing_cc_email: billingDraft.billing_cc_email || null,
        preferred_invoice_channel: billingDraft.preferred_invoice_channel,
        default_payment_delay_days: billingDraft.default_payment_delay_days,
        allow_automatic_payment_reminders: billingDraft.allow_automatic_payment_reminders,
        payment_reminder_schedule: billingDraft.payment_reminder_schedule,
      }),
    }).catch(() => {});

    // 3. Frais extra
    if (extraFeeDrafts.length > 0) {
      setSaveStep("Enregistrement des frais extra...");
      for (const fee of extraFeeDrafts) {
        await fetch("/api/admin/billing/clients/extra-fees", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ client_id: newClientId, ...fee }),
        }).catch(() => {});
      }
    }

    // 4. Accès portails
    if (credentialDrafts.length > 0) {
      setSaveStep("Enregistrement des accès portails...");
      for (const cred of credentialDrafts) {
        await fetch("/api/admin/clients/acces", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            client_id: newClientId,
            plateforme: cred.plateforme,
            type_acces: cred.type_acces,
            login: cred.login,
            password: cred.password,
            url: cred.url || undefined,
            notes: cred.notes || undefined,
          }),
        }).catch(() => {});
      }
    }

    // 5. CRM (note initiale + activité)
    const hasCrmContent =
      crmDraft.initial_activity ||
      crmDraft.notes ||
      crmDraft.next_reminder_date ||
      crmDraft.responsible ||
      crmDraft.relation_status !== "prospect";

    if (hasCrmContent) {
      setSaveStep("Enregistrement des notes CRM...");
      const descriptionParts: string[] = [];
      if (crmDraft.notes) descriptionParts.push(crmDraft.notes);
      descriptionParts.push(`Statut relation : ${crmDraft.relation_status}`);

      await fetch("/api/admin/clients/crm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          client_id: newClientId,
          activity_type: "note",
          title: crmDraft.initial_activity || "Création du dossier client",
          description: descriptionParts.join("\n\n"),
          due_date: crmDraft.next_reminder_date || null,
          assigned_to: crmDraft.responsible || null,
          priority: "normal",
        }),
      }).catch(() => {});
    }

    setSaveStep("");
  }

  async function handleSave() {
    if (!form.raison_sociale) {
      setError("La raison sociale est obligatoire.");
      setTab("general");
      return;
    }
    setSaving(true);
    setError("");
    setSaveStep("Enregistrement du client...");

    try {
      const url = "/api/admin/billing/clients";
      const method = mode === "create" ? "POST" : "PATCH";
      const body = mode === "edit" ? { id: clientId, ...form } : form;

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!data.ok) {
        setError(data.error || "Erreur de sauvegarde");
        return;
      }

      if (mode === "create" && data.id) {
        await persistAllAfterCreate(Number(data.id));
        router.push(`/admin/clients/${data.id}`);
      } else if (clientId) {
        // En édition : seules les obligations sont synchronisées par ce formulaire
        // (les autres sections ont leurs propres boutons d'enregistrement)
        if (editObligationCodes.length >= 0) {
          await fetch("/api/admin/clients/obligations", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ client_id: String(clientId), obligation_codes: editObligationCodes }),
          }).catch(() => {});
        }
        router.push(`/admin/clients/${clientId}`);
      }
      router.refresh();
    } catch (e) {
      setError(String(e));
    } finally {
      setSaving(false);
      setSaveStep("");
    }
  }

  async function handleArchive() {
    if (!clientId || !confirm("Archiver ce client ?")) return;
    await fetch(`/api/admin/billing/clients?id=${clientId}&action=archive`, { method: "DELETE" });
    router.push("/admin/clients");
    router.refresh();
  }

  async function handleReactivate() {
    if (!clientId) return;
    await fetch(`/api/admin/billing/clients?id=${clientId}&action=reactivate`, { method: "DELETE" });
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <ClientTabs activeTab={tab} onChange={setTab} mode={mode} />

      {tab === "general" && (
        <GeneralSection form={form} updateField={updateField} />
      )}

      {tab === "legal" && (
        <LegalSection form={form} updateField={updateField} />
      )}

      {tab === "obligations" && (
        <div className="space-y-5">
          <FiscalRegimeSection form={form} updateField={updateField} />
          {(mode === "create" || obligationsLoaded) ? (
            <ClientObligationsTab
              clientId={mode === "edit" && clientId ? String(clientId) : "pending"}
              initialObligations={mode === "create" ? pendingObligationCodes : editObligationCodes}
              autoSave={false}
              onChange={mode === "create" ? setPendingObligationCodes : setEditObligationCodes}
            />
          ) : (
            <div className="py-8 text-center text-[13px] text-[var(--ccme-muted)]">Chargement des obligations...</div>
          )}
        </div>
      )}

      {tab === "accounting" && (
        <AccountingSection form={form} updateField={updateField} />
      )}

      {tab === "representative" && (
        <RepresentativeSection form={form} updateField={updateField} />
      )}

      {tab === "credentials" && (
        mode === "create" ? (
          <ClientCredentialsDraft drafts={credentialDrafts} onChange={setCredentialDrafts} />
        ) : clientId ? (
          <ClientCredentialsTab clientId={clientId} credentials={[]} />
        ) : null
      )}

      {tab === "billing" && (
        mode === "create" ? (
          <ClientBillingDraft draft={billingDraft} onChange={setBillingDraft} defaultEmail={String(form.email ?? "")} />
        ) : clientId ? (
          <ClientBillingTab clientId={clientId} settings={null} />
        ) : null
      )}

      {tab === "extra" && (
        mode === "create" ? (
          <ClientExtraFeesDraft drafts={extraFeeDrafts} onChange={setExtraFeeDrafts} />
        ) : clientId ? (
          <ClientExtraFeesTab clientId={clientId} fees={[]} />
        ) : null
      )}

      {tab === "invoices" && (
        <PostCreateInfoCard
          title="Factures"
          message="Le client sera créé avant l'ajout de factures. Une fois enregistré, vous pourrez générer des factures depuis sa fiche détail."
          link={clientId ? `/admin/clients/${clientId}` : undefined}
        />
      )}

      {tab === "documents" && (
        <PostCreateInfoCard
          title="Documents"
          message="Le client sera créé avant le dépôt de documents. La GED s'ouvrira automatiquement après création."
          link={clientId ? `/admin/ged?client=${clientId}` : undefined}
        />
      )}

      {tab === "crm" && (
        <ClientCrmDraft draft={crmDraft} onChange={setCrmDraft} />
      )}

      {/* Actions */}
      <div className="flex items-center gap-4">
        <button
          onClick={handleSave}
          disabled={saving}
          className="btn-primary"
        >
          {saving
            ? saveStep || "Enregistrement..."
            : mode === "create"
            ? "Créer le client"
            : "Enregistrer les modifications"}
        </button>
        <button
          onClick={() => router.back()}
          className="btn-secondary"
        >
          Annuler
        </button>
        {mode === "edit" && form.statut_client !== "Archivé" && (
          <button
            onClick={handleArchive}
            className="ml-auto rounded-lg border border-red-200 px-4 py-2 text-sm text-red-600 hover:bg-red-50"
          >
            Archiver
          </button>
        )}
        {mode === "edit" && form.statut_client === "Archivé" && (
          <button
            onClick={handleReactivate}
            className="ml-auto rounded-lg border border-green-200 px-4 py-2 text-sm text-green-600 hover:bg-green-50"
          >
            Réactiver
          </button>
        )}
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          {error}
        </div>
      )}
    </div>
  );
}

// ───────────────────────────────────────────────────────────────────────────
// Sections du formulaire
// ───────────────────────────────────────────────────────────────────────────

function GeneralSection({ form, updateField }: { form: Record<string, unknown>; updateField: (k: string, v: unknown) => void }) {
  return (
    <div className="rounded-xl border border-[var(--ccme-border)] bg-white p-5">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <FormField label="Raison sociale *" value={form.raison_sociale} onChange={(v) => updateField("raison_sociale", v)} />
        <FormField label="Code client" value={form.client_code} onChange={(v) => updateField("client_code", v)} />
        <FormField label="Nom commercial" value={form.trade_name} onChange={(v) => updateField("trade_name", v)} />
        <div>
          <label className="mb-1 block text-xs text-[var(--ccme-muted)]">Forme juridique</label>
          <select
            value={String(form.forme_juridique)}
            onChange={(e) => updateField("forme_juridique", e.target.value)}
            className="w-full rounded-lg border border-[var(--ccme-border)] px-3 py-2 text-sm"
          >
            <option value="">—</option>
            {["SARL", "SARL-AU", "SA", "SNC", "SCS", "GIE", "Auto-entrepreneur", "Société civile", "Association", "Autre"].map((o) => (
              <option key={o} value={o}>{o}</option>
            ))}
          </select>
        </div>
        <FormField label="Activité" value={form.activite} onChange={(v) => updateField("activite", v)} />
        <div>
          <label className="mb-1 block text-xs text-[var(--ccme-muted)]">Statut</label>
          <select
            value={String(form.statut_client)}
            onChange={(e) => updateField("statut_client", e.target.value)}
            className="w-full rounded-lg border border-[var(--ccme-border)] px-3 py-2 text-sm"
          >
            <option value="Actif">Actif</option>
            <option value="Inactif">Inactif</option>
            <option value="Suspendu">Suspendu</option>
            <option value="Archivé">Archivé</option>
          </select>
        </div>
        <FormField label="Adresse" value={form.adresse} onChange={(v) => updateField("adresse", v)} />
        <FormField label="Code postal" value={form.postal_code} onChange={(v) => updateField("postal_code", v)} />
        <FormField label="Ville" value={form.ville} onChange={(v) => updateField("ville", v)} />
        <FormField label="Pays" value={form.country} onChange={(v) => updateField("country", v)} />
        <FormField label="Téléphone" value={form.telephone} onChange={(v) => updateField("telephone", v)} />
        <FormField label="WhatsApp / Mobile" value={form.whatsapp} onChange={(v) => updateField("whatsapp", v)} />
        <FormField label="Email" value={form.email} onChange={(v) => updateField("email", v)} type="email" />
        <FormField label="Fax" value={form.fax} onChange={(v) => updateField("fax", v)} />
        <FormField label="Site web" value={form.website} onChange={(v) => updateField("website", v)} />
        <div className="col-span-full">
          <label className="mb-1 block text-xs text-[var(--ccme-muted)]">Notes</label>
          <textarea
            value={String(form.notes || "")}
            onChange={(e) => updateField("notes", e.target.value)}
            rows={3}
            className="w-full rounded-lg border border-[var(--ccme-border)] px-3 py-2 text-sm"
          />
        </div>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={Boolean(form.is_individual)}
            onChange={(e) => updateField("is_individual", e.target.checked)}
          />
          Personne physique
        </label>
      </div>
    </div>
  );
}

function LegalSection({ form, updateField }: { form: Record<string, unknown>; updateField: (k: string, v: unknown) => void }) {
  return (
    <div className="rounded-xl border border-[var(--ccme-border)] bg-white p-5">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <FormField label="ICE" value={form.ice} onChange={(v) => updateField("ice", v)} />
        <FormField label="IF (Identifiant fiscal)" value={form.if_fiscal} onChange={(v) => updateField("if_fiscal", v)} />
        <FormField label="RC" value={form.rc} onChange={(v) => updateField("rc", v)} />
        <FormField label="Ville RC" value={form.rc_city} onChange={(v) => updateField("rc_city", v)} />
        <FormField label="Taxe professionnelle (ex-Patente)" value={form.tp} onChange={(v) => updateField("tp", v)} />
        <FormField label="CNSS" value={form.cnss} onChange={(v) => updateField("cnss", v)} />
        <FormField label="ANAPEC" value={form.anapec_number} onChange={(v) => updateField("anapec_number", v)} />
        <FormField label="Date de création" value={form.incorporation_date} onChange={(v) => updateField("incorporation_date", v)} type="date" />
        <FormField label="Début exercice fiscal" value={form.fiscal_year_start} onChange={(v) => updateField("fiscal_year_start", v)} />
        <FormField label="Fin exercice fiscal" value={form.fiscal_year_end} onChange={(v) => updateField("fiscal_year_end", v)} />
      </div>
    </div>
  );
}

function FiscalRegimeSection({ form, updateField }: { form: Record<string, unknown>; updateField: (k: string, v: unknown) => void }) {
  return (
    <div className="rounded-xl border border-[var(--ccme-border)] bg-white p-5">
      <h4 className="mb-4 text-[13px] font-semibold text-[var(--ccme-primary)]">Régime fiscal & TVA</h4>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <FormField label="Régime fiscal" value={form.regime_fiscal} onChange={(v) => updateField("regime_fiscal", v)} />
        <FormField label="Régime TVA" value={form.regime_tva} onChange={(v) => updateField("regime_tva", v)} />
        <div>
          <label className="mb-1 block text-xs text-[var(--ccme-muted)]">Périodicité TVA</label>
          <select
            value={String(form.periodicite_tva)}
            onChange={(e) => updateField("periodicite_tva", e.target.value)}
            className="w-full rounded-lg border border-[var(--ccme-border)] px-3 py-2 text-sm"
          >
            <option value="">—</option>
            <option value="mensuelle">Mensuelle</option>
            <option value="trimestrielle">Trimestrielle</option>
            <option value="annuelle">Annuelle</option>
            <option value="exonérée">Exonérée</option>
          </select>
        </div>
        <FormField label="Régime IR" value={form.income_tax_regime} onChange={(v) => updateField("income_tax_regime", v)} />
        <FormField label="Régime IS" value={form.corporate_tax_regime} onChange={(v) => updateField("corporate_tax_regime", v)} />
        <FormField label="Régime bilan" value={form.balance_sheet_regime} onChange={(v) => updateField("balance_sheet_regime", v)} />
        <FormField label="Clôture exercice" value={form.cloture_exercice} onChange={(v) => updateField("cloture_exercice", v)} />
      </div>
    </div>
  );
}

function AccountingSection({ form, updateField }: { form: Record<string, unknown>; updateField: (k: string, v: unknown) => void }) {
  return (
    <div className="rounded-xl border border-[var(--ccme-border)] bg-white p-5">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <FormField label="Logiciel comptable" value={form.accounting_software} onChange={(v) => updateField("accounting_software", v)} />
        <FormField label="Date début comptabilité" value={form.accounting_start_date} onChange={(v) => updateField("accounting_start_date", v)} type="date" />
        <div>
          <label className="mb-1 block text-xs text-[var(--ccme-muted)]">Fréquence comptable</label>
          <select
            value={String(form.accounting_frequency)}
            onChange={(e) => updateField("accounting_frequency", e.target.value)}
            className="w-full rounded-lg border border-[var(--ccme-border)] px-3 py-2 text-sm"
          >
            <option value="">—</option>
            <option value="mensuelle">Mensuelle</option>
            <option value="trimestrielle">Trimestrielle</option>
            <option value="annuelle">Annuelle</option>
          </select>
        </div>
        <div>
          <label className="mb-1 block text-xs text-[var(--ccme-muted)]">Méthode de collecte</label>
          <select
            value={String(form.document_collection_method)}
            onChange={(e) => updateField("document_collection_method", e.target.value)}
            className="w-full rounded-lg border border-[var(--ccme-border)] px-3 py-2 text-sm"
          >
            <option value="">—</option>
            <option value="sur_place">Sur place</option>
            <option value="livraison">Livraison</option>
            <option value="numerique">Numérique</option>
            <option value="mixte">Mixte</option>
          </select>
        </div>
      </div>
    </div>
  );
}

function RepresentativeSection({ form, updateField }: { form: Record<string, unknown>; updateField: (k: string, v: unknown) => void }) {
  return (
    <div className="rounded-xl border border-[var(--ccme-border)] bg-white p-5">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <FormField label="Nom du gérant / représentant" value={form.gerant} onChange={(v) => updateField("gerant", v)} />
        <FormField label="CIN" value={form.legal_representative_cin} onChange={(v) => updateField("legal_representative_cin", v)} />
        <FormField label="Téléphone" value={form.legal_representative_phone} onChange={(v) => updateField("legal_representative_phone", v)} />
        <FormField label="Email" value={form.legal_representative_email} onChange={(v) => updateField("legal_representative_email", v)} type="email" />
      </div>
    </div>
  );
}

function PostCreateInfoCard({ title, message, link }: { title: string; message: string; link?: string }) {
  return (
    <div className="rounded-xl border border-dashed border-[var(--ccme-border-strong)] bg-[var(--ccme-surface)]/40 p-10 text-center">
      <Info className="mx-auto h-8 w-8 text-[var(--ccme-muted-light)]" strokeWidth={1.5} />
      <h4 className="mt-3 text-[14px] font-semibold text-[var(--ccme-primary)]">{title}</h4>
      <p className="mx-auto mt-2 max-w-md text-[12px] text-[var(--ccme-muted)]">{message}</p>
      {link && (
        <Link
          href={link}
          className="mt-4 inline-block rounded-lg border border-[var(--ccme-border)] bg-white px-4 py-2 text-[12px] font-medium hover:bg-[var(--ccme-surface)]"
        >
          Accéder →
        </Link>
      )}
    </div>
  );
}

function FormField({ label, value, onChange, type = "text" }: { label: string; value: unknown; onChange: (v: string) => void; type?: string }) {
  return (
    <div>
      <label className="mb-1 block text-xs text-[var(--ccme-muted)]">{label}</label>
      <input
        type={type}
        value={String(value || "")}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-lg border border-[var(--ccme-border)] px-3 py-2 text-sm"
      />
    </div>
  );
}
