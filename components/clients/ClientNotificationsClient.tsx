"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

interface Notification {
  id: string;
  client_id: number;
  notification_type: string;
  title: string;
  message: string;
  status: string;
  priority: string;
  due_date: string;
  created_at: string;
  clients?: { id: number; raison_sociale: string; name: string };
}

const TYPE_LABELS: Record<string, string> = {
  reminder: "Rappel",
  missing_document: "Document manquant",
  payment_due: "Paiement dû",
  fiscal_deadline: "Échéance fiscale",
  social_deadline: "Échéance sociale",
  followup: "Suivi",
  alert: "Alerte",
  other: "Autre",
};

const PRIORITY_COLORS: Record<string, string> = {
  low: "bg-gray-100 text-gray-600",
  normal: "bg-blue-100 text-blue-700",
  high: "bg-amber-100 text-amber-700",
  urgent: "bg-red-100 text-red-700",
};

export function ClientNotificationsClient({ notifications }: { notifications: Array<Record<string, unknown>> }) {
  const router = useRouter();
  const [list, setList] = useState(notifications as unknown as Notification[]);
  const [showAdd, setShowAdd] = useState(false);
  const [filter, setFilter] = useState("");
  const [form, setForm] = useState({
    client_id: "",
    notification_type: "reminder",
    title: "",
    message: "",
    priority: "normal",
    due_date: "",
  });

  const filtered = list.filter((n) => {
    if (!filter) return true;
    if (filter === "pending") return n.status === "pending";
    return n.notification_type === filter;
  });

  async function handleAdd() {
    if (!form.title || !form.client_id) return;
    const res = await fetch("/api/admin/clients/notifications", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const data = await res.json();
    if (data.ok) {
      setShowAdd(false);
      setForm({ client_id: "", notification_type: "reminder", title: "", message: "", priority: "normal", due_date: "" });
      router.refresh();
    }
  }

  async function handleDismiss(id: string) {
    await fetch("/api/admin/clients/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status: "dismissed" }),
    });
    setList(list.map((n) => n.id === id ? { ...n, status: "dismissed" } : n));
  }

  async function handleAction(id: string) {
    await fetch("/api/admin/clients/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status: "actioned" }),
    });
    setList(list.map((n) => n.id === id ? { ...n, status: "actioned" } : n));
  }

  const pendingCount = list.filter((n) => n.status === "pending").length;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className="rounded-lg border border-[var(--ccme-border)] px-3 py-2 text-sm"
        >
          <option value="">Toutes</option>
          <option value="pending">En attente ({pendingCount})</option>
          {Object.entries(TYPE_LABELS).map(([k, v]) => (
            <option key={k} value={k}>{v}</option>
          ))}
        </select>
        <span className="text-xs text-[var(--ccme-muted)]">{filtered.length} notification(s)</span>
        <button
          onClick={() => setShowAdd(!showAdd)}
          className="ml-auto rounded-lg bg-[var(--ccme-primary)] px-3 py-1.5 text-xs font-medium text-white"
        >
          + Nouvelle notification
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
              value={form.notification_type}
              onChange={(e) => setForm({ ...form, notification_type: e.target.value })}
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
              placeholder="Message"
              value={form.message}
              onChange={(e) => setForm({ ...form, message: e.target.value })}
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

      <div className="space-y-2">
        {filtered.map((n) => (
          <div key={n.id} className={`rounded-xl border bg-white p-4 ${
            n.status === "pending" ? "border-amber-200" : "border-[var(--ccme-border)]"
          } ${n.status === "dismissed" || n.status === "actioned" ? "opacity-60" : ""}`}>
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <span className="rounded bg-blue-50 px-2 py-0.5 text-xs">{TYPE_LABELS[n.notification_type] || n.notification_type}</span>
                  <span className={`rounded-full px-2 py-0.5 text-xs ${PRIORITY_COLORS[n.priority] || ""}`}>
                    {n.priority}
                  </span>
                  {n.due_date && (
                    <span className="text-xs text-[var(--ccme-muted)]">Échéance: {n.due_date}</span>
                  )}
                </div>
                <h4 className="mt-1.5 text-sm font-medium">{n.title}</h4>
                {n.message && <p className="mt-0.5 text-xs text-[var(--ccme-muted)]">{n.message}</p>}
                {n.clients && (
                  <Link href={`/admin/clients/${n.client_id}`} className="mt-1 inline-block text-xs text-[var(--ccme-primary)] hover:underline">
                    {n.clients.raison_sociale || n.clients.name}
                  </Link>
                )}
              </div>
              <div className="flex gap-1 shrink-0">
                {n.status === "pending" && (
                  <>
                    <button onClick={() => handleAction(n.id)} className="rounded border border-green-200 px-2 py-1 text-xs text-green-600 hover:bg-green-50">
                      Traiter
                    </button>
                    <button onClick={() => handleDismiss(n.id)} className="rounded border border-[var(--ccme-border)] px-2 py-1 text-xs hover:bg-[var(--ccme-surface)]">
                      Ignorer
                    </button>
                  </>
                )}
                {n.status !== "pending" && (
                  <span className="rounded-full bg-green-100 px-2 py-0.5 text-xs text-green-700">{n.status}</span>
                )}
              </div>
            </div>
          </div>
        ))}
        {filtered.length === 0 && (
          <div className="rounded-xl border border-[var(--ccme-border)] bg-white p-8 text-center text-[var(--ccme-muted)] text-sm">
            Aucune notification
          </div>
        )}
      </div>
    </div>
  );
}
