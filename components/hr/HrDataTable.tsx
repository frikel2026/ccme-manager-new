import type { ReactNode } from "react";

type Column<T> = {
  key: string;
  header: string;
  render: (row: T) => ReactNode;
};

type HrDataTableProps<T> = {
  columns: Column<T>[];
  data: T[];
  emptyMessage?: string;
};

export function HrDataTable<T extends { id: string }>({
  columns,
  data,
  emptyMessage = "Aucune donnée",
}: HrDataTableProps<T>) {
  if (data.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-[var(--ccme-border)] bg-[var(--ccme-surface)]/30 px-6 py-12 text-center text-sm text-[var(--ccme-muted)]">
        {emptyMessage}
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-[var(--ccme-border)] bg-white shadow-sm">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="sticky top-0 bg-[var(--ccme-surface)]">
            <tr>
              {columns.map((col) => (
                <th
                  key={col.key}
                  className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-[var(--ccme-muted)]"
                >
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--ccme-border)]">
            {data.map((row) => (
              <tr key={row.id} className="transition-colors hover:bg-[var(--ccme-surface)]/50">
                {columns.map((col) => (
                  <td key={col.key} className="px-4 py-3 text-[var(--ccme-primary)]">
                    {col.render(row)}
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
