"use client";

import { useState } from "react";
import { Check, Upload } from "lucide-react";
import { BillingButton } from "@/components/billing/ui/BillingButton";
import { BillingPageContainer } from "@/components/billing/ui/BillingPageContainer";
import { billingApi, useBillingRefresh } from "@/lib/billing/client-api";
import type { CompanySettings } from "@/lib/billing/company";

type Props = { initialSettings: CompanySettings };

export function CompanySettingsForm({ initialSettings }: Props) {
  const refresh = useBillingRefresh();
  const [settings, setSettings] = useState(initialSettings);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [uploading, setUploading] = useState<string | null>(null);

  function update(field: string, value: unknown) {
    setSettings((s) => ({ ...s, [field]: value }));
    setSaved(false);
  }

  async function handleSave() {
    setSaving(true);
    const { id, ...rest } = settings;
    await billingApi("/api/admin/billing/company-settings", {
      method: "PATCH",
      body: JSON.stringify(rest),
    });
    setSaving(false);
    setSaved(true);
    refresh();
  }

  async function handleUpload(field: "logo_url" | "stamp_url" | "signature_url", file: File) {
    setUploading(field);
    const formData = new FormData();
    formData.append("file", file);
    formData.append("field", field);

    const res = await fetch("/api/admin/billing/company-settings/upload", {
      method: "POST",
      body: formData,
    });
    const data = await res.json();
    if (data.url) {
      update(field, data.url);
    }
    setUploading(null);
  }

  return (
    <BillingPageContainer>
      <div className="space-y-8 max-w-3xl">
        {saved && (
          <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-emerald-800 text-[12px]">
            <Check className="h-4 w-4" /> Paramètres enregistrés avec succès
          </div>
        )}

        {/* Company identity */}
        <section className="space-y-4">
          <h3 className="text-[14px] font-semibold text-[var(--billing-text)] border-b border-[var(--billing-border)] pb-2">
            Identité de l&apos;entreprise
          </h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Raison sociale" value={settings.company_name} onChange={(v) => update("company_name", v)} />
            <Field label="Adresse" value={settings.address ?? ""} onChange={(v) => update("address", v)} />
            <Field label="Téléphone" value={settings.phone ?? ""} onChange={(v) => update("phone", v)} />
            <Field label="Email" value={settings.email ?? ""} onChange={(v) => update("email", v)} />
            <Field label="Site web" value={settings.website ?? ""} onChange={(v) => update("website", v)} />
          </div>
        </section>

        {/* Legal identifiers */}
        <section className="space-y-4">
          <h3 className="text-[14px] font-semibold text-[var(--billing-text)] border-b border-[var(--billing-border)] pb-2">
            Identifiants légaux
          </h3>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="ICE" value={settings.ice ?? ""} onChange={(v) => update("ice", v)} />
            <Field label="IF" value={settings.if_number ?? ""} onChange={(v) => update("if_number", v)} />
            <Field label="RC" value={settings.rc ?? ""} onChange={(v) => update("rc", v)} />
            <Field label="CNSS" value={settings.cnss ?? ""} onChange={(v) => update("cnss", v)} />
            <Field label="TP" value={settings.tp ?? ""} onChange={(v) => update("tp", v)} />
          </div>
        </section>

        {/* Images */}
        <section className="space-y-4">
          <h3 className="text-[14px] font-semibold text-[var(--billing-text)] border-b border-[var(--billing-border)] pb-2">
            Logo, Cachet & Signature
          </h3>
          <div className="grid gap-6 sm:grid-cols-3">
            <ImageUploader
              label="Logo"
              currentUrl={settings.logo_url}
              uploading={uploading === "logo_url"}
              onUpload={(f) => handleUpload("logo_url", f)}
            />
            <ImageUploader
              label="Cachet"
              currentUrl={settings.stamp_url}
              uploading={uploading === "stamp_url"}
              onUpload={(f) => handleUpload("stamp_url", f)}
            />
            <ImageUploader
              label="Signature"
              currentUrl={settings.signature_url}
              uploading={uploading === "signature_url"}
              onUpload={(f) => handleUpload("signature_url", f)}
            />
          </div>
          <div className="flex gap-6 mt-4">
            <label className="flex items-center gap-2 text-[12px]">
              <input
                type="checkbox"
                checked={settings.show_stamp_default}
                onChange={(e) => update("show_stamp_default", e.target.checked)}
                className="h-4 w-4 rounded border-gray-300"
              />
              Afficher le cachet par défaut
            </label>
            <label className="flex items-center gap-2 text-[12px]">
              <input
                type="checkbox"
                checked={settings.show_signature_default}
                onChange={(e) => update("show_signature_default", e.target.checked)}
                className="h-4 w-4 rounded border-gray-300"
              />
              Afficher la signature par défaut
            </label>
          </div>
        </section>

        {/* Footer */}
        <section className="space-y-4">
          <h3 className="text-[14px] font-semibold text-[var(--billing-text)] border-b border-[var(--billing-border)] pb-2">
            Pied de page
          </h3>
          <div>
            <label className="mb-1 block text-[11px] font-semibold uppercase text-gray-500">Texte du pied de page</label>
            <textarea
              value={settings.footer_text ?? ""}
              onChange={(e) => update("footer_text", e.target.value)}
              rows={3}
              className="w-full rounded-lg border border-[var(--billing-border)] bg-white px-3 py-2 text-[12px]"
            />
          </div>
        </section>

        <div className="pt-4">
          <BillingButton size="lg" loading={saving} onClick={handleSave}>
            Enregistrer les paramètres
          </BillingButton>
        </div>
      </div>
    </BillingPageContainer>
  );
}

function Field({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <div>
      <label className="mb-1 block text-[11px] font-semibold uppercase text-gray-500">{label}</label>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-10 w-full rounded-lg border border-[var(--billing-border)] bg-white px-3 text-[13px]"
      />
    </div>
  );
}

function ImageUploader({
  label,
  currentUrl,
  uploading,
  onUpload,
}: {
  label: string;
  currentUrl: string | null;
  uploading: boolean;
  onUpload: (file: File) => void;
}) {
  return (
    <div className="space-y-2">
      <p className="text-[11px] font-semibold uppercase text-gray-500">{label}</p>
      <div className="flex h-24 items-center justify-center rounded-xl border-2 border-dashed border-gray-300 bg-gray-50 overflow-hidden relative">
        {currentUrl ? (
          <img src={currentUrl} alt={label} className="h-full w-full object-contain p-2" />
        ) : (
          <div className="text-center text-[10px] text-gray-400">
            <Upload className="mx-auto h-5 w-5 mb-1" />
            Aucun fichier
          </div>
        )}
        {uploading && (
          <div className="absolute inset-0 flex items-center justify-center bg-white/70">
            <div className="h-5 w-5 animate-spin rounded-full border-2 border-gray-300 border-t-blue-600" />
          </div>
        )}
      </div>
      <label className="flex cursor-pointer items-center justify-center gap-1 rounded-lg border border-[var(--billing-border)] bg-white px-3 py-2 text-[11px] font-medium transition hover:bg-gray-50">
        <Upload className="h-3.5 w-3.5" />
        {currentUrl ? "Changer" : "Téléverser"}
        <input
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) onUpload(f);
          }}
        />
      </label>
    </div>
  );
}
