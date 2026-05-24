"use client";

import { useEffect, useState } from "react";
import { useSettings, type ErpConfigExtra } from "@/src/hooks/useSettings";
import { useToast } from "@/src/components/ui/Toast";
import { Skeleton } from "@/src/components/ui/skeleton";
import { TYPE_ACTE_OPTIONS } from "@/src/lib/juridique/constants";
import { ROLES } from "@/src/lib/roles";

const TABS = [
  "Cabinet",
  "Utilisateurs",
  "Portail client",
  "Portail employé",
  "Facturation",
  "Intégrations",
  "Juridique",
] as const;

type ClerkUser = { id: string; email: string | null; name: string; role: string | null };

export function ParametresClient() {
  const {
    loading,
    fetchCabinetSettings,
    updateCabinetSettings,
    fetchPortalSettings,
    updatePortalSettings,
    fetchConfigExtra,
    saveConfigExtra,
  } = useSettings();
  const showToast = useToast();
  const [tab, setTab] = useState<(typeof TABS)[number]>("Cabinet");
  const [cabinetId, setCabinetId] = useState<string | null>(null);
  const [portalId, setPortalId] = useState<string | null>(null);
  const [cabinet, setCabinet] = useState<Record<string, string>>({});
  const [portal, setPortal] = useState<Record<string, unknown>>({});
  const [extra, setExtra] = useState<ErpConfigExtra>({});
  const [users, setUsers] = useState<ClerkUser[]>([]);
  const [usersLoading, setUsersLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    (async () => {
      const [cab, port] = await Promise.all([fetchCabinetSettings(), fetchPortalSettings()]);
      if (cab) {
        setCabinetId(cab.id);
        setCabinet({
          raison_sociale: String(cab.raison_sociale ?? ""),
          rc: String(cab.rc ?? ""),
          if_numero: String(cab.if_numero ?? ""),
          ice: String(cab.ice ?? ""),
          cnss: String(cab.cnss ?? ""),
          patente: String(cab.patente ?? ""),
          adresse: String(cab.adresse ?? ""),
          ville: String(cab.ville ?? ""),
          code_postal: String(cab.code_postal ?? ""),
          telephone: String(cab.telephone ?? ""),
          email: String(cab.email ?? ""),
          site_web: String(cab.site_web ?? ""),
          rib_banque: String(cab.rib_banque ?? ""),
          rib_agence: String(cab.rib_agence ?? ""),
          rib_compte: String(cab.rib_compte ?? ""),
          rib_cle: String(cab.rib_cle ?? ""),
          mentions_legales: String(cab.mentions_legales ?? ""),
        });
      }
      if (port) {
        setPortalId(port.id);
        setPortal({
          portail_client_actif: port.portail_client_actif ?? false,
          portail_employe_actif: port.portail_employe_actif ?? false,
          paiement_cmi: port.paiement_cmi ?? false,
          paiement_stripe: port.paiement_stripe ?? false,
          paiement_virement: port.paiement_virement ?? true,
          timesheet_mode: port.timesheet_mode ?? "manuel",
          heures_hebdo_cible: port.heures_hebdo_cible ?? 40,
          geolocalisation: port.geolocalisation ?? false,
          validation_manager: port.validation_manager ?? false,
          notif_nouvelle_facture: port.notif_nouvelle_facture ?? true,
          notif_rappel_echeance: port.notif_rappel_echeance ?? true,
          notif_retard: port.notif_retard ?? true,
        });
        const extraData = await fetchConfigExtra();
        setExtra(extraData);
      } else {
        setExtra(await fetchConfigExtra());
      }
    })();
  }, [fetchCabinetSettings, fetchPortalSettings, fetchConfigExtra]);

  useEffect(() => {
    if (tab !== "Utilisateurs") return;
    setUsersLoading(true);
    fetch("/api/admin/users")
      .then((r) => r.json())
      .then((d) => {
        if (d.ok) setUsers(d.users);
        else showToast(d.error ?? "Accès refusé (admin requis)", "error");
      })
      .finally(() => setUsersLoading(false));
  }, [tab, showToast]);

  async function saveCabinet() {
    if (!cabinetId) return;
    setSaving(true);
    try {
      await updateCabinetSettings(cabinetId, cabinet);
      showToast("Paramètres cabinet enregistrés");
    } catch (e) {
      showToast(e instanceof Error ? e.message : "Erreur", "error");
    } finally {
      setSaving(false);
    }
  }

  async function savePortal() {
    if (!portalId) return;
    setSaving(true);
    try {
      await updatePortalSettings(portalId, portal);
      showToast("Paramètres portail enregistrés");
    } catch (e) {
      showToast(e instanceof Error ? e.message : "Erreur", "error");
    } finally {
      setSaving(false);
    }
  }

  async function saveExtra() {
    if (!portalId) {
      showToast("portal_settings introuvable — lancez db:erp-seed", "error");
      return;
    }
    setSaving(true);
    try {
      await saveConfigExtra(extra);
      showToast("Configuration enregistrée");
    } catch (e) {
      showToast(e instanceof Error ? e.message : "Erreur", "error");
    } finally {
      setSaving(false);
    }
  }

  function field(
    label: string,
    key: string,
    type: "text" | "number" | "password" = "text",
    section: "cabinet" | "extra-fact" | "extra-int" | "extra-jur" = "cabinet"
  ) {
    const val =
      section === "cabinet"
        ? cabinet[key] ?? ""
        : section === "extra-fact"
          ? String(extra.facturation?.[key as keyof NonNullable<ErpConfigExtra["facturation"]>] ?? "")
          : section === "extra-int"
            ? String(extra.integrations?.[key as keyof NonNullable<ErpConfigExtra["integrations"]>] ?? "")
            : String(extra.juridique?.[key as keyof NonNullable<ErpConfigExtra["juridique"]>] ?? "");

    return (
      <label key={key} className="block text-sm">
        <span className="text-[#8fa3bf]">{label}</span>
        <input
          type={type}
          value={val}
          onChange={(e) => {
            if (section === "cabinet") setCabinet({ ...cabinet, [key]: e.target.value });
            else if (section === "extra-fact")
              setExtra({ ...extra, facturation: { ...extra.facturation, [key]: e.target.value } });
            else if (section === "extra-int")
              setExtra({ ...extra, integrations: { ...extra.integrations, [key]: e.target.value } });
            else setExtra({ ...extra, juridique: { ...extra.juridique, [key]: e.target.value } });
          }}
          className="mt-1 w-full rounded-lg border border-[#1e2d42] bg-[#0d1520] px-3 py-2"
        />
      </label>
    );
  }

  function toggle(label: string, key: string) {
    return (
      <label key={key} className="flex items-center justify-between rounded-lg border border-[#1e2d42] px-3 py-2 text-sm">
        <span>{label}</span>
        <input
          type="checkbox"
          checked={Boolean(portal[key])}
          onChange={(e) => setPortal({ ...portal, [key]: e.target.checked })}
        />
      </label>
    );
  }

  if (loading) return <Skeleton className="h-96 w-full" />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-[#c9a84c]">Paramètres cabinet</h1>
        <p className="text-sm text-[#8fa3bf]">Configuration ERP CCME Manager</p>
      </div>

      <div className="flex flex-wrap gap-1 border-b border-[#1e2d42]">
        {TABS.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`px-3 py-2 text-xs sm:text-sm ${
              tab === t ? "border-b-2 border-[#c9a84c] text-[#c9a84c]" : "text-[#8fa3bf]"
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      <div className="rounded-xl border border-[#1e2d42] bg-[#111b2e] p-6">
        {tab === "Cabinet" && (
          <div className="grid gap-4 sm:grid-cols-2">
            {field("Raison sociale", "raison_sociale")}
            {field("RC", "rc")}
            {field("IF", "if_numero")}
            {field("ICE", "ice")}
            {field("CNSS", "cnss")}
            {field("Patente", "patente")}
            {field("Adresse", "adresse")}
            {field("Ville", "ville")}
            {field("Code postal", "code_postal")}
            {field("Téléphone", "telephone")}
            {field("Email", "email")}
            {field("Site web", "site_web")}
            {field("Banque RIB", "rib_banque")}
            {field("Agence", "rib_agence")}
            {field("Compte", "rib_compte")}
            {field("Clé RIB", "rib_cle")}
            <label className="block text-sm sm:col-span-2">
              <span className="text-[#8fa3bf]">Mentions légales</span>
              <textarea
                value={cabinet.mentions_legales}
                onChange={(e) => setCabinet({ ...cabinet, mentions_legales: e.target.value })}
                rows={3}
                className="mt-1 w-full rounded-lg border border-[#1e2d42] bg-[#0d1520] px-3 py-2"
              />
            </label>
            <button type="button" onClick={saveCabinet} disabled={saving} className="sm:col-span-2 rounded-lg bg-[#c9a84c] py-2 text-sm font-medium text-[#0d1520]">
              Enregistrer cabinet
            </button>
          </div>
        )}

        {tab === "Utilisateurs" && (
          <div>
            <p className="mb-4 text-xs text-[#6b7f9e]">Rôles Clerk : {Object.values(ROLES).join(", ")}</p>
            {usersLoading ? (
              <Skeleton className="h-32 w-full" />
            ) : (
              <table className="w-full text-sm">
                <thead className="text-left text-xs uppercase text-[#6b7f9e]">
                  <tr>
                    <th className="py-2">Nom</th>
                    <th className="py-2">Email</th>
                    <th className="py-2">Rôle</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => (
                    <tr key={u.id} className="border-t border-[#1e2d42]/60">
                      <td className="py-2">{u.name || "—"}</td>
                      <td className="py-2 text-[#8fa3bf]">{u.email}</td>
                      <td className="py-2">{u.role ?? "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

        {tab === "Portail client" && (
          <div className="space-y-3">
            {toggle("Portail client actif", "portail_client_actif")}
            {toggle("Paiement CMI", "paiement_cmi")}
            {toggle("Paiement Stripe", "paiement_stripe")}
            {toggle("Paiement virement", "paiement_virement")}
            {toggle("Notif. nouvelle facture", "notif_nouvelle_facture")}
            {toggle("Rappel échéance", "notif_rappel_echeance")}
            {toggle("Notif. retard", "notif_retard")}
            <button type="button" onClick={savePortal} className="mt-4 w-full rounded-lg bg-[#c9a84c] py-2 text-sm font-medium text-[#0d1520]">
              Enregistrer portail client
            </button>
          </div>
        )}

        {tab === "Portail employé" && (
          <div className="space-y-3">
            {toggle("Portail employé actif", "portail_employe_actif")}
            {toggle("Géolocalisation pointage", "geolocalisation")}
            {toggle("Validation manager", "validation_manager")}
            <label className="block text-sm">
              <span className="text-[#8fa3bf]">Mode timesheet</span>
              <select
                value={String(portal.timesheet_mode)}
                onChange={(e) => setPortal({ ...portal, timesheet_mode: e.target.value })}
                className="mt-1 w-full rounded-lg border border-[#1e2d42] bg-[#0d1520] px-3 py-2"
              >
                <option value="manuel">Manuel</option>
                <option value="checkin">Check-in / Check-out</option>
              </select>
            </label>
            <label className="block text-sm">
              <span className="text-[#8fa3bf]">Heures hebdo cible</span>
              <input
                type="number"
                value={Number(portal.heures_hebdo_cible)}
                onChange={(e) => setPortal({ ...portal, heures_hebdo_cible: Number(e.target.value) })}
                className="mt-1 w-full rounded-lg border border-[#1e2d42] bg-[#0d1520] px-3 py-2"
              />
            </label>
            <button type="button" onClick={savePortal} className="w-full rounded-lg bg-[#c9a84c] py-2 text-sm font-medium text-[#0d1520]">
              Enregistrer portail employé
            </button>
          </div>
        )}

        {tab === "Facturation" && (
          <div className="grid gap-4 sm:grid-cols-2">
            {field("Préfixe factures", "prefixe", "text", "extra-fact")}
            {field("TVA défaut %", "tva_defaut", "number", "extra-fact")}
            {field("Délai paiement (jours)", "delai_paiement", "number", "extra-fact")}
            {field("Pénalités retard", "penalites", "text", "extra-fact")}
            <button type="button" onClick={saveExtra} disabled={saving} className="sm:col-span-2 rounded-lg bg-[#c9a84c] py-2 text-sm font-medium text-[#0d1520] disabled:opacity-50">
              Enregistrer facturation
            </button>
          </div>
        )}

        {tab === "Intégrations" && (
          <div className="grid gap-4 sm:grid-cols-2">
            {field("SIMPL API key", "simpl", "password", "extra-int")}
            {field("CNSS API key", "cnss", "password", "extra-int")}
            {field("CMI merchant", "cmi", "password", "extra-int")}
            {field("SMTP host", "smtp_host", "text", "extra-int")}
            {field("SMTP user", "smtp_user", "text", "extra-int")}
            {field("SMTP password", "smtp_pass", "password", "extra-int")}
            <button type="button" onClick={saveExtra} disabled={saving} className="sm:col-span-2 rounded-lg bg-[#c9a84c] py-2 text-sm font-medium text-[#0d1520] disabled:opacity-50">
              Enregistrer intégrations
            </button>
          </div>
        )}

        {tab === "Juridique" && (
          <div className="space-y-4">
            {field("Préfixe actes", "prefixe_acte", "text", "extra-jur")}
            <label className="block text-sm">
              <span className="text-[#8fa3bf]">Tribunaux (liste)</span>
              <textarea
                value={extra.juridique?.tribunaux ?? ""}
                onChange={(e) => setExtra({ ...extra, juridique: { ...extra.juridique, tribunaux: e.target.value } })}
                rows={3}
                className="mt-1 w-full rounded-lg border border-[#1e2d42] bg-[#0d1520] px-3 py-2"
              />
            </label>
            <p className="text-xs text-[#6b7f9e]">Types actifs : {TYPE_ACTE_OPTIONS.map((o) => o.label).join(", ")}</p>
            <button type="button" onClick={saveExtra} disabled={saving} className="w-full rounded-lg bg-[#c9a84c] py-2 text-sm font-medium text-[#0d1520] disabled:opacity-50">
              Enregistrer juridique
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
