"use client";

import { useState, useEffect } from "react";
import { Eye, EyeOff, ChevronDown, ExternalLink, Trash2 } from "lucide-react";

const CLIENT_PLATFORMS = [
  {
    plateforme: "DGI — SIMPL",
    icon: "🏛️",
    url: "https://simpl.tax.gov.ma",
    fields: [
      { name: "dgi_login_user", label: "Login utilisateur DGI", type: "text" as const },
      { name: "dgi_password_user", label: "Mot de passe utilisateur", type: "password" as const },
      { name: "dgi_login_admin", label: "Login administrateur DGI", type: "text" as const },
      { name: "dgi_password_admin", label: "Mot de passe admin DGI", type: "password" as const },
    ],
  },
  {
    plateforme: "DAMANCOM — CNSS",
    icon: "🏥",
    url: "https://damancom.cnss.ma",
    fields: [
      { name: "damancom_login", label: "Login DAMANCOM", type: "text" as const },
      { name: "damancom_password", label: "Mot de passe DAMANCOM", type: "password" as const },
    ],
  },
  {
    plateforme: "ANAPEC",
    icon: "💼",
    url: "https://www.anapec.org",
    fields: [
      { name: "anapec_login", label: "Login ANAPEC", type: "text" as const },
      { name: "anapec_password", label: "Mot de passe ANAPEC", type: "password" as const },
    ],
  },
  {
    plateforme: "AMO — Portail employeur",
    icon: "🏥",
    url: "",
    fields: [
      { name: "amo_login", label: "Login AMO", type: "text" as const },
      { name: "amo_password", label: "Mot de passe AMO", type: "password" as const },
    ],
  },
  {
    plateforme: "OMPIC",
    icon: "📋",
    url: "https://www.ompic.org.ma",
    fields: [
      { name: "ompic_login", label: "Login OMPIC", type: "text" as const },
      { name: "ompic_password", label: "Mot de passe OMPIC", type: "password" as const },
    ],
  },
  {
    plateforme: "Autres accès",
    icon: "🔑",
    url: "",
    fields: [
      { name: "autre_plateforme", label: "Nom de la plateforme", type: "text" as const },
      { name: "autre_login", label: "Login", type: "text" as const },
      { name: "autre_password", label: "Mot de passe", type: "password" as const },
      { name: "autre_url", label: "URL", type: "text" as const },
    ],
  },
];

interface AccesRecord {
  id: string;
  plateforme: string;
  type_acces: string | null;
  login: string;
  password_encrypted: string | null;
  url: string | null;
  notes: string | null;
}

export function ClientCredentialsTab({ clientId }: { clientId: number; credentials?: Array<Record<string, unknown>> }) {
  const [records, setRecords] = useState<AccesRecord[]>([]);
  const [openPlatform, setOpenPlatform] = useState<string | null>(null);
  const [formData, setFormData] = useState<Record<string, string>>({});
  const [revealed, setRevealed] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    fetch(`/api/admin/clients/acces?client_id=${clientId}`)
      .then((r) => r.json())
      .then((d) => {
        if (d.ok) setRecords(d.acces || []);
        setLoaded(true);
      })
      .catch(() => setLoaded(true));
  }, [clientId]);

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
    const res = await fetch(`/api/admin/clients/acces?id=${id}&reveal=true`);
    const data = await res.json();
    if (data.ok) {
      setRevealed((prev) => ({ ...prev, [key]: data.password }));
    }
  }

  async function handleSavePlatform(platform: typeof CLIENT_PLATFORMS[number]) {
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

        const body: Record<string, string | number | undefined> = {
          client_id: clientId,
          plateforme: platform.plateforme,
          type_acces: typeAcces,
          login,
          url: platform.url || formData.autre_url || undefined,
        };
        if (pwField && formData[pwField.name]) {
          body.password = formData[pwField.name];
        }
        if (existing) {
          body.id = existing.id;
        }

        await fetch("/api/admin/clients/acces", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
      }

      const res = await fetch(`/api/admin/clients/acces?client_id=${clientId}`);
      const d = await res.json();
      if (d.ok) setRecords(d.acces || []);
      setFormData({});
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm("Supprimer cet accès ?")) return;
    await fetch(`/api/admin/clients/acces?id=${id}`, { method: "DELETE" });
    setRecords(records.filter((r) => r.id !== id));
  }

  if (!loaded) {
    return (
      <div className="space-y-4">
        <h3 className="text-sm font-semibold">Accès & Identifiants</h3>
        <p className="text-sm text-[var(--ccme-muted)]">Chargement...</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div>
        <h3 className="text-sm font-semibold">Accès & Identifiants</h3>
        <p className="text-xs text-[var(--ccme-muted)] mt-1">
          Identifiants des plateformes administratives du client. Mots de passe chiffrés AES-256.
        </p>
      </div>

      <div className="space-y-2">
        {CLIENT_PLATFORMS.map((platform) => {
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
                      className="mt-3 inline-flex items-center gap-1 text-xs text-[var(--ccme-primary)] hover:underline"
                    >
                      <ExternalLink className="h-3 w-3" />
                      Accéder à {platform.plateforme}
                    </a>
                  )}

                  {platformRecords.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {platformRecords.map((r) => (
                        <button
                          key={r.id}
                          type="button"
                          onClick={() => handleDelete(r.id)}
                          className="inline-flex items-center gap-1 rounded border border-red-200 px-2 py-1 text-[10px] text-red-600 hover:bg-red-50"
                        >
                          <Trash2 className="h-3 w-3" />
                          Supprimer {r.type_acces || ""}
                        </button>
                      ))}
                    </div>
                  )}

                  <div className="mt-4 flex justify-end">
                    <button
                      type="button"
                      onClick={() => handleSavePlatform(platform)}
                      disabled={saving}
                      className="rounded-lg bg-[var(--ccme-primary)] px-4 py-2 text-xs font-medium text-white disabled:opacity-50"
                    >
                      {saving ? "Enregistrement..." : "Enregistrer"}
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
