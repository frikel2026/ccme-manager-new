"use client";

import { useState } from "react";
import Link from "next/link";

interface LogEntry {
  id: string;
  user_id: string;
  user_name: string;
  action: string;
  module: string;
  entity_id: string;
  description: string;
  ip_address: string;
  created_at: string;
}

const ACTION_COLORS: Record<string, string> = {
  CREATE: "bg-blue-100 text-blue-700",
  UPDATE: "bg-gray-100 text-gray-700",
  DELETE: "bg-red-100 text-red-700",
  LOGIN: "bg-green-100 text-green-700",
  EXPORT: "bg-amber-100 text-amber-700",
};

const MODULES = ["Clients", "Facturation", "Cabinet", "RH", "Juridique", "Missions", "Système"];
const ACTIONS = ["CREATE", "UPDATE", "DELETE", "LOGIN", "EXPORT"];

interface Props {
  initialLogs: Array<Record<string, unknown>>;
}

export function AuditLogsClient({ initialLogs }: Props) {
  const [logs] = useState(initialLogs as unknown as LogEntry[]);
  const [filterModule, setFilterModule] = useState("");
  const [filterAction, setFilterAction] = useState("");
  const [search, setSearch] = useState("");

  const filtered = logs.filter((log) => {
    if (filterModule && log.module !== filterModule) return false;
    if (filterAction && log.action !== filterAction) return false;
    if (search) {
      const q = search.toLowerCase();
      if (
        !log.description?.toLowerCase().includes(q) &&
        !log.user_name?.toLowerCase().includes(q) &&
        !log.module?.toLowerCase().includes(q)
      )
        return false;
    }
    return true;
  });

  function exportCSV() {
    const headers = ["Date", "Utilisateur", "Action", "Module", "Description", "IP"];
    const rows = filtered.map((l) => [
      new Date(l.created_at).toLocaleString("fr-FR"),
      l.user_name || "",
      l.action,
      l.module,
      l.description || "",
      l.ip_address || "",
    ]);
    const csv = [headers.join(";"), ...rows.map((r) => r.join(";"))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `audit-logs-${new Date().toISOString().split("T")[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6 p-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[var(--ccme-heading)]">Logs d&apos;audit</h1>
          <p className="mt-1 text-sm text-[var(--ccme-muted)]">
            Traçabilité de toutes les actions sensibles du cabinet.
          </p>
        </div>
        <Link
          href="/admin/settings"
          className="rounded-lg border border-[var(--ccme-border)] px-4 py-2 text-sm hover:bg-[var(--ccme-surface)]"
        >
          ← Paramètres
        </Link>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <input
          placeholder="Rechercher..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="rounded-lg border border-[var(--ccme-border)] px-3 py-2 text-sm w-52"
        />
        <select
          value={filterModule}
          onChange={(e) => setFilterModule(e.target.value)}
          className="rounded-lg border border-[var(--ccme-border)] px-3 py-2 text-sm"
        >
          <option value="">Tous modules</option>
          {MODULES.map((m) => (
            <option key={m} value={m}>{m}</option>
          ))}
        </select>
        <select
          value={filterAction}
          onChange={(e) => setFilterAction(e.target.value)}
          className="rounded-lg border border-[var(--ccme-border)] px-3 py-2 text-sm"
        >
          <option value="">Toutes actions</option>
          {ACTIONS.map((a) => (
            <option key={a} value={a}>{a}</option>
          ))}
        </select>
        <span className="text-xs text-[var(--ccme-muted)]">{filtered.length} entrée(s)</span>
        <button
          onClick={exportCSV}
          className="ml-auto rounded-lg border border-[var(--ccme-border)] px-3 py-2 text-sm hover:bg-[var(--ccme-surface)]"
        >
          Exporter CSV
        </button>
      </div>

      {/* Table */}
      <div className="rounded-xl border border-[var(--ccme-border)] bg-white overflow-hidden">
        <table className="w-full text-sm">
          <thead className="border-b border-[var(--ccme-border)] bg-[var(--ccme-surface)]">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-medium text-[var(--ccme-muted)]">Date & Heure</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-[var(--ccme-muted)]">Utilisateur</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-[var(--ccme-muted)]">Action</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-[var(--ccme-muted)]">Module</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-[var(--ccme-muted)]">Description</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-[var(--ccme-muted)]">IP</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((log) => (
              <tr key={log.id} className="border-b border-[var(--ccme-border)] last:border-0 hover:bg-[var(--ccme-surface)]">
                <td className="px-4 py-3 text-xs text-[var(--ccme-muted)] whitespace-nowrap">
                  {new Date(log.created_at).toLocaleDateString("fr-FR")}{" "}
                  {new Date(log.created_at).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[var(--ccme-surface)] text-[9px] font-bold">
                      {(log.user_name || "?").slice(0, 2).toUpperCase()}
                    </span>
                    <span className="text-sm font-medium">{log.user_name || "—"}</span>
                  </div>
                </td>
                <td className="px-4 py-3">
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${ACTION_COLORS[log.action] || "bg-gray-100 text-gray-600"}`}>
                    {log.action}
                  </span>
                </td>
                <td className="px-4 py-3 text-sm">{log.module}</td>
                <td className="px-4 py-3 text-sm text-[var(--ccme-muted)] max-w-xs truncate">
                  {log.description || "—"}
                </td>
                <td className="px-4 py-3 font-mono text-xs text-[var(--ccme-muted)]">
                  {log.ip_address || "—"}
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-[var(--ccme-muted)]">
                  Aucun log trouvé
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
