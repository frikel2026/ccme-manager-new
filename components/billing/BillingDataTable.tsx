"use client";

import { useMemo, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, ChevronUp, Download, MoreHorizontal, Search } from "lucide-react";
import { BillingEmptyState } from "@/components/billing/ui/BillingEmptyState";
import { BillingButton } from "@/components/billing/ui/BillingButton";
import { cn } from "@/lib/utils";

type Column<T> = {
  key: string;
  header: string;
  render: (row: T) => ReactNode;
  sortValue?: (row: T) => string | number;
  /** Plain text for CSV export */
  exportValue?: (row: T) => string;
};

export type BillingFilterOption = { value: string; label: string };

type Props<T extends { id: string }> = {
  data: T[];
  columns: Column<T>[];
  searchFields?: string[];
  filterField?: keyof T & string;
  filterOptions?: BillingFilterOption[];
  emptyTitle?: string;
  emptyDescription?: string;
  emptyActionLabel?: string;
  onEmptyAction?: () => void;
  emptyTips?: string[];
  actions?: ReactNode;
  pageSize?: number;
  mobileTitleKey?: keyof T & string;
  mobileSubtitleKey?: keyof T & string;
  exportFileName?: string;
};

function searchTextFromRow(row: Record<string, unknown>, fields: string[]): string {
  return fields.map((f) => String(row[f] ?? "")).join(" ");
}

function downloadCsv(filename: string, headers: string[], rows: string[][]) {
  const escape = (v: string) => `"${v.replace(/"/g, '""')}"`;
  const lines = [headers.map(escape).join(","), ...rows.map((r) => r.map(escape).join(","))];
  const blob = new Blob(["\uFEFF" + lines.join("\n")], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function BillingDataTable<T extends { id: string }>({
  data,
  columns,
  searchFields,
  emptyTitle = "Aucune donnée",
  emptyDescription = "Commencez par créer un premier enregistrement ou ajustez vos filtres.",
  emptyActionLabel,
  onEmptyAction,
  emptyTips,
  actions,
  pageSize = 10,
  filterField,
  filterOptions,
  mobileTitleKey,
  mobileSubtitleKey,
  exportFileName = "export-facturation.csv",
}: Props<T>) {
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string | null>(null);
  const [sortKey, setSortKey] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
  const [page, setPage] = useState(0);

  const filtered = useMemo(() => {
    let rows = data;
    if (statusFilter && filterField) {
      rows = rows.filter((row) => String(row[filterField]) === statusFilter);
    }
    if (!query.trim() || !searchFields?.length) return rows;
    const q = query.toLowerCase();
    return rows.filter((row) =>
      searchTextFromRow(row as Record<string, unknown>, searchFields).toLowerCase().includes(q)
    );
  }, [data, query, searchFields, statusFilter, filterField]);

  const sorted = useMemo(() => {
    if (!sortKey) return filtered;
    const col = columns.find((c) => c.key === sortKey);
    if (!col?.sortValue) return filtered;
    return [...filtered].sort((a, b) => {
      const av = col.sortValue!(a);
      const bv = col.sortValue!(b);
      const cmp = av < bv ? -1 : av > bv ? 1 : 0;
      return sortDir === "asc" ? cmp : -cmp;
    });
  }, [filtered, sortKey, sortDir, columns]);

  const pageCount = Math.max(1, Math.ceil(sorted.length / pageSize));
  const safePage = Math.min(page, pageCount - 1);
  const paged = sorted.slice(safePage * pageSize, safePage * pageSize + pageSize);

  const exportColumns = columns.filter((c) => c.key !== "actions" && c.exportValue);

  function handleExport() {
    if (!exportColumns.length) return;
    const headers = exportColumns.map((c) => c.header);
    const rows = sorted.map((row) => exportColumns.map((c) => c.exportValue!(row)));
    downloadCsv(exportFileName, headers, rows);
  }

  function toggleSort(key: string) {
    const col = columns.find((c) => c.key === key);
    if (!col?.sortValue) return;
    if (sortKey === key) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    else {
      setSortKey(key);
      setSortDir("asc");
    }
    setPage(0);
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 rounded-[var(--billing-radius)] border border-[var(--billing-border)] bg-[var(--billing-card)] p-3 shadow-[var(--billing-shadow-sm)] lg:flex-row lg:items-center lg:justify-between">
        <div className="relative max-w-md flex-1">
          <Search
            className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--billing-text-muted)]"
            strokeWidth={1.5}
          />
          <input
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(0);
            }}
            placeholder="Rechercher..."
            className="h-10 w-full rounded-[var(--billing-radius)] border border-[var(--billing-border)] bg-[var(--billing-bg)] py-2 pl-10 pr-3 text-[13px] text-[var(--billing-text)] outline-none transition focus:border-[var(--billing-navy)]/25 focus:ring-2 focus:ring-[var(--billing-navy)]/8"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {exportColumns.length > 0 && sorted.length > 0 && (
            <BillingButton variant="secondary" size="sm" onClick={handleExport}>
              <Download className="h-3.5 w-3.5" />
              Exporter
            </BillingButton>
          )}
          {actions}
        </div>
      </div>

      {filterOptions && filterOptions.length > 0 && (
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              setStatusFilter(null);
              setPage(0);
            }}
            className={cn(
              "rounded-full px-3.5 py-1.5 text-[11px] font-semibold transition-all duration-200",
              statusFilter === null
                ? "bg-[var(--billing-navy)] text-white shadow-sm"
                : "bg-[var(--billing-card)] text-[var(--billing-text-muted)] ring-1 ring-[var(--billing-border)] hover:text-[var(--billing-text)] hover:shadow-sm"
            )}
          >
            Tous
          </button>
          {filterOptions.map((f) => (
            <button
              key={f.value}
              type="button"
              onClick={() => {
                setStatusFilter(f.value);
                setPage(0);
              }}
              className={cn(
                "rounded-full px-3.5 py-1.5 text-[11px] font-semibold transition-all duration-200",
                statusFilter === f.value
                  ? "bg-[var(--billing-navy)] text-white shadow-sm"
                  : "bg-[var(--billing-card)] text-[var(--billing-text-muted)] ring-1 ring-[var(--billing-border)] hover:text-[var(--billing-text)] hover:shadow-sm"
              )}
            >
              {f.label}
            </button>
          ))}
        </div>
      )}

      {sorted.length === 0 ? (
        <BillingEmptyState
          title={emptyTitle}
          description={emptyDescription}
          actionLabel={emptyActionLabel}
          onAction={onEmptyAction}
          tips={emptyTips}
        />
      ) : (
        <>
          <div className="space-y-3 lg:hidden">
            {paged.map((row) => (
              <motion.div
                key={row.id}
                layout
                className="rounded-[var(--billing-radius-lg)] border border-[var(--billing-border)] bg-[var(--billing-gradient-card)] p-4 shadow-[var(--billing-shadow-sm)] transition hover:shadow-[var(--billing-shadow-md)]"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold text-[var(--billing-text)]">
                      {mobileTitleKey ? String(row[mobileTitleKey] ?? "—") : row.id}
                    </p>
                    {mobileSubtitleKey && (
                      <p className="mt-0.5 text-[12px] text-[var(--billing-text-muted)]">
                        {String(row[mobileSubtitleKey] ?? "")}
                      </p>
                    )}
                  </div>
                  {columns.find((c) => c.key === "status")?.render(row)}
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2 border-t border-[var(--billing-border)] pt-3 text-[12px]">
                  {columns
                    .filter((c) => !["actions", "status"].includes(c.key))
                    .slice(0, 4)
                    .map((c) => (
                      <div key={c.key}>
                        <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--billing-text-muted)]">
                          {c.header}
                        </p>
                        <p className="mt-0.5 font-medium">{c.render(row)}</p>
                      </div>
                    ))}
                </div>
                {columns.find((c) => c.key === "actions") && (
                  <div className="mt-3 flex justify-end border-t border-[var(--billing-border)] pt-3">
                    {columns.find((c) => c.key === "actions")!.render(row)}
                  </div>
                )}
              </motion.div>
            ))}
          </div>

          <div className="hidden overflow-hidden rounded-[var(--billing-radius-lg)] border border-[var(--billing-border)] bg-[var(--billing-card)] shadow-[var(--billing-shadow-md)] lg:block">
            <div className="overflow-x-auto executive-scroll">
              <table className="w-full min-w-[640px] text-[13px]">
                <thead className="sticky top-0 z-10 border-b border-[var(--billing-border)] bg-[var(--billing-bg)]/95 backdrop-blur-sm">
                  <tr>
                    {columns.map((c) => (
                      <th
                        key={c.key}
                        className="px-4 py-3.5 text-left text-[10px] font-semibold uppercase tracking-wider text-[var(--billing-text-muted)]"
                      >
                        <button
                          type="button"
                          disabled={!c.sortValue}
                          onClick={() => toggleSort(c.key)}
                          className={cn(
                            "inline-flex items-center gap-1 transition-colors",
                            c.sortValue && "cursor-pointer hover:text-[var(--billing-navy)]"
                          )}
                        >
                          {c.header}
                          {sortKey === c.key &&
                            (sortDir === "asc" ? (
                              <ChevronUp className="h-3 w-3" />
                            ) : (
                              <ChevronDown className="h-3 w-3" />
                            ))}
                        </button>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {paged.map((row, i) => (
                    <tr
                      key={row.id}
                      className={cn(
                        "border-b border-[var(--billing-border)] transition-all duration-150 last:border-0",
                        "hover:bg-[var(--billing-hover)] hover:shadow-[inset_3px_0_0_var(--billing-navy)]",
                        i % 2 === 1 && "bg-[var(--billing-zebra)]"
                      )}
                    >
                      {columns.map((c) => (
                        <td key={c.key} className="px-4 py-3.5 text-[var(--billing-text)]">
                          {c.render(row)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--billing-radius)] border border-[var(--billing-border)] bg-[var(--billing-card)] px-4 py-3 text-[11px] text-[var(--billing-text-muted)] shadow-sm">
            <span className="font-medium">
              {sorted.length} résultat(s) · page {safePage + 1}/{pageCount}
            </span>
            <div className="flex gap-1">
              <BillingButton
                variant="secondary"
                size="sm"
                disabled={safePage === 0}
                onClick={() => setPage((p) => p - 1)}
              >
                Préc.
              </BillingButton>
              <BillingButton
                variant="secondary"
                size="sm"
                disabled={safePage >= pageCount - 1}
                onClick={() => setPage((p) => p + 1)}
              >
                Suiv.
              </BillingButton>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

/** Compact row actions menu — anchored to the trigger button, escapes overflow:hidden */
export function BillingRowActions({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const btnRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ top: number; right: number } | null>(null);

  function handleToggle() {
    if (!open && btnRef.current) {
      const rect = btnRef.current.getBoundingClientRect();
      const viewportH = window.innerHeight;
      const viewportW = window.innerWidth;

      const spaceBelow = viewportH - rect.bottom - 16;
      const spaceAbove = rect.top - 16;

      let top: number;
      if (spaceBelow >= 200 || spaceBelow >= spaceAbove) {
        top = rect.bottom + 6;
      } else {
        top = Math.max(8, rect.top - Math.min(spaceAbove, 420) - 6);
      }

      const right = viewportW - rect.right;
      setPos({ top, right: Math.max(8, right) });
    }
    setOpen((o) => !o);
  }

  return (
    <div className="relative">
      <button
        ref={btnRef}
        type="button"
        onClick={handleToggle}
        className={cn(
          "rounded-lg p-1.5 text-[var(--billing-text-muted)] transition-all duration-200",
          open && "bg-[var(--billing-navy)]/8 text-[var(--billing-navy)]",
          "hover:bg-[var(--billing-hover)] hover:text-[var(--billing-text)]"
        )}
      >
        <MoreHorizontal className="h-4 w-4" />
      </button>
      <AnimatePresence>
        {open && pos && (
          <>
            <button type="button" className="fixed inset-0 z-[9998]" aria-label="Fermer" onClick={() => setOpen(false)} />
            <motion.div
              ref={menuRef}
              initial={{ opacity: 0, scale: 0.95, y: -4 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: -4 }}
              transition={{ duration: 0.15 }}
              style={{ top: pos.top, right: pos.right }}
              className="fixed z-[9999] w-[240px] max-w-[calc(100vw-32px)] max-h-[calc(100vh-32px)] overflow-y-auto rounded-xl border border-[var(--billing-border)] bg-[var(--billing-card)] py-1 shadow-[var(--billing-shadow-lg)] backdrop-blur-sm"
            >
              <div onClick={() => setOpen(false)}>{children}</div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
