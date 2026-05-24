"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

interface Activity {
  id: string;
  client_id: number;
  activity_type: string;
  title: string;
  description: string;
  status: string;
  priority: string;
  due_date: string;
  created_at: string;
  clients?: { id: number; raison_sociale: string; name: string };
}

const TYPE_LABELS: Record<string, string> = {
  call: "Appel",
  meeting: "Réunion",
  followup: "Suivi",
  opportunity: "Opportunité",
  note: "Note",
  task: "Tâche",
  reminder: "Rappel",
  email: "Email",
  other: "Autre",
};

const PRIORITY_COLORS: Record<string, string> = {
  low: "bg-gray-100 text-gray-600",
  normal: "bg-blue-100 text-blue-700",
  high: "bg-amber-100 text-amber-700",
  urgent: "bg-red-100 text-red-700",
};

export function ClientCrmClient({ activities }: { activities: Array<Record<string, unknown>> }) {
  const router = useRouter();
  const [list, setList] = useState(activities as unknown as Activity[]);
  const [showAdd, setShowAdd] = useState(false);
  const [filter, setFilter] = useState("");
  const [form, setForm] = useState({
    client_id: "",
    activity_type: "call",
    title: "",
    description: "",
    priority: "normal",
    due_date: "",
  });

  const filtered = list.filter((a) => !filter || a.activity_type === filter);

  async function handleAdd() {
    if (!form.title || !form.client_id) return;
    const res = await fetch("/api/admin/clients/crm", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const data = await res.json();
    if (data.ok) {
      setShowAdd(false);
      setForm({ client_id: "", activity_type: "call", title: "", description: "", priority: "normal", due_date: "" });
      router.refresh();
    }
  }

  async function handleComplete(id: string) {
    await fetch("/api/admin/clients/crm", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status: "completed" }),
    });
    setList(list.map((a) => a.id === id ? { ...a, status: "completed" } : a));
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className="rounded-lg border border-[var(--ccme-border)] px-3 py-2 text-sm"
        >
          <option value="">Tous les types</option>
          {Object.entries(TYPE_LABELS).map(([k, v]) => (
            <option key={k} value={k}>{v}</option>
          ))}
        </select>
        <span className="text-xs text-[var(--ccme-muted)]">{filtered.length} activité(s)</span>
        <button
          onClick={() => setShowAdd(!showAdd)}
          className="ml-auto rounded-lg bg-[var(--ccme-primary)] px-3 py-1.5 text-xs font-medium text-white"
        >
          + Nouvelle activité
        </button>
      </div>

      {showAdd && (
        <div className="rounded-xl border border-[var(--ccme-border)] bg-white p-5 space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <input
              type="number"
              placeholder="ID Client"
              value={form.client_id}
              onChange={(e) => setForm({ ...form, client_id: e.target.value })}
              className="rounded-lg border border-[var(--ccme-border)] px-3 py-2 text-sm"
            />
            <select
              value={form.activity_type}
              onChange={(e) => setForm({ ...form, activity_type: e.target.value })}
              className="rounded-lg border border-[var(--ccme-border)] px-3 py-2 text-sm"
            >
              {Object.entries(TYPE_LABELS).map(([k, v]) => (
                <option key={k} value={k}>{v}</option>
              ))}
            </select>
            <input
              placeholder="Titre"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="col-span-2 rounded-lg border border-[var(--ccme-border)] px-3 py-2 text-sm"
            />
            <input
              placeholder="Description"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="rounded-lg border border-[var(--ccme-border)] px-3 py-2 text-sm"
            />
            <input
              type="date"
              value={form.due_date}
              onChange={(e) => setForm({ ...form, due_date: e.target.value })}
              className="rounded-lg border border-[var(--ccme-border)] px-3 py-2 text-sm"
            />
          </div>
          <button onClick={handleAdd} className="rounded-lg bg-green-600 px-4 py-2 text-xs text-white">
            Créer
          </button>
        </div>
      )}

      <div className="rounded-xl border border-[var(--ccme-border)] bg-white overflow-hidden">
        <table className="w-full text-sm">
          <thead className="border-b border-[var(--ccme-border)] bg-[var(--ccme-surface)]">
            <tr>
              <th className="px-4 py-2.5 text-left text-xs font-medium text-[var(--ccme-muted)]">Type</th>
              <th className="px-4 py-2.5 text-left text-xs font-medium text-[var(--ccme-muted)]">Client</th>
              <th className="px-4 py-2.5 text-left text-xs font-medium text-[var(--ccme-muted)]">Titre</th>
              <th className="px-4 py-2.5 text-left text-xs font-medium text-[var(--ccme-muted)]">Priorité</th>
              <th className="px-4 py-2.5 text-left text-xs font-medium text-[var(--ccme-muted)]">Échéance</th>
              <th className="px-4 py-2.5 text-left text-xs font-medium text-[var(--ccme-muted)]">Statut</th>
              <th className="px-4 py-2.5 text-left text-xs font-medium text-[var(--ccme-muted)]">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((a) => (
              <tr key={a.id} className="border-b border-[var(--ccme-border)] last:border-0">
                <td className="px-4 py-2.5">
                  <span className="rounded bg-blue-50 px-2 py-0.5 text-xs">{TYPE_LABELS[a.activity_type] || a.activity_type}</span>
                </td>
                <td className="px-4 py-2.5">
                  {a.clients ? (
                    <Link href={`/admin/clients/${a.client_id}`} className="text-[var(--ccme-primary)] hover:underline text-xs">
                      {a.clients.raison_sociale || a.clients.name}
                    </Link>
                  ) : (
                    <span className="text-xs">#{a.client_id}</span>
                  )}
                </td>
                <td className="px-4 py-2.5 font-medium">{a.title}</td>
                <td className="px-4 py-2.5">
                  <span className={`rounded-full px-2 py-0.5 text-xs ${PRIORITY_COLORS[a.priority] || ""}`}>
                    {a.priority}
                  </span>
                </td>
                <td className="px-4 py-2.5 text-xs">{a.due_date || "—"}</td>
                <td className="px-4 py-2.5">
                  <span className={`rounded-full px-2 py-0.5 text-xs ${
                    a.status === "completed" ? "bg-green-100 text-green-700" :
                    a.status === "cancelled" ? "bg-gray-100 text-gray-600" :
                    "bg-amber-100 text-amber-700"
                  }`}>
                    {a.status}
                  </span>
                </td>
                <td className="px-4 py-2.5">
                  {a.status === "pending" && (
                    <button onClick={() => handleComplete(a.id)} className="text-xs text-green-600 hover:underline">
                      Terminer
                    </button>
                  )}
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-[var(--ccme-muted)]">
                  Aucune activité CRM
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
