"use client";

import { useCallback, useEffect, useState } from "react";
import { Plus, Search, Sparkles, List, Columns3 } from "lucide-react";
import { KanbanBoard } from "@/components/hr/KanbanBoard";
import { HrEmptyState } from "@/components/hr/HrEmptyState";
import { HrDataTable } from "@/components/hr/HrDataTable";
import { TaskFormModal } from "./TaskFormModal";
import { TaskDetailPanel } from "./TaskDetailPanel";
import { HR_TASK_TYPES, HR_STATUS_FILTER_OPTIONS } from "@/lib/hr/tasks/constants";
import { HR_TASK_PRIORITIES } from "@/lib/hr/types";
import { HR_PRIORITY_LABELS, HR_TASK_TYPE_LABELS } from "@/lib/hr/tasks/constants";
import { HR_TASK_STATUS_LABELS } from "@/lib/hr/constants";
import type { HrTaskRow, HrTaskLookups } from "@/lib/hr/tasks/types";
import { cn } from "@/lib/utils";

type Props = {
  canManage: boolean;
  canGenerate: boolean;
  initialLookups?: HrTaskLookups;
};

export function HrTasksClient({ canManage, canGenerate, initialLookups }: Props) {
  const [tasks, setTasks] = useState<HrTaskRow[]>([]);
  const [lookups, setLookups] = useState<HrTaskLookups>(initialLookups ?? { staff: [], clients: [] });
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<"kanban" | "list">("kanban");
  const [modalOpen, setModalOpen] = useState(false);
  const [editTask, setEditTask] = useState<HrTaskRow | null>(null);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [generating, setGenerating] = useState(false);

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [priority, setPriority] = useState("");
  const [staffId, setStaffId] = useState("");
  const [clientId, setClientId] = useState("");
  const [taskType, setTaskType] = useState("");
  const [lateOnly, setLateOnly] = useState(false);
  const [period, setPeriod] = useState<"all" | "week" | "month">("all");

  const load = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams({ lookups: "1" });
    if (search) params.set("search", search);
    if (status) params.set("status", status);
    if (priority) params.set("priority", priority);
    if (staffId) params.set("staff_id", staffId);
    if (clientId) params.set("client_id", clientId);
    if (taskType) params.set("task_type", taskType);
    if (lateOnly) params.set("late_only", "1");
    if (period !== "all") params.set("period", period);

    const res = await fetch(`/api/admin/hr/tasks?${params}`);
    const data = await res.json();
    if (data.ok) {
      setTasks(data.tasks ?? []);
      if (data.lookups) setLookups(data.lookups);
    }
    setLoading(false);
  }, [search, status, priority, staffId, clientId, taskType, lateOnly, period]);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      setLoading(true);
      const params = new URLSearchParams({ lookups: "1" });
      if (search) params.set("search", search);
      if (status) params.set("status", status);
      if (priority) params.set("priority", priority);
      if (staffId) params.set("staff_id", staffId);
      if (clientId) params.set("client_id", clientId);
      if (taskType) params.set("task_type", taskType);
      if (lateOnly) params.set("late_only", "1");
      if (period !== "all") params.set("period", period);
      const res = await fetch(`/api/admin/hr/tasks?${params}`);
      const data = await res.json();
      if (!cancelled && data.ok) {
        setTasks(data.tasks ?? []);
        if (data.lookups) setLookups(data.lookups);
      }
      if (!cancelled) setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [search, status, priority, staffId, clientId, taskType, lateOnly, period]);

  async function handleGenerate() {
    if (!canGenerate) return;
    setGenerating(true);
    try {
      const res = await fetch("/api/admin/hr/tasks/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sources: ["obligations", "payroll"] }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Erreur");
      await load();
      alert(`${data.created} tâche(s) créée(s), ${data.skipped} ignorée(s) (doublons).`);
    } catch (e) {
      alert(e instanceof Error ? e.message : "Erreur");
    } finally {
      setGenerating(false);
    }
  }

  async function handleStatusChange(taskId: string, newStatus: string) {
    const res = await fetch(`/api/admin/hr/tasks/${taskId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: newStatus }),
    });
    if (res.ok) await load();
  }

  function openCreate() {
    setEditTask(null);
    setModalOpen(true);
  }

  function openEdit(task: HrTaskRow) {
    setEditTask(task);
    setModalOpen(true);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ccme-muted)]" />
          <input
            type="search"
            placeholder="Rechercher une tâche…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-lg border border-[var(--ccme-border)] py-2 pl-10 pr-3 text-sm"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setView("kanban")}
            className={cn(
              "inline-flex items-center gap-1 rounded-lg border px-3 py-2 text-sm",
              view === "kanban" ? "border-[var(--ccme-primary)] bg-[var(--ccme-primary)]/5" : ""
            )}
          >
            <Columns3 className="h-4 w-4" /> Kanban
          </button>
          <button
            type="button"
            onClick={() => setView("list")}
            className={cn(
              "inline-flex items-center gap-1 rounded-lg border px-3 py-2 text-sm",
              view === "list" ? "border-[var(--ccme-primary)] bg-[var(--ccme-primary)]/5" : ""
            )}
          >
            <List className="h-4 w-4" /> Liste
          </button>
          {canGenerate && (
            <button
              type="button"
              onClick={() => void handleGenerate()}
              disabled={generating}
              className="inline-flex items-center gap-2 rounded-lg border border-[var(--ccme-border)] px-3 py-2 text-sm font-medium hover:bg-white"
            >
              <Sparkles className="h-4 w-4" />
              Générer auto
            </button>
          )}
          {canManage && (
            <button
              type="button"
              onClick={openCreate}
              className="inline-flex items-center gap-2 rounded-lg bg-[var(--ccme-primary)] px-4 py-2 text-sm font-medium text-white hover:opacity-90"
            >
              <Plus className="h-4 w-4" />
              Nouvelle tâche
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
          {HR_STATUS_FILTER_OPTIONS.map((o) => (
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
          <option value="">Toutes priorités</option>
          {HR_TASK_PRIORITIES.map((p) => (
            <option key={p} value={p}>
              {HR_PRIORITY_LABELS[p]}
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
          value={taskType}
          onChange={(e) => setTaskType(e.target.value)}
          className="rounded-lg border border-[var(--ccme-border)] px-3 py-1.5 text-sm"
        >
          <option value="">Tous types</option>
          {HR_TASK_TYPES.map((t) => (
            <option key={t.value} value={t.value}>
              {t.label}
            </option>
          ))}
        </select>
        <select
          value={period}
          onChange={(e) => setPeriod(e.target.value as typeof period)}
          className="rounded-lg border border-[var(--ccme-border)] px-3 py-1.5 text-sm"
        >
          <option value="all">Toutes périodes</option>
          <option value="week">Semaine en cours</option>
          <option value="month">Mois en cours</option>
        </select>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={lateOnly} onChange={(e) => setLateOnly(e.target.checked)} />
          En retard
        </label>
      </div>

      {loading ? (
        <p className="py-12 text-center text-sm text-[var(--ccme-muted)]">Chargement…</p>
      ) : tasks.length === 0 ? (
        <HrEmptyState
          title="Aucune tâche pour le moment"
          description="Créez votre première tâche ou générez-les automatiquement depuis les obligations et la paie."
          action={
            canManage ? (
              <button
                type="button"
                onClick={openCreate}
                className="inline-flex items-center gap-2 rounded-lg bg-[var(--ccme-primary)] px-4 py-2 text-sm font-medium text-white"
              >
                <Plus className="h-4 w-4" />
                Créer la première tâche
              </button>
            ) : undefined
          }
        />
      ) : view === "kanban" ? (
        <KanbanBoard
          tasks={tasks}
          onTaskClick={(id) => setDetailId(id)}
          onStatusChange={canManage ? handleStatusChange : undefined}
        />
      ) : (
        <HrDataTable
          data={tasks}
          columns={[
            { key: "title", header: "Tâche", render: (r) => r.title },
            {
              key: "type",
              header: "Type",
              render: (r) => HR_TASK_TYPE_LABELS[r.task_type] ?? r.task_type,
            },
            {
              key: "status",
              header: "Statut",
              render: (r) => HR_TASK_STATUS_LABELS[r.status],
            },
            {
              key: "prio",
              header: "Priorité",
              render: (r) => HR_PRIORITY_LABELS[r.priority],
            },
            { key: "who", header: "Assigné", render: (r) => r.assignee_name ?? "—" },
            { key: "due", header: "Échéance", render: (r) => r.due_date ?? "—" },
            {
              key: "time",
              header: "Temps",
              render: (r) => `${r.spent_minutes} / ${r.estimated_minutes} min`,
            },
          ]}
        />
      )}

      <TaskFormModal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditTask(null);
        }}
        onSaved={() => void load()}
        lookups={lookups}
        initial={editTask}
      />

      {detailId && (
        <TaskDetailPanel
          taskId={detailId}
          canManage={canManage}
          onClose={() => setDetailId(null)}
          onUpdated={() => void load()}
          onEdit={(t) => {
            setDetailId(null);
            openEdit(t);
          }}
        />
      )}
    </div>
  );
}
