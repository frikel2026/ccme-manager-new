"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { HR_TASK_STATUS_LABELS } from "@/lib/hr/constants";
import type { EmployeeTaskStats } from "@/lib/hr/tasks/types";
import type { HrTaskRow } from "@/lib/hr/tasks/types";

type Props = { staffId: string };

export function EmployeeTasksPanel({ staffId }: Props) {
  const [stats, setStats] = useState<EmployeeTaskStats | null>(null);
  const [tasks, setTasks] = useState<HrTaskRow[]>([]);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const res = await fetch(`/api/admin/hr/tasks?staff_id=${staffId}`);
      const data = await res.json();
      if (!cancelled && data.ok) {
        const rows = data.tasks as HrTaskRow[];
        setTasks(rows.slice(0, 8));
        const active = rows.filter(
          (t) => !["completed", "cancelled", "archived"].includes(t.status)
        );
        const completed = rows.filter((t) => t.status === "completed");
        const late = active.filter((t) => t.is_late);
        const by_type: Record<string, number> = {};
        for (const t of rows) by_type[t.task_type] = (by_type[t.task_type] ?? 0) + 1;
        setStats({
          assigned: active.length,
          completed: completed.length,
          late: late.length,
          spent_minutes: rows.reduce((a, t) => a + t.spent_minutes, 0),
          by_type,
        });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [staffId]);

  if (!stats) return null;

  return (
    <div className="mt-8 rounded-xl border border-[var(--ccme-border)] bg-white p-6 shadow-sm">
      <div className="flex items-center justify-between gap-4">
        <h3 className="text-sm font-semibold text-[var(--ccme-primary)]">Tâches & missions</h3>
        <Link href={`/admin/hr/tasks-internal?staff_id=${staffId}`} className="text-xs text-[var(--ccme-accent)] hover:underline">
          Voir tout
        </Link>
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-4">
        <div className="rounded-lg bg-[var(--ccme-surface)] px-3 py-2">
          <p className="text-xs text-[var(--ccme-muted)]">En cours</p>
          <p className="text-xl font-semibold">{stats.assigned}</p>
        </div>
        <div className="rounded-lg bg-[var(--ccme-surface)] px-3 py-2">
          <p className="text-xs text-[var(--ccme-muted)]">Terminées</p>
          <p className="text-xl font-semibold">{stats.completed}</p>
        </div>
        <div className="rounded-lg bg-[var(--ccme-surface)] px-3 py-2">
          <p className="text-xs text-[var(--ccme-muted)]">En retard</p>
          <p className="text-xl font-semibold text-red-600">{stats.late}</p>
        </div>
        <div className="rounded-lg bg-[var(--ccme-surface)] px-3 py-2">
          <p className="text-xs text-[var(--ccme-muted)]">Temps passé</p>
          <p className="text-xl font-semibold">{stats.spent_minutes} min</p>
        </div>
      </div>
      {tasks.length > 0 && (
        <ul className="mt-4 divide-y divide-[var(--ccme-border)]">
          {tasks.map((t) => (
            <li key={t.id} className="flex justify-between gap-2 py-2 text-sm">
              <span className="font-medium text-[var(--ccme-primary)]">{t.title}</span>
              <span className="text-xs text-[var(--ccme-muted)]">{HR_TASK_STATUS_LABELS[t.status]}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
