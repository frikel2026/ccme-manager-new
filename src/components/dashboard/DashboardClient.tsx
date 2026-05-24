"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { getISOWeek, getISOWeekYear } from "date-fns";
import { KpiSkeleton, Skeleton } from "@/src/components/ui/skeleton";
import { createErpClient } from "@/src/lib/supabase";
import { MISSION_STATUT_LABELS } from "@/src/lib/missions/constants";

type Kpis = {
  clientsActifs: number;
  missionsOuvertes: number;
  missionsEnRetard: number;
  obligationsEnAttente: number;
  heuresMois: number;
  heuresFacturablesMois: number;
  caMois: number;
  caPayeMois: number;
  actesAlerte: number;
  effectif: number;
  resteAFacturer: number;
};

type Alerte = {
  label: string;
  value: string | number;
  href?: string;
  urgent?: boolean;
};

type Activite = {
  id: string;
  label: string;
  detail: string;
  at: string;
  href?: string;
};

type MissionProgress = {
  id: string;
  reference: string | null;
  titre: string;
  avancement: number;
  statut: string | null;
};

type TimesheetLigne = {
  id: string;
  employe: string;
  total: number;
  statut: string | null;
  employe_id: string | null;
};

const EMPTY_KPIS: Kpis = {
  clientsActifs: 0,
  missionsOuvertes: 0,
  missionsEnRetard: 0,
  obligationsEnAttente: 0,
  heuresMois: 0,
  heuresFacturablesMois: 0,
  caMois: 0,
  caPayeMois: 0,
  actesAlerte: 0,
  effectif: 0,
  resteAFacturer: 0,
};

const QUICK_LINKS = [
  { href: "/clients", label: "Clients" },
  { href: "/missions", label: "Missions" },
  { href: "/erp/facturation/normale", label: "Facturation" },
  { href: "/rh/timesheet", label: "Timesheet" },
  { href: "/juridique", label: "Juridique" },
  { href: "/conformite", label: "Conformité" },
];

const TS_STATUT_LABELS: Record<string, string> = {
  saisie: "Saisie",
  attente: "En attente",
  valide: "Validé",
  absent: "Absent",
};

const TS_STATUT_COLORS: Record<string, string> = {
  saisie: "bg-slate-500/20 text-slate-300",
  attente: "bg-amber-500/20 text-amber-300",
  valide: "bg-emerald-500/20 text-emerald-300",
  absent: "bg-red-500/20 text-red-300",
};

function ProgressBar({ value }: { value: number }) {
  const pct = Math.min(100, Math.max(0, value));
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-[#1e2d42]">
      <div className="h-full rounded-full bg-[#c9a84c] transition-all" style={{ width: `${pct}%` }} />
    </div>
  );
}

function formatRelative(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString("fr-MA", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });
}

export function DashboardClient() {
  const [loading, setLoading] = useState(true);
  const [kpis, setKpis] = useState<Kpis>(EMPTY_KPIS);
  const [alertes, setAlertes] = useState<Alerte[]>([]);
  const [activite, setActivite] = useState<Activite[]>([]);
  const [topMissions, setTopMissions] = useState<MissionProgress[]>([]);
  const [timesheetWeek, setTimesheetWeek] = useState<TimesheetLigne[]>([]);
  const [weekLabel, setWeekLabel] = useState("");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const supabase = createErpClient();
        const now = new Date();
        const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().slice(0, 10);
        const today = now.toISOString().slice(0, 10);
        const j30 = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10);
        const semaine = getISOWeek(now);
        const annee = getISOWeekYear(now);
        setWeekLabel(`Semaine ${semaine} · ${annee}`);

        const [
          clientsRes,
          missionsRes,
          missionsLateRes,
          heuresRes,
          facturesRes,
          facturesRetardRes,
          actesRes,
          employesRes,
          rapportRes,
          obligationsRes,
          tsAttenteRes,
          missionsTopRes,
          tsWeekRes,
          employesListRes,
          recentFactures,
          recentMissions,
          recentActes,
          recentHeures,
        ] = await Promise.all([
          supabase.from("erp_clients").select("id", { count: "exact", head: true }).eq("statut", "actif"),
          supabase.from("missions").select("id", { count: "exact", head: true }).eq("statut", "en_cours"),
          supabase
            .from("missions")
            .select("id", { count: "exact", head: true })
            .eq("statut", "en_cours")
            .lt("date_fin_prevue", today),
          supabase.from("tache_heures").select("heures, facturable").gte("date", monthStart),
          supabase.from("erp_factures").select("montant_ttc, statut").gte("date_emission", monthStart),
          supabase
            .from("erp_factures")
            .select("id", { count: "exact", head: true })
            .in("statut", ["retard", "en_attente"])
            .lt("date_echeance", today),
          supabase
            .from("actes_juridiques")
            .select("id", { count: "exact", head: true })
            .not("alerte_renouvellement", "is", null)
            .lte("alerte_renouvellement", j30),
          supabase.from("employes").select("id", { count: "exact", head: true }).eq("statut", "actif"),
          supabase.from("v_rapport_client").select("reste_a_facturer"),
          supabase
            .from("obligations")
            .select("id", { count: "exact", head: true })
            .in("status", ["pending", "en_retard", "a_preparer", "en_cours"]),
          supabase
            .from("employe_timesheets")
            .select("id", { count: "exact", head: true })
            .eq("semaine", semaine)
            .eq("annee", annee)
            .eq("statut", "attente"),
          supabase
            .from("missions")
            .select("id, reference, titre, avancement, statut")
            .in("statut", ["en_cours", "en_revision", "en_attente"])
            .order("avancement", { ascending: false })
            .limit(5),
          supabase
            .from("employe_timesheets")
            .select("id, employe_id, lundi, mardi, mercredi, jeudi, vendredi, samedi, statut, employes(nom, prenom)")
            .eq("semaine", semaine)
            .eq("annee", annee),
          supabase.from("employes").select("id, nom, prenom").eq("statut", "actif").order("nom"),
          supabase
            .from("erp_factures")
            .select("id, numero, statut, created_at, montant_ttc")
            .order("created_at", { ascending: false })
            .limit(5),
          supabase
            .from("missions")
            .select("id, reference, titre, statut, updated_at")
            .order("updated_at", { ascending: false })
            .limit(5),
          supabase
            .from("actes_juridiques")
            .select("id, reference, titre, statut, created_at")
            .order("created_at", { ascending: false })
            .limit(5),
          supabase
            .from("tache_heures")
            .select("id, heures, date, created_at, employes(nom, prenom)")
            .order("created_at", { ascending: false })
            .limit(5),
        ]);

        const heuresRows = (heuresRes.data ?? []) as Array<{ heures: number; facturable: boolean | null }>;
        const factureRows = (facturesRes.data ?? []) as Array<{ montant_ttc: number | null; statut: string | null }>;
        const resteRows = (rapportRes.data ?? []) as Array<{ reste_a_facturer: number | null }>;

        const obligationsCount = obligationsRes.error ? 0 : (obligationsRes.count ?? 0);

        const nextKpis: Kpis = {
          clientsActifs: clientsRes.count ?? 0,
          missionsOuvertes: missionsRes.count ?? 0,
          missionsEnRetard: missionsLateRes.count ?? 0,
          obligationsEnAttente: obligationsCount,
          heuresMois: heuresRows.reduce((s, r) => s + Number(r.heures ?? 0), 0),
          heuresFacturablesMois: heuresRows
            .filter((r) => r.facturable)
            .reduce((s, r) => s + Number(r.heures ?? 0), 0),
          caMois: factureRows.reduce((s, r) => s + Number(r.montant_ttc ?? 0), 0),
          caPayeMois: factureRows
            .filter((r) => r.statut === "payee")
            .reduce((s, r) => s + Number(r.montant_ttc ?? 0), 0),
          actesAlerte: actesRes.count ?? 0,
          effectif: employesRes.count ?? 0,
          resteAFacturer: resteRows.reduce((s, r) => s + Number(r.reste_a_facturer ?? 0), 0),
        };

        const facturesRetard = facturesRetardRes.count ?? 0;
        const tsAttente = tsAttenteRes.count ?? 0;

        const nextAlertes: Alerte[] = [
          {
            label: "Obligations fiscales / sociales en cours",
            value: obligationsCount,
            href: "/conformite",
            urgent: obligationsCount > 0,
          },
          {
            label: "Factures en retard",
            value: facturesRetard,
            href: "/erp/facturation/normale",
            urgent: facturesRetard > 0,
          },
          {
            label: "Missions en retard",
            value: nextKpis.missionsEnRetard,
            href: "/missions",
            urgent: nextKpis.missionsEnRetard > 0,
          },
          {
            label: "Actes juridiques (renouvellement J-30)",
            value: nextKpis.actesAlerte,
            href: "/juridique",
            urgent: nextKpis.actesAlerte > 0,
          },
          {
            label: "Timesheets à valider (semaine courante)",
            value: tsAttente,
            href: "/rh/timesheet",
            urgent: tsAttente > 0,
          },
          {
            label: "CA encaissé ce mois",
            value: `${nextKpis.caPayeMois.toLocaleString("fr-MA")} MAD`,
            href: "/erp/facturation/normale",
          },
        ];

        const feed: Activite[] = [];

        for (const f of (recentFactures.data ?? []) as Array<{
          id: string;
          numero: string | null;
          statut: string | null;
          created_at: string;
          montant_ttc: number | null;
        }>) {
          feed.push({
            id: `facture-${f.id}`,
            label: "Facture",
            detail: `${f.numero ?? f.id.slice(0, 8)} · ${Number(f.montant_ttc ?? 0).toLocaleString("fr-MA")} MAD · ${f.statut}`,
            at: f.created_at,
            href: "/erp/facturation/normale",
          });
        }

        for (const m of (recentMissions.data ?? []) as Array<{
          id: string;
          reference: string | null;
          titre: string;
          statut: string | null;
          updated_at: string;
        }>) {
          feed.push({
            id: `mission-${m.id}`,
            label: "Mission",
            detail: `${m.reference ?? "—"} · ${m.titre} · ${MISSION_STATUT_LABELS[m.statut ?? ""] ?? m.statut}`,
            at: m.updated_at,
            href: `/missions/${m.id}`,
          });
        }

        for (const a of (recentActes.data ?? []) as Array<{
          id: string;
          reference: string | null;
          titre: string;
          statut: string | null;
          created_at: string;
        }>) {
          feed.push({
            id: `acte-${a.id}`,
            label: "Acte juridique",
            detail: `${a.reference ?? "—"} · ${a.titre}`,
            at: a.created_at,
            href: `/juridique/${a.id}`,
          });
        }

        for (const h of recentHeures.data ?? []) {
          const emp = h.employes as { nom: string; prenom: string } | { nom: string; prenom: string }[] | null;
          const employe = Array.isArray(emp) ? emp[0] : emp;
          feed.push({
            id: `heures-${h.id}`,
            label: "Heures saisies",
            detail: `${employe ? `${employe.prenom} ${employe.nom}` : "—"} · ${h.heures}h · ${h.date}`,
            at: String(h.created_at ?? h.date),
            href: "/missions/rapports/facturation",
          });
        }

        feed.sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime());
        const top10 = feed.slice(0, 10);

        const missionsTop = ((missionsTopRes.data ?? []) as MissionProgress[]).map((m) => ({
          ...m,
          avancement: m.avancement ?? 0,
        }));

        const tsMap = new Map<string, TimesheetLigne>();
        for (const row of tsWeekRes.data ?? []) {
          const emp = row.employes as { nom: string; prenom: string } | { nom: string; prenom: string }[] | null;
          const employe = Array.isArray(emp) ? emp[0] : emp;
          const total =
            Number(row.lundi ?? 0) +
            Number(row.mardi ?? 0) +
            Number(row.mercredi ?? 0) +
            Number(row.jeudi ?? 0) +
            Number(row.vendredi ?? 0) +
            Number(row.samedi ?? 0);
          tsMap.set(row.employe_id ?? row.id, {
            id: row.id,
            employe_id: row.employe_id,
            employe: employe ? `${employe.prenom} ${employe.nom}` : "—",
            total,
            statut: row.statut,
          });
        }

        for (const emp of (employesListRes.data ?? []) as Array<{ id: string; nom: string; prenom: string }>) {
          if (!tsMap.has(emp.id)) {
            tsMap.set(emp.id, {
              id: `missing-${emp.id}`,
              employe_id: emp.id,
              employe: `${emp.prenom} ${emp.nom}`,
              total: 0,
              statut: "saisie",
            });
          }
        }

        const tsLignes = Array.from(tsMap.values()).sort((a, b) => a.employe.localeCompare(b.employe, "fr"));

        if (!cancelled) {
          setKpis(nextKpis);
          setAlertes(nextAlertes);
          setActivite(top10);
          setTopMissions(missionsTop);
          setTimesheetWeek(tsLignes);
        }
      } catch {
        if (!cancelled) {
          setKpis(EMPTY_KPIS);
          setAlertes([]);
          setActivite([]);
          setTopMissions([]);
          setTimesheetWeek([]);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const kpiCards = [
    { label: "Clients actifs", value: kpis.clientsActifs },
    { label: "Missions ouvertes", value: kpis.missionsOuvertes },
    { label: "Heures ce mois", value: `${kpis.heuresMois}h` },
    { label: "CA mensuel", value: `${kpis.caMois.toLocaleString("fr-MA")} MAD` },
    { label: "Obligations en attente", value: kpis.obligationsEnAttente },
    { label: "Actes juridiques (J-30)", value: kpis.actesAlerte },
    { label: "Effectif", value: kpis.effectif },
    { label: "Reste à facturer", value: `${kpis.resteAFacturer.toLocaleString("fr-MA")} MAD` },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-[#c9a84c]">Tableau de bord</h1>
        <p className="text-sm text-[#8fa3bf]">Vue consolidée du cabinet CCME</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {loading
          ? Array.from({ length: 8 }).map((_, i) => <KpiSkeleton key={i} />)
          : kpiCards.map((c) => (
              <div key={c.label} className="rounded-xl border border-[#1e2d42] bg-[#111b2e] p-4">
                <p className="text-xs uppercase tracking-wide text-[#6b7f9e]">{c.label}</p>
                <p className="mt-2 text-2xl font-bold tabular-nums text-[#e8edf5]">{c.value}</p>
              </div>
            ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-[#1e2d42] bg-[#111b2e] p-4">
          <h2 className="font-medium text-[#c9a84c]">Alertes & obligations</h2>
          {loading ? (
            <Skeleton className="mt-4 h-40 w-full" />
          ) : (
            <ul className="mt-3 space-y-2">
              {alertes.map((a) => (
                <li key={a.label}>
                  {a.href ? (
                    <Link
                      href={a.href}
                      className={`flex items-center justify-between rounded-lg px-2 py-1.5 text-sm hover:bg-[#152033] ${
                        a.urgent ? "text-amber-300" : "text-[#b8c5d9]"
                      }`}
                    >
                      <span>{a.label}</span>
                      <span className="font-semibold tabular-nums">{a.value}</span>
                    </Link>
                  ) : (
                    <div className="flex items-center justify-between px-2 py-1.5 text-sm text-[#b8c5d9]">
                      <span>{a.label}</span>
                      <span className="font-semibold tabular-nums">{a.value}</span>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="rounded-xl border border-[#1e2d42] bg-[#111b2e] p-4">
          <h2 className="font-medium text-[#c9a84c]">Activité récente</h2>
          {loading ? (
            <Skeleton className="mt-4 h-40 w-full" />
          ) : activite.length === 0 ? (
            <p className="mt-3 text-sm text-[#8fa3bf]">Aucune activité récente.</p>
          ) : (
            <ul className="mt-3 max-h-64 space-y-2 overflow-y-auto">
              {activite.map((a) => (
                <li key={a.id} className="rounded-lg border border-[#1e2d42]/60 bg-[#0d1520]/50 px-3 py-2">
                  {a.href ? (
                    <Link href={a.href} className="block hover:text-[#c9a84c]">
                      <p className="text-xs font-medium text-[#c9a84c]">{a.label}</p>
                      <p className="text-sm text-[#b8c5d9]">{a.detail}</p>
                      <p className="mt-0.5 text-[10px] text-[#6b7f9e]">{formatRelative(a.at)}</p>
                    </Link>
                  ) : (
                    <>
                      <p className="text-xs font-medium text-[#c9a84c]">{a.label}</p>
                      <p className="text-sm text-[#b8c5d9]">{a.detail}</p>
                      <p className="mt-0.5 text-[10px] text-[#6b7f9e]">{formatRelative(a.at)}</p>
                    </>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-[#1e2d42] bg-[#111b2e] p-4">
          <div className="flex items-center justify-between">
            <h2 className="font-medium text-[#c9a84c]">Missions — avancement</h2>
            <Link href="/missions" className="text-xs text-[#8fa3bf] hover:text-[#c9a84c]">
              Voir tout →
            </Link>
          </div>
          {loading ? (
            <Skeleton className="mt-4 h-40 w-full" />
          ) : topMissions.length === 0 ? (
            <p className="mt-3 text-sm text-[#8fa3bf]">Aucune mission active.</p>
          ) : (
            <ul className="mt-4 space-y-4">
              {topMissions.map((m) => (
                <li key={m.id}>
                  <div className="flex items-start justify-between gap-2">
                    <Link href={`/missions/${m.id}`} className="min-w-0 flex-1 hover:text-[#c9a84c]">
                      <p className="truncate text-sm font-medium">{m.titre}</p>
                      <p className="text-xs text-[#6b7f9e]">{m.reference}</p>
                    </Link>
                    <span className="shrink-0 text-xs tabular-nums text-[#8fa3bf]">{m.avancement}%</span>
                  </div>
                  <ProgressBar value={m.avancement} />
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="rounded-xl border border-[#1e2d42] bg-[#111b2e] p-4">
          <div className="flex items-center justify-between">
            <h2 className="font-medium text-[#c9a84c]">Timesheet semaine</h2>
            <span className="text-xs text-[#6b7f9e]">{weekLabel}</span>
          </div>
          {loading ? (
            <Skeleton className="mt-4 h-40 w-full" />
          ) : timesheetWeek.length === 0 ? (
            <p className="mt-3 text-sm text-[#8fa3bf]">Aucun employé actif.</p>
          ) : (
            <ul className="mt-4 max-h-56 space-y-2 overflow-y-auto">
              {timesheetWeek.map((l) => (
                <li
                  key={l.id}
                  className="flex items-center justify-between gap-2 rounded-lg border border-[#1e2d42]/60 px-3 py-2"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm text-[#e8edf5]">{l.employe}</p>
                    <p className="text-xs text-[#6b7f9e]">{l.total}h saisies</p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-medium ${
                      TS_STATUT_COLORS[l.statut ?? "saisie"] ?? TS_STATUT_COLORS.saisie
                    }`}
                  >
                    {TS_STATUT_LABELS[l.statut ?? "saisie"] ?? l.statut}
                  </span>
                </li>
              ))}
            </ul>
          )}
          <Link href="/rh/timesheet" className="mt-3 inline-block text-xs text-[#c9a84c] hover:underline">
            Ouvrir le module timesheet →
          </Link>
        </div>
      </div>

      <div className="rounded-xl border border-[#1e2d42] bg-[#111b2e] p-4">
        <h2 className="font-medium text-[#c9a84c]">Accès rapide</h2>
        <div className="mt-3 grid gap-2 sm:grid-cols-3 lg:grid-cols-6">
          {QUICK_LINKS.map((m) => (
            <Link
              key={m.href}
              href={m.href}
              className="rounded-lg border border-[#1e2d42] bg-[#0d1520] px-3 py-2 text-center text-sm text-[#b8c5d9] hover:border-[#c9a84c] hover:text-[#c9a84c]"
            >
              {m.label}
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
