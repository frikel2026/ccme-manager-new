"use client";

import { KANBAN_STATUSES, STATUS_COLORS, STATUS_LABELS } from "@/lib/compliance/constants";
import type { ClientObligation, ObligationStatus } from "@/lib/compliance/types";
import { cn } from "@/lib/utils";

type Props = {
  obligations: ClientObligation[];
  onSelect?: (id: string) => void;
  onStatusChange?: (id: string, status: ObligationStatus) => void;
};

export function FormalityKanban({ obligations, onSelect, onStatusChange }: Props) {
  return (
    <div className="flex gap-4 overflow-x-auto pb-4">
      {KANBAN_STATUSES.map((status) => {
        const column = obligations.filter((o) => o.status === status);
        return (
          <div
            key={status}
            className="min-w-[260px] shrink-0 rounded-xl border border-[var(--ccme-border)] bg-[var(--ccme-surface)]/50"
          >
            <div className="border-b border-[var(--ccme-border)] px-4 py-3">
              <span
                className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${STATUS_COLORS[status]}`}
              >
                {STATUS_LABELS[status]}
              </span>
              <span className="ml-2 text-xs text-[var(--ccme-muted)]">{column.length}</span>
            </div>
            <ul className="space-y-2 p-3">
              {column.map((o) => (
                <li
                  key={o.id}
                  className={cn(
                    "rounded-lg border bg-white p-3 shadow-sm transition-shadow hover:shadow-md",
                    o.isLate ? "border-red-200" : "border-[var(--ccme-border)]",
                    onSelect && "cursor-pointer"
                  )}
                  onClick={() => onSelect?.(o.id)}
                  role={onSelect ? "button" : undefined}
                  tabIndex={onSelect ? 0 : undefined}
                >
                  <p className="text-sm font-medium text-[var(--ccme-primary)]">{o.title}</p>
                  {o.clientName && (
                    <p className="mt-1 text-xs text-[var(--ccme-muted)]">{o.clientName}</p>
                  )}
                  <div className="mt-2 flex items-center justify-between gap-2">
                    <span className="text-xs capitalize text-[var(--ccme-muted)]">{o.priority}</span>
                    {o.dueDate && (
                      <span
                        className={cn(
                          "text-xs",
                          o.isLate ? "font-medium text-red-600" : "text-[var(--ccme-muted)]"
                        )}
                      >
                        {o.dueDate}
                      </span>
                    )}
                  </div>
                  {onStatusChange && (
                    <select
                      className="mt-2 w-full rounded border border-[var(--ccme-border)] px-2 py-1 text-[10px]"
                      value={o.status}
                      onClick={(e) => e.stopPropagation()}
                      onChange={(e) => onStatusChange(o.id, e.target.value as ObligationStatus)}
                    >
                      {KANBAN_STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {STATUS_LABELS[s]}
                        </option>
                      ))}
                    </select>
                  )}
                </li>
              ))}
            </ul>
          </div>
        );
      })}
    </div>
  );
}
