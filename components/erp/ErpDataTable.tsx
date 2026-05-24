"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export type ErpColumn<T> = {
  key: string;
  header: string;
  render: (row: T) => ReactNode;
  className?: string;
};

type Props<T> = {
  data: T[];
  columns: ErpColumn<T>[];
  keyField: keyof T & string;
  empty?: ReactNode;
  stickyHeader?: boolean;
};

export function ErpDataTable<T extends object>({
  data,
  columns,
  keyField,
  empty,
  stickyHeader = true,
}: Props<T>) {
  if (data.length === 0 && empty) return <>{empty}</>;

  return (
    <div className="overflow-hidden rounded-[var(--radius-lg)] border border-[var(--ccme-border)] bg-white shadow-[var(--shadow-card)]">
      <div className="overflow-x-auto executive-scroll">
        <table className="w-full min-w-[560px] text-[13px]">
          <thead
            className={cn(
              "border-b border-[var(--ccme-border)] bg-[var(--ccme-surface)]",
              stickyHeader && "sticky top-0 z-10"
            )}
          >
            <tr>
              {columns.map((c) => (
                <th
                  key={c.key}
                  className={cn(
                    "px-5 py-3.5 text-left text-[10.5px] font-semibold uppercase tracking-wider text-[var(--ccme-muted)]",
                    c.className
                  )}
                >
                  {c.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--ccme-border)]">
            {data.map((row) => (
              <tr
                key={String(row[keyField])}
                className="transition-colors hover:bg-[var(--ccme-surface)]/60"
              >
                {columns.map((c) => (
                  <td key={c.key} className={cn("px-5 py-4 text-[var(--ccme-primary)]", c.className)}>
                    {c.render(row)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
