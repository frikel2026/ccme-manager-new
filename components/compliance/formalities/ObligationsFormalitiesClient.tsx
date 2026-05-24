"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Plus,
  Search,
  Sparkles,
  List,
  Columns3,
  Calendar,
  BarChart3,
  Users,
  Settings,
} from "lucide-react";
import { HrEmptyState } from "@/components/hr/HrEmptyState";
import { ObligationStatusBadge } from "@/components/compliance/ObligationStatusBadge";
import { FormalityKanban } from "./FormalityKanban";
import { FormalityFormModal } from "./FormalityFormModal";
import { computeAnalytics } from "@/lib/compliance/formalities/repository";
import {
  FORMALITIES_STATUS_FILTER,
  FORMALITIES_PRIORITY_FILTER,
  FORMALITIES_PERIOD_FILTER,
  FORMALITIES_CATEGORY_FILTER,
} from "@/lib/compliance/formalities/constants";
import { CATEGORY_LABELS, FORMALITIES_BASE } from "@/lib/compliance/constants";
import type { ClientObligation, ComplianceCategory, ObligationStatus } from "@/lib/compliance/types";
import { cn } from "@/lib/utils";

type Lookups = {
  staff: { id: string; name: string }[];
  clients: { id: string; name: string }[];
};

type Props = {
  canManage: boolean;
  canGenerate: boolean;
  initialLookups?: Lookups;
  initialClientId?: string;
};

type ViewMode =
  | "list"
  | "kanban"
  | "calendar"
  | "analytics"
  | "workload"
  | "late"
  | "monthly"
  | "annual";

export function ObligationsFormalitiesClient({
  canManage,
  canGenerate,
  initialLookups,
  initialClientId,
}: Props) {
  const [obligations, setObligations] = useState<ClientObligation[]>([]);
  const [lookups, setLookups] = useState<Lookups>(
    initialLookups ?? { staff: [], clients: [] }
  );
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<ViewMode>("list");
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<ClientObligation | null>(null);
  const [generating, setGenerating] = useState(false);

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [priority, setPriority] = useState("");
  const [staffId, setStaffId] = useState("");
  const [clientId, setClientId] = useState(initialClientId ?? "");

  useEffect(() => {
    if (initialClientId) setClientId(initialClientId);
  }, [initialClientId]);
  const [category, setCategory] = useState("");
  const [lateOnly, setLateOnly] = useState(false);
  const [completedOnly, setCompletedOnly] = useState(false);
  const [unassignedOnly, setUnassignedOnly] = useState(false);
  const [period, setPeriod] = useState<"all" | "month" | "quarter" | "year">("all");

  const load = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams({ lookups: "1" });
    if (search) params.set("search", search);
    if (status && status !== "all") params.set("status", status);
    if (priority) params.set("priority", priority);
    if (staffId) params.set("assigned_to", staffId);
    if (clientId) params.set("client_id", clientId);
    if (category) params.set("category", category);
    if (lateOnly) params.set("late_only", "1");
    if (completedOnly) params.set("completed_only", "1");
    if (unassignedOnly) params.set("unassigned_only", "1");
    if (period !== "all") params.set("period", period);
    if (view === "late") params.set("late_only", "1");
    if (view === "monthly") params.set("period", "month");
    if (view === "annual") params.set("period", "year");

    const res = await fetch(`/api/admin/obligations-formalites?${params}`);
    const data = await res.json();
    if (data.ok) {
      setObligations(data.obligations ?? []);
      if (data.lookups) setLookups(data.lookups);
    }
    setLoading(false);
  }, [
    search,
    status,
    priority,
    staffId,
    clientId,
    category,
    lateOnly,
    completedOnly,
    unassignedOnly,
    period,
    view,
  ]);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      setLoading(true);
      const params = new URLSearchParams({ lookups: "1" });
      if (search) params.set("search", search);
      if (status && status !== "all") params.set("status", status);
      if (priority) params.set("priority", priority);
      if (staffId) params.set("assigned_to", staffId);
      if (clientId) params.set("client_id", clientId);
      if (category) params.set("category", category);
      if (lateOnly) params.set("late_only", "1");
      if (completedOnly) params.set("completed_only", "1");
      if (unassignedOnly) params.set("unassigned_only", "1");
      if (period !== "all") params.set("period", period);
      if (view === "late") params.set("late_only", "1");
      if (view === "monthly") params.set("period", "month");
      if (view === "annual") params.set("period", "year");

      const res = await fetch(`/api/admin/obligations-formalites?${params}`);
      const data = await res.json();
      if (!cancelled && data.ok) {
        setObligations(data.obligations ?? []);
        if (data.lookups) setLookups(data.lookups);
      }
      if (!cancelled) setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [
    search,
    status,
    priority,
    staffId,
    clientId,
    category,
    lateOnly,
    completedOnly,
    unassignedOnly,
    period,
    view,
  ]);

  const analytics = useMemo(() => computeAnalytics(obligations), [obligations]);

  const calendarItems = useMemo(() => {
    const map = new Map<string, ClientObligation[]>();
    for (const o of obligations) {
      if (!o.dueDate) continue;
      const list = map.get(o.dueDate) ?? [];
      list.push(o);
      map.set(o.dueDate, list);
    }
    return [...map.entries()].sort(([a], [b]) => a.localeCompare(b));
  }, [obligations]);

  async function handleGenerate() {
    if (!canGenerate || !clientId) {
      alert("Sélectionnez un client pour générer les obligations récurrentes.");
      return;
    }
    setGenerating(true);
    try {
      const res = await fetch("/api/admin/obligations-formalites/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ client_id: clientId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Erreur");
      await load();
      alert(`${data.created} obligation(s) créée(s), ${data.skipped} ignorée(s) (doublons).`);
    } catch (e) {
      alert(e instanceof Error ? e.message : "Erreur");
    } finally {
      setGenerating(false);
    }
  }

  async function handleStatusChange(id: string, newStatus: ObligationStatus) {
    const res = await fetch(`/api/admin/obligations-formalites/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: newStatus }),
    });
    if (res.ok) await load();
  }

  const viewButtons: { id: ViewMode; label: string; icon: typeof List }[] = [
    { id: "list", label: "Liste", icon: List },
    { id: "kanban", label: "Kanban", icon: Columns3 },
    { id: "calendar", label: "Calendrier", icon: Calendar },
    { id: "analytics", label: "Analytics", icon: BarChart3 },
    { id: "workload", label: "Charge équipe", icon: Users },
    { id: "late", label: "En retard", icon: List },
    { id: "monthly", label: "Mensuelles", icon: Calendar },
    { id: "annual", label: "Annuelles", icon: Calendar },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative max-w-md flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ccme-muted)]" />
          <input
            type="search"
            placeholder="Rechercher obligation, client, code…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-lg border border-[var(--ccme-border)] py-2 pl-10 pr-3 text-sm"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          {viewButtons.map((v) => (
            <button
              key={v.id}
              type="button"
              onClick={() => setView(v.id)}
              className={cn(
                "inline-flex items-center gap-1 rounded-lg border px-3 py-2 text-sm",
                view === v.id ? "border-[var(--ccme-primary)] bg-[var(--ccme-primary)]/5" : ""
              )}
            >
              <v.icon className="h-4 w-4" />
              {v.label}
            </button>
          ))}
          {canManage && (
            <Link
              href={`${FORMALITIES_BASE}/parametrage`}
              className="inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm hover:bg-white"
            >
              <Settings className="h-4 w-4" />
              Paramétrage
            </Link>
          )}
          {canGenerate && (
            <button
              type="button"
              onClick={() => void handleGenerate()}
              disabled={generating}
              className="inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium hover:bg-white"
            >
              <Sparkles className="h-4 w-4" />
              Générer auto
            </button>
          )}
          {canManage && (
            <button
              type="button"
              onClick={() => {
                setEditItem(null);
                setModalOpen(true);
              }}
              className="inline-flex items-center gap-2 rounded-lg bg-[var(--ccme-primary)] px-4 py-2 text-sm font-medium text-white hover:opacity-90"
            >
              <Plus className="h-4 w-4" />
              Créer une obligation
            </button>
          )}
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="rounded-lg border border-[var(--ccme-border)] px-3 py-1.5 text-sm"
        >
          {FORMALITIES_STATUS_FILTER.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <select
          value={priority}
          onChange={(e) => setPriority(e.target.value)}
          className="rounded-lg border border-[var(--ccme-border)] px-3 py-1.5 text-sm"
        >
          {FORMALITIES_PRIORITY_FILTER.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="rounded-lg border border-[var(--ccme-border)] px-3 py-1.5 text-sm"
        >
          {FORMALITIES_CATEGORY_FILTER.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <select
          value={clientId}
          onChange={(e) => setClientId(e.target.value)}
          className="rounded-lg border border-[var(--ccme-border)] px-3 py-1.5 text-sm"
        >
          <option value="">Tous clients</option>
          {lookups.clients.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <select
          value={staffId}
          onChange={(e) => setStaffId(e.target.value)}
          className="rounded-lg border border-[var(--ccme-border)] px-3 py-1.5 text-sm"
        >
          <option value="">Tous collaborateurs</option>
          {lookups.staff.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
        <select
          value={period}
          onChange={(e) => setPeriod(e.target.value as typeof period)}
          className="rounded-lg border border-[var(--ccme-border)] px-3 py-1.5 text-sm"
        >
          {FORMALITIES_PERIOD_FILTER.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={lateOnly} onChange={(e) => setLateOnly(e.target.checked)} />
          En retard
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={completedOnly}
            onChange={(e) => setCompletedOnly(e.target.checked)}
          />
          Clôturées
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={unassignedOnly}
            onChange={(e) => setUnassignedOnly(e.target.checked)}
          />
          Non assignées
        </label>
      </div>

      {loading ? (
        <p className="py-12 text-center text-sm text-[var(--ccme-muted)]">Chargement…</p>
      ) : obligations.length === 0 ? (
        <HrEmptyState
          title="Aucune obligation ou formalité pour le moment."
          description="Créez une obligation manuellement ou générez les échéances récurrentes à partir du profil client."
          action={
            canManage ? (
              <button
                type="button"
                onClick={() => {
                  setEditItem(null);
                  setModalOpen(true);
                }}
                className="inline-flex items-center gap-2 rounded-lg bg-[var(--ccme-primary)] px-4 py-2 text-sm font-medium text-white"
              >
                <Plus className="h-4 w-4" />
                Créer une obligation
              </button>
            ) : undefined
          }
        />
      ) : view === "kanban" ? (
        <FormalityKanban
          obligations={obligations}
          onSelect={(id) => {
            const o = obligations.find((x) => x.id === id);
            if (o && canManage) {
              setEditItem(o);
              setModalOpen(true);
            }
          }}
          onStatusChange={canManage ? handleStatusChange : undefined}
        />
      ) : view === "calendar" ? (
        <div className="space-y-3 rounded-xl border bg-white p-4">
          {calendarItems.map(([date, items]) => (
            <div key={date} className="border-b pb-3 last:border-0">
              <p className="text-sm font-semibold text-[var(--ccme-primary)]">{date}</p>
              <ul className="mt-2 space-y-1">
                {items.map((o) => (
                  <li key={o.id} className="flex items-center justify-between text-sm">
                    <span>{o.title}</span>
                    <ObligationStatusBadge status={o.status} />
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      ) : view === "analytics" || view === "workload" ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <StatCard label="Total" value={analytics.total} />
          <StatCard label="En retard" value={analytics.late} accent="text-red-600" />
          <StatCard label="Clôturées" value={analytics.completed} accent="text-emerald-600" />
          {Object.entries(analytics.byCategory).map(([cat, n]) => (
            <StatCard
              key={cat}
              label={CATEGORY_LABELS[cat as ComplianceCategory] ?? cat}
              value={n}
            />
          ))}
          {view === "workload" &&
            Object.entries(analytics.byEmployee).map(([id, stats]) => (
              <StatCard
                key={id}
                label={
                  id === "unassigned"
                    ? "Non assigné"
                    : (lookups.staff.find((s) => s.id === id)?.name ?? id)
                }
                value={`${stats.count} (${stats.late} retard)`}
              />
            ))}
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border bg-white shadow-sm">
          <table className="w-full text-sm">
            <thead className="bg-[var(--ccme-surface)] text-left text-xs uppercase text-[var(--ccme-muted)]">
              <tr>
                <th className="px-4 py-3">Obligation</th>
                <th className="px-4 py-3">Catégorie</th>
                <th className="px-4 py-3">Client</th>
                <th className="px-4 py-3">Échéance</th>
                <th className="px-4 py-3">Priorité</th>
                <th className="px-4 py-3">Statut</th>
              </tr>
            </thead>
            <tbody>
              {obligations.map((o) => (
                <tr
                  key={o.id}
                  className={cn(
                    "border-t hover:bg-[var(--ccme-surface)]/40",
                    o.isLate && "bg-red-50/30",
                    canManage && "cursor-pointer"
                  )}
                  onClick={() => {
                    if (canManage) {
                      setEditItem(o);
                      setModalOpen(true);
                    }
                  }}
                >
                  <td className="px-4 py-3 font-medium">{o.title}</td>
                  <td className="px-4 py-3 text-[var(--ccme-muted)]">
                    {CATEGORY_LABELS[o.category]}
                  </td>
                  <td className="px-4 py-3">{o.clientName ?? "—"}</td>
                  <td className="px-4 py-3 tabular-nums">{o.dueDate}</td>
                  <td className="px-4 py-3 capitalize">{o.priority}</td>
                  <td className="px-4 py-3">
                    <ObligationStatusBadge status={o.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <FormalityFormModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSaved={() => void load()}
        lookups={lookups}
        initial={editItem}
        defaultClientId={clientId || initialClientId}
      />
    </div>
  );
}

function StatCard({
  label,
  value,
  accent,
}: {
  label: string;
  value: number | string;
  accent?: string;
}) {
  return (
    <div className="rounded-xl border border-[var(--ccme-border)] bg-white p-4 shadow-sm">
      <p className="text-xs text-[var(--ccme-muted)]">{label}</p>
      <p className={cn("mt-1 text-2xl font-bold", accent ?? "text-[var(--ccme-primary)]")}>
        {value}
      </p>
    </div>
  );
}
