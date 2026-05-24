"use client";

import { useEffect, useState } from "react";
import { X, Trash2, Pencil, Clock } from "lucide-react";
import { HR_TASK_STATUS_LABELS } from "@/lib/hr/constants";
import { HR_TASK_TYPE_LABELS, HR_PRIORITY_LABELS } from "@/lib/hr/tasks/constants";
import type { HrTaskRow, HrTaskComment, HrTaskActivity } from "@/lib/hr/tasks/types";

type Props = {
  taskId: string;
  canManage: boolean;
  onClose: () => void;
  onUpdated: () => void;
  onEdit: (task: HrTaskRow) => void;
};

export function TaskDetailPanel({ taskId, canManage, onClose, onUpdated, onEdit }: Props) {
  const [task, setTask] = useState<HrTaskRow | null>(null);
  const [comments, setComments] = useState<HrTaskComment[]>([]);
  const [activity, setActivity] = useState<HrTaskActivity[]>([]);
  const [comment, setComment] = useState("");
  const [minutes, setMinutes] = useState("30");
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    const res = await fetch(`/api/admin/hr/tasks/${taskId}`);
    const data = await res.json();
    if (data.ok) {
      setTask(data.task);
      setComments(data.comments ?? []);
      setActivity(data.activity ?? []);
    }
    setLoading(false);
  }

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      setLoading(true);
      const res = await fetch(`/api/admin/hr/tasks/${taskId}`);
      const data = await res.json();
      if (!cancelled && data.ok) {
        setTask(data.task);
        setComments(data.comments ?? []);
        setActivity(data.activity ?? []);
      }
      if (!cancelled) setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [taskId]);

  async function addComment() {
    if (!comment.trim()) return;
    await fetch(`/api/admin/hr/tasks/${taskId}/comments`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ comment }),
    });
    setComment("");
    await load();
    onUpdated();
  }

  async function recordTime() {
    const res = await fetch(`/api/admin/hr/tasks/${taskId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ record_time_minutes: Number(minutes) }),
    });
    if (res.ok) {
      await load();
      onUpdated();
    }
  }

  async function markComplete() {
    await fetch(`/api/admin/hr/tasks/${taskId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "completed" }),
    });
    onUpdated();
    onClose();
  }

  async function handleDelete() {
    if (!confirm("Supprimer cette tâche ?")) return;
    await fetch(`/api/admin/hr/tasks/${taskId}`, { method: "DELETE" });
    onUpdated();
    onClose();
  }

  return (
    <div className="fixed inset-y-0 right-0 z-[85] w-full max-w-md border-l border-[var(--ccme-border)] bg-white shadow-2xl">
      <div className="flex h-full flex-col">
        <header className="flex items-center justify-between border-b border-[var(--ccme-border)] px-4 py-3">
          <h2 className="font-semibold text-[var(--ccme-primary)]">Détail tâche</h2>
          <button type="button" onClick={onClose} className="rounded-lg p-1 hover:bg-[var(--ccme-surface)]">
            <X className="h-5 w-5" />
          </button>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto p-4">
          {loading || !task ? (
            <p className="text-sm text-[var(--ccme-muted)]">Chargement…</p>
          ) : (
            <>
              <h3 className="text-lg font-semibold text-[var(--ccme-primary)]">{task.title}</h3>
              {task.is_late && (
                <span className="mt-2 inline-block rounded-full bg-red-100 px-2 py-0.5 text-xs text-red-800">
                  En retard
                </span>
              )}
              {task.description && (
                <p className="mt-3 text-sm text-[var(--ccme-muted)]">{task.description}</p>
              )}
              <dl className="mt-4 grid gap-2 text-sm">
                <div>
                  <dt className="text-[var(--ccme-muted)]">Statut</dt>
                  <dd>{HR_TASK_STATUS_LABELS[task.status]}</dd>
                </div>
                <div>
                  <dt className="text-[var(--ccme-muted)]">Type</dt>
                  <dd>{HR_TASK_TYPE_LABELS[task.task_type] ?? task.task_type}</dd>
                </div>
                <div>
                  <dt className="text-[var(--ccme-muted)]">Priorité</dt>
                  <dd>{HR_PRIORITY_LABELS[task.priority]}</dd>
                </div>
                <div>
                  <dt className="text-[var(--ccme-muted)]">Assigné</dt>
                  <dd>{task.assignee_name ?? "—"}</dd>
                </div>
                <div>
                  <dt className="text-[var(--ccme-muted)]">Échéance</dt>
                  <dd>{task.due_date ?? "—"}</dd>
                </div>
                <div>
                  <dt className="text-[var(--ccme-muted)]">Temps passé</dt>
                  <dd>
                    {task.spent_minutes} min / {task.estimated_minutes} min estimés
                  </dd>
                </div>
              </dl>

              {canManage && (
                <div className="mt-6 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => onEdit(task)}
                    className="inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 text-sm"
                  >
                    <Pencil className="h-3 w-3" /> Modifier
                  </button>
                  <button
                    type="button"
                    onClick={() => void markComplete()}
                    className="rounded-lg bg-emerald-600 px-3 py-1.5 text-sm text-white"
                  >
                    Terminer
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDelete()}
                    className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-3 py-1.5 text-sm text-red-700"
                  >
                    <Trash2 className="h-3 w-3" /> Supprimer
                  </button>
                </div>
              )}

              {canManage && (
                <div className="mt-6 rounded-lg border border-[var(--ccme-border)] p-3">
                  <p className="text-xs font-semibold text-[var(--ccme-muted)]">Enregistrer du temps</p>
                  <div className="mt-2 flex gap-2">
                    <input
                      type="number"
                      min={1}
                      value={minutes}
                      onChange={(e) => setMinutes(e.target.value)}
                      className="w-20 rounded border px-2 py-1 text-sm"
                    />
                    <span className="self-center text-sm">min</span>
                    <button
                      type="button"
                      onClick={() => void recordTime()}
                      className="inline-flex items-center gap-1 rounded-lg bg-[var(--ccme-accent)] px-3 py-1 text-sm text-white"
                    >
                      <Clock className="h-3 w-3" /> Timesheet
                    </button>
                  </div>
                </div>
              )}

              <div className="mt-6">
                <p className="text-xs font-semibold uppercase text-[var(--ccme-muted)]">Commentaires</p>
                <ul className="mt-2 space-y-2">
                  {comments.map((c) => (
                    <li key={c.id} className="rounded-lg bg-[var(--ccme-surface)] px-3 py-2 text-sm">
                      <p className="text-xs text-[var(--ccme-muted)]">{c.author_name ?? "Utilisateur"}</p>
                      <p>{c.comment}</p>
                    </li>
                  ))}
                </ul>
                {canManage && (
                  <div className="mt-2 flex gap-2">
                    <input
                      className="flex-1 rounded-lg border px-3 py-2 text-sm"
                      placeholder="Ajouter un commentaire…"
                      value={comment}
                      onChange={(e) => setComment(e.target.value)}
                    />
                    <button type="button" onClick={() => void addComment()} className="btn-secondary text-sm">
                      Envoyer
                    </button>
                  </div>
                )}
              </div>

              {activity.length > 0 && (
                <div className="mt-6">
                  <p className="text-xs font-semibold uppercase text-[var(--ccme-muted)]">Historique</p>
                  <ul className="mt-2 space-y-1 text-xs text-[var(--ccme-muted)]">
                    {activity.slice(0, 8).map((a) => (
                      <li key={a.id}>
                        {a.action}
                        {a.old_value && a.new_value ? `: ${a.old_value} → ${a.new_value}` : ""}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
