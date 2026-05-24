"use client";

import { HR_TASK_STATUS_COLORS, HR_TASK_STATUS_LABELS } from "@/lib/hr/constants";
import type { HrTaskStatus } from "@/lib/hr/types";
import type { HrTaskRow } from "@/lib/hr/tasks/types";
import { cn } from "@/lib/utils";

const COLUMNS: HrTaskStatus[] = [
  "todo",
  "in_progress",
  "waiting_client",
  "blocked",
  "reviewed",
  "completed",
];

type KanbanBoardProps = {
  tasks: HrTaskRow[];
  onTaskClick?: (id: string) => void;
  onStatusChange?: (taskId: string, status: HrTaskStatus) => void;
};

export function KanbanBoard({ tasks, onTaskClick, onStatusChange }: KanbanBoardProps) {
  return (
    <div className="flex gap-4 overflow-x-auto pb-4">
      {COLUMNS.map((status) => {
        const columnTasks = tasks.filter((t) => t.status === status);
        return (
          <div
            key={status}
            className="min-w-[260px] shrink-0 rounded-xl border border-[var(--ccme-border)] bg-[var(--ccme-surface)]/50"
          >
            <div className="border-b border-[var(--ccme-border)] px-4 py-3">
              <span
                className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${HR_TASK_STATUS_COLORS[status]}`}
              >
                {HR_TASK_STATUS_LABELS[status]}
              </span>
              <span className="ml-2 text-xs text-[var(--ccme-muted)]">{columnTasks.length}</span>
            </div>
            <ul className="space-y-2 p-3">
              {columnTasks.map((task) => (
                <li
                  key={task.id}
                  className={cn(
                    "rounded-lg border bg-white p-3 shadow-sm transition-shadow hover:shadow-md",
                    task.is_late ? "border-red-200" : "border-[var(--ccme-border)]",
                    onTaskClick ? "cursor-pointer" : "cursor-grab active:cursor-grabbing"
                  )}
                  onClick={() => onTaskClick?.(task.id)}
                  onKeyDown={(e) => e.key === "Enter" && onTaskClick?.(task.id)}
                  role={onTaskClick ? "button" : undefined}
                  tabIndex={onTaskClick ? 0 : undefined}
                >
                  <p className="text-sm font-medium text-[var(--ccme-primary)]">{task.title}</p>
                  {task.assignee_name && (
                    <p className="mt-2 text-xs text-[var(--ccme-muted)]">{task.assignee_name}</p>
                  )}
                  <div className="mt-2 flex items-center justify-between gap-2">
                    <span
                      className={`text-xs font-medium ${
                        task.priority === "urgent"
                          ? "text-red-600"
                          : task.priority === "high"
                            ? "text-amber-600"
                            : "text-[var(--ccme-muted)]"
                      }`}
                    >
                      {task.priority}
                    </span>
                    {task.due_date && (
                      <span
                        className={cn(
                          "text-xs",
                          task.is_late ? "font-medium text-red-600" : "text-[var(--ccme-muted)]"
                        )}
                      >
                        {task.due_date}
                      </span>
                    )}
                  </div>
                  {onStatusChange && status !== "completed" && (
                    <select
                      className="mt-2 w-full rounded border border-[var(--ccme-border)] text-xs"
                      value={task.status}
                      onClick={(e) => e.stopPropagation()}
                      onChange={(e) => onStatusChange(task.id, e.target.value as HrTaskStatus)}
                    >
                      {COLUMNS.map((s) => (
                        <option key={s} value={s}>
                          {HR_TASK_STATUS_LABELS[s]}
                        </option>
                      ))}
                    </select>
                  )}
                </li>
              ))}
              {columnTasks.length === 0 && (
                <li className="rounded-lg border border-dashed border-[var(--ccme-border)] px-3 py-6 text-center text-xs text-[var(--ccme-muted)]">
                  Aucune tâche
                </li>
              )}
            </ul>
          </div>
        );
      })}
    </div>
  );
}
