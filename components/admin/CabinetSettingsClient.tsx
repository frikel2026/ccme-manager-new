"use client";

import { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Building2, Eye, EyeOff, ChevronDown } from "lucide-react";
import Link from "next/link";

const FORME_JURIDIQUE_OPTIONS = ["SARL", "SARL-AU", "SA", "SNC", "SCS", "GIE", "Auto-entrepreneur", "Société civile", "Association", "Autre"];
const VILLE_OPTIONS = ["Tanger", "Casablanca", "Rabat", "Fès", "Marrakech", "Agadir", "Autre"];
const MONNAIE_OPTIONS = ["MAD", "EUR", "USD"];

interface Props {
  settings: Record<string, unknown> | null;
}

export function CabinetSettingsClient({ settings }: Props) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [toast, setToast] = useState("");

  const [form, setForm] = useState({
    company_name: String(settings?.company_name || ""),
    forme_juridique: String(settings?.forme_juridique || ""),
    rc: String(settings?.rc || ""),
    if_number: String(settings?.if_number || ""),
    ice: String(settings?.ice || ""),
    cnss: String(settings?.cnss || ""),
    tp: String(settings?.tp || ""),
    address: String(settings?.address || ""),
    ville: String(settings?.ville || "Tanger"),
    code_postal: String(settings?.code_postal || ""),
    phone: String(settings?.phone || ""),
    telephone2: String(settings?.telephone2 || ""),
    email: String(settings?.email || ""),
    website: String(settings?.website || ""),
    prefixe_facture: String(settings?.prefixe_facture || "FAC-"),
    tva_defaut: String(settings?.tva_defaut || "20"),
    monnaie: String(settings?.monnaie || "MAD"),
    rib: String(settings?.rib || ""),
    banque: String(settings?.banque || ""),
    footer_text: String(settings?.footer_text || ""),
  });

  const [logoUrl, setLogoUrl] = useState(String(settings?.logo_url || ""));

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(""), 3000);
  }

  async function handleSave() {
    setSaving(true);
    const res = await fetch("/api/admin/billing/company-settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...form,
        tva_defaut: Number(form.tva_defaut),
      }),
    });
    const data = await res.json();
    setSaving(false);
    if (data.ok) {
      showToast("Paramètres cabinet mis à jour");
      router.refresh();
    } else {
      showToast("Erreur: " + (data.error || "Échec"));
    }
  }

  function handleReset() {
    setForm({
      company_name: String(settings?.company_name || ""),
      forme_juridique: String(settings?.forme_juridique || ""),
      rc: String(settings?.rc || ""),
      if_number: String(settings?.if_number || ""),
      ice: String(settings?.ice || ""),
      cnss: String(settings?.cnss || ""),
      tp: String(settings?.tp || ""),
      address: String(settings?.address || ""),
      ville: String(settings?.ville || "Tanger"),
      code_postal: String(settings?.code_postal || ""),
      phone: String(settings?.phone || ""),
      telephone2: String(settings?.telephone2 || ""),
      email: String(settings?.email || ""),
      website: String(settings?.website || ""),
      prefixe_facture: String(settings?.prefixe_facture || "FAC-"),
      tva_defaut: String(settings?.tva_defaut || "20"),
      monnaie: String(settings?.monnaie || "MAD"),
      rib: String(settings?.rib || ""),
      banque: String(settings?.banque || ""),
      footer_text: String(settings?.footer_text || ""),
    });
  }

  async function handleLogoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      showToast("Fichier trop volumineux (max 2MB)");
      return;
    }

    setUploading(true);
    const formData = new FormData();
    formData.append("file", file);
    formData.append("field", "logo_url");

    const res = await fetch("/api/admin/billing/company-settings/upload", {
      method: "POST",
      body: formData,
    });
    const data = await res.json();
    setUploading(false);

    if (data.ok && data.url) {
      setLogoUrl(data.url);
      showToast("Logo mis à jour");
      router.refresh();
    } else {
      showToast("Erreur upload: " + (data.error || "Échec"));
    }
  }

  async function handleDeleteLogo() {
    await fetch("/api/admin/billing/company-settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ logo_url: null }),
    });
    setLogoUrl("");
    showToast("Logo supprimé");
    router.refresh();
  }

  return (
    <div className="space-y-8 p-6 max-w-4xl">
      {toast && (
        <div className="fixed top-4 right-4 z-50 rounded-lg bg-green-600 px-4 py-2.5 text-sm font-medium text-white shadow-lg">
          {toast}
        </div>
      )}

      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[var(--ccme-heading)]">Paramètres du cabinet</h1>
          <p className="mt-1 text-sm text-[var(--ccme-muted)]">
            Coordonnées légales, branding et configuration facturation.
          </p>
        </div>
        <Link
          href="/admin/settings/logs"
          className="rounded-lg border border-[var(--ccme-border)] px-4 py-2 text-sm hover:bg-[var(--ccme-surface)]"
        >
          Logs audit
        </Link>
      </div>

      {/* ─── LOGO ─── */}
      <div className="rounded-xl border border-[var(--ccme-border)] bg-white p-6">
        <div className="flex items-center gap-6">
          <div className="flex h-24 w-24 items-center justify-center overflow-hidden rounded-lg border-2 border-dashed border-[var(--ccme-border)] bg-[var(--ccme-surface)]">
            {logoUrl ? (
              <img src={logoUrl} alt="Logo cabinet" className="h-full w-full object-contain" />
            ) : (
              <Building2 className="h-8 w-8 text-[var(--ccme-muted)]" />
            )}
          </div>
          <div className="flex flex-col gap-2">
            <p className="text-sm font-semibold">Logo du cabinet</p>
            <p className="text-xs text-[var(--ccme-muted)]">
              PNG, JPG ou SVG — Max 2MB — Recommandé : 200×200px
            </p>
            <div className="flex gap-2 mt-1">
              <button
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
                className="rounded-lg bg-[var(--ccme-primary)] px-3 py-1.5 text-xs font-medium text-white disabled:opacity-50"
              >
                {uploading ? "Upload..." : "Choisir un fichier"}
              </button>
              {logoUrl && (
                <button
                  onClick={handleDeleteLogo}
                  className="rounded-lg border border-red-200 px-3 py-1.5 text-xs text-red-600 hover:bg-red-50"
                >
                  Supprimer
                </button>
              )}
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/svg+xml"
              className="hidden"
              onChange={handleLogoUpload}
            />
          </div>
        </div>
      </div>

      {/* ─── IDENTITÉ LÉGALE ─── */}
      <Section title="Identité légale">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Field label="Raison sociale *" value={form.company_name} onChange={(v) => setForm({ ...form, company_name: v })} />
          <SelectField label="Forme juridique" value={form.forme_juridique} options={FORME_JURIDIQUE_OPTIONS} onChange={(v) => setForm({ ...form, forme_juridique: v })} />
          <Field label="Registre de commerce (RC)" value={form.rc} onChange={(v) => setForm({ ...form, rc: v })} />
          <Field label="Identifiant fiscal (IF)" value={form.if_number} onChange={(v) => setForm({ ...form, if_number: v })} />
          <Field label="ICE" value={form.ice} onChange={(v) => setForm({ ...form, ice: v })} />
          <Field label="Taxe professionnelle (ex-Patente)" value={form.tp} onChange={(v) => setForm({ ...form, tp: v })} />
          <Field label="N° CNSS cabinet" value={form.cnss} onChange={(v) => setForm({ ...form, cnss: v })} />
        </div>
      </Section>

      {/* ─── COORDONNÉES ─── */}
      <Section title="Coordonnées">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="md:col-span-2">
            <label className="block text-xs font-medium text-[var(--ccme-muted)] mb-1">Adresse complète</label>
            <textarea
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              rows={2}
              className="w-full rounded-lg border border-[var(--ccme-border)] px-3 py-2 text-sm"
            />
          </div>
          <SelectField label="Ville" value={form.ville} options={VILLE_OPTIONS} onChange={(v) => setForm({ ...form, ville: v })} />
          <Field label="Code postal" value={form.code_postal} onChange={(v) => setForm({ ...form, code_postal: v })} />
          <Field label="Téléphone principal" value={form.phone} onChange={(v) => setForm({ ...form, phone: v })} />
          <Field label="Téléphone secondaire" value={form.telephone2} onChange={(v) => setForm({ ...form, telephone2: v })} />
          <Field label="Email cabinet" value={form.email} onChange={(v) => setForm({ ...form, email: v })} />
          <Field label="Site web" value={form.website} onChange={(v) => setForm({ ...form, website: v })} />
        </div>
      </Section>

      {/* ─── FACTURATION ─── */}
      <Section title="Facturation">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Field label="Préfixe factures" value={form.prefixe_facture} onChange={(v) => setForm({ ...form, prefixe_facture: v })} placeholder="ex: FAC-2026-" />
          <Field label="TVA par défaut (%)" value={form.tva_defaut} onChange={(v) => setForm({ ...form, tva_defaut: v })} type="number" />
          <SelectField label="Devise" value={form.monnaie} options={MONNAIE_OPTIONS} onChange={(v) => setForm({ ...form, monnaie: v })} />
          <Field label="Banque" value={form.banque} onChange={(v) => setForm({ ...form, banque: v })} />
          <div className="md:col-span-2">
            <Field label="RIB bancaire" value={form.rib} onChange={(v) => setForm({ ...form, rib: v })} />
          </div>
        </div>
      </Section>

      {/* ─── PIED DE PAGE ─── */}
      <Section title="Pied de page documents">
        <label className="block text-xs font-medium text-[var(--ccme-muted)] mb-1">Texte de pied de page</label>
        <textarea
          value={form.footer_text}
          onChange={(e) => setForm({ ...form, footer_text: e.target.value })}
          rows={3}
          placeholder="Texte affiché en bas des factures, devis et lettres de mission..."
          className="w-full rounded-lg border border-[var(--ccme-border)] px-3 py-2 text-sm"
        />
      </Section>

      {/* ─── ACCÈS PLATEFORMES CABINET ─── */}
      <CabinetAccesSection />

      {/* ─── ACTIONS ─── */}
      <div className="flex justify-end gap-3 pt-4 border-t border-[var(--ccme-border)]">
        <button
          onClick={handleReset}
          className="rounded-lg border border-[var(--ccme-border)] px-5 py-2.5 text-sm font-medium hover:bg-[var(--ccme-surface)]"
        >
          Annuler
        </button>
        <button
          onClick={handleSave}
          disabled={saving}
          className="rounded-lg bg-[var(--ccme-primary)] px-5 py-2.5 text-sm font-medium text-white disabled:opacity-50"
        >
          {saving ? "Enregistrement..." : "Enregistrer"}
        </button>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════
   CABINET ACCESS PLATFORMS SECTION
   ═══════════════════════════════════════════════════════════════ */

const CABINET_PLATFORMS = [
  {
    plateforme: "DGI Cabinet — SIMPL",
    icon: "🏛️",
    url: "https://simpl.tax.gov.ma",
    fields: [
      { name: "cab_dgi_login", label: "Login DGI cabinet", type: "text" as const },
      { name: "cab_dgi_password", label: "Mot de passe DGI", type: "password" as const },
      { name: "cab_dgi_login_admin", label: "Login administrateur", type: "text" as const },
      { name: "cab_dgi_password_admin", label: "Mot de passe admin", type: "password" as const },
    ],
  },
  {
    plateforme: "DAMANCOM Cabinet — CNSS",
    icon: "🏥",
    url: "https://damancom.cnss.ma",
    fields: [
      { name: "cab_damancom_login", label: "Login DAMANCOM", type: "text" as const },
      { name: "cab_damancom_password", label: "Mot de passe", type: "password" as const },
    ],
  },
  {
    plateforme: "Portail OEC / OECMA",
    icon: "📊",
    url: "",
    fields: [
      { name: "cab_oec_login", label: "Login OEC", type: "text" as const },
      { name: "cab_oec_password", label: "Mot de passe OEC", type: "password" as const },
    ],
  },
  {
    plateforme: "ANAPEC Cabinet",
    icon: "💼",
    url: "https://www.anapec.org",
    fields: [
      { name: "cab_anapec_login", label: "Login ANAPEC", type: "text" as const },
      { name: "cab_anapec_password", label: "Mot de passe", type: "password" as const },
    ],
  },
];

interface CabinetAccesRecord {
  id: string;
  plateforme: string;
  type_acces: string | null;
  login: string;
  password_encrypted: string | null;
  url: string | null;
  notes: string | null;
}

function CabinetAccesSection() {
  const [records, setRecords] = useState<CabinetAccesRecord[]>([]);
  const [openPlatform, setOpenPlatform] = useState<string | null>(null);
  const [formData, setFormData] = useState<Record<string, string>>({});
  const [revealed, setRevealed] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    fetch("/api/admin/cabinet/acces")
      .then((r) => r.json())
      .then((d) => {
        if (d.ok) setRecords(d.acces || []);
        setLoaded(true);
      })
      .catch(() => setLoaded(true));
  }, []);

  function getRecordsForPlatform(plateforme: string) {
    return records.filter((r) => r.plateforme === plateforme);
  }

  function isConfigured(plateforme: string) {
    return getRecordsForPlatform(plateforme).length > 0;
  }

  async function revealPassword(id: string, fieldName: string) {
    const key = `${id}_${fieldName}`;
    if (revealed[key]) {
      setRevealed((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
      return;
    }
    const res = await fetch(`/api/admin/cabinet/acces?id=${id}&reveal=true`, { method: "PATCH" });
    const data = await res.json();
    if (data.ok) {
      setRevealed((prev) => ({ ...prev, [key]: data.password }));
    }
  }

  async function handleSavePlatform(platform: typeof CABINET_PLATFORMS[number]) {
    setSaving(true);
    try {
      const passwordFields = platform.fields.filter((f) => f.type === "password");
      const loginFields = platform.fields.filter((f) => f.type === "text");

      for (let i = 0; i < loginFields.length; i++) {
        const loginField = loginFields[i];
        const pwField = passwordFields[i];
        const login = formData[loginField.name];
        if (!login) continue;

        const typeAcces = loginField.name.includes("admin") ? "admin" : "utilisateur";
        const existing = records.find(
          (r) => r.plateforme === platform.plateforme && r.type_acces === typeAcces
        );

        const body: Record<string, string | undefined> = {
          plateforme: platform.plateforme,
          type_acces: typeAcces,
          login,
          url: platform.url || undefined,
        };
        if (pwField && formData[pwField.name]) {
          body.password = formData[pwField.name];
        }
        if (existing) {
          body.id = existing.id;
        }

        await fetch("/api/admin/cabinet/acces", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
      }

      const res = await fetch("/api/admin/cabinet/acces");
      const d = await res.json();
      if (d.ok) setRecords(d.acces || []);
    } finally {
      setSaving(false);
    }
  }

  if (!loaded) {
    return (
      <Section title="Accès plateformes cabinet">
        <p className="text-sm text-[var(--ccme-muted)]">Chargement...</p>
      </Section>
    );
  }

  return (
    <Section title="Accès plateformes cabinet">
      <p className="text-xs text-[var(--ccme-muted)] mb-4">
        Identifiants du cabinet pour les portails administratifs. Les mots de passe sont chiffrés (AES-256).
      </p>
      <div className="space-y-2">
        {CABINET_PLATFORMS.map((platform) => {
          const isOpen = openPlatform === platform.plateforme;
          const configured = isConfigured(platform.plateforme);
          const platformRecords = getRecordsForPlatform(platform.plateforme);

          return (
            <div key={platform.plateforme} className="rounded-lg border border-[var(--ccme-border)] overflow-hidden">
              <button
                type="button"
                onClick={() => {
                  setOpenPlatform(isOpen ? null : platform.plateforme);
                  if (!isOpen) {
                    const data: Record<string, string> = {};
                    platformRecords.forEach((r) => {
                      const suffix = r.type_acces === "admin" ? "_admin" : "";
                      const loginKey = platform.fields.find(
                        (f) => f.type === "text" && (r.type_acces === "admin" ? f.name.includes("admin") : !f.name.includes("admin"))
                      )?.name;
                      if (loginKey) data[loginKey] = r.login || "";
                    });
                    setFormData((prev) => ({ ...prev, ...data }));
                  }
                }}
                className="w-full flex items-center justify-between px-4 py-3 text-left hover:bg-[var(--ccme-surface)] transition-colors"
              >
                <span className="flex items-center gap-2 text-sm font-medium">
                  <span>{platform.icon}</span>
                  <span>{platform.plateforme}</span>
                  {configured && (
                    <span className="inline-flex items-center rounded-full bg-green-100 px-2 py-0.5 text-[10px] font-semibold text-green-700">
                      Configuré ✓
                    </span>
                  )}
                </span>
                <ChevronDown className={`h-4 w-4 text-[var(--ccme-muted)] transition-transform ${isOpen ? "rotate-180" : ""}`} />
              </button>

              {isOpen && (
                <div className="border-t border-[var(--ccme-border)] px-4 py-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {platform.fields.map((field) => {
                      const record = platformRecords.find((r) =>
                        field.name.includes("admin") ? r.type_acces === "admin" : r.type_acces !== "admin"
                      );
                      const revealKey = record ? `${record.id}_${field.name}` : "";

                      return (
                        <div key={field.name}>
                          <label className="block text-xs font-medium text-[var(--ccme-muted)] mb-1">
                            {field.label}
                          </label>
                          <div className="relative">
                            <input
                              type={field.type === "password" && !revealed[revealKey] ? "password" : "text"}
                              value={
                                field.type === "password" && revealed[revealKey]
                                  ? revealed[revealKey]
                                  : formData[field.name] || ""
                              }
                              onChange={(e) => setFormData((prev) => ({ ...prev, [field.name]: e.target.value }))}
                              placeholder={field.type === "password" && record ? "••••••••" : ""}
                              className="w-full rounded-lg border border-[var(--ccme-border)] px-3 py-2 text-sm pr-10"
                            />
                            {field.type === "password" && record && (
                              <button
                                type="button"
                                onClick={() => revealPassword(record.id, field.name)}
                                className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--ccme-muted)] hover:text-[var(--ccme-heading)]"
                              >
                                {revealed[revealKey] ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  {platform.url && (
                    <a
                      href={platform.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-3 inline-block text-xs text-[var(--ccme-primary)] hover:underline"
                    >
                      🔗 Accéder à {platform.plateforme}
                    </a>
                  )}
                  <div className="mt-4 flex justify-end">
                    <button
                      type="button"
                      onClick={() => handleSavePlatform(platform)}
                      disabled={saving}
                      className="rounded-lg bg-[var(--ccme-primary)] px-4 py-2 text-xs font-medium text-white disabled:opacity-50"
                    >
                      {saving ? "..." : "Enregistrer"}
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </Section>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-[var(--ccme-border)] bg-white p-6">
      <h2 className="mb-4 text-base font-bold text-[var(--ccme-heading)]">{title}</h2>
      {children}
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  placeholder,
  type = "text",
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  type?: string;
}) {
  return (
    <div>
      <label className="block text-xs font-medium text-[var(--ccme-muted)] mb-1">{label}</label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full rounded-lg border border-[var(--ccme-border)] px-3 py-2 text-sm"
      />
    </div>
  );
}

function SelectField({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: string[];
  onChange: (v: string) => void;
}) {
  return (
    <div>
      <label className="block text-xs font-medium text-[var(--ccme-muted)] mb-1">{label}</label>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-lg border border-[var(--ccme-border)] px-3 py-2 text-sm"
      >
        <option value="">—</option>
        {options.map((o) => (
          <option key={o} value={o}>{o}</option>
        ))}
      </select>
    </div>
  );
}
