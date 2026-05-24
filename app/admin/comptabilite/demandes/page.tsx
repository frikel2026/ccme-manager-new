"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { PortalPage } from "@/components/templates/PortalPage";

const STATUS_LABELS: Record<string, string> = {
  new: "Nouvelle",
  contacted: "Contactée",
  converted: "Convertie",
  rejected: "Rejetée",
  archived: "Archivée",
};

const STATUS_COLORS: Record<string, string> = {
  new: "bg-amber-100 text-amber-800",
  contacted: "bg-sky-100 text-sky-800",
  converted: "bg-emerald-100 text-emerald-800",
  rejected: "bg-red-100 text-red-800",
  archived: "bg-slate-100 text-slate-600",
};

type RequestRow = {
  id: string;
  company_name: string;
  contact_email: string;
  contact_name: string | null;
  city: string | null;
  status: string;
  vat_regime: string | null;
  payroll: boolean;
  requested_services: string[];
  created_at: string;
};

export default function Page() {
  const [rows, setRows] = useState<RequestRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [converting, setConverting] = useState<string | null>(null);
  const [convertMsg, setConvertMsg] = useState<Record<string, string>>({});

  useEffect(() => {
    fetch("/api/admin/comptabilite/requests")
      .then((r) => r.json())
      .then((d) => {
        if (d.data) setRows(d.data as RequestRow[]);
        else setError(d.error ?? "Erreur de chargement.");
      })
      .catch(() => setError("Impossible de charger les demandes."))
      .finally(() => setLoading(false));
  }, []);

  async function convertRequest(id: string) {
    setConverting(id);
    setConvertMsg({});
    try {
      const res = await fetch("/api/admin/comptabilite/convert", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ request_id: id }),
      });
      const json = (await res.json()) as { ok?: boolean; dossierId?: string; error?: string };
      if (!res.ok || !json.ok) {
        setConvertMsg({ [id]: json.error ?? "Conversion échouée." });
      } else {
        setConvertMsg({ [id]: `Converti. Dossier : ${json.dossierId ?? "—"}` });
        setRows((prev) => prev.map((r) => r.id === id ? { ...r, status: "converted" } : r));
      }
    } catch {
      setConvertMsg({ [id]: "Erreur réseau." });
    } finally {
      setConverting(null);
    }
  }

  return (
    <PortalPage
      title="Demandes comptables"
      description="Demandes d'accompagnement comptable reçues via le formulaire public."
    >
      <div className="mb-4 flex items-center justify-between">
        <Link
          href="/admin/comptabilite"
          className="text-sm text-[var(--ccme-accent)] hover:underline"
        >
          ← Retour
        </Link>
      </div>

      {loading && <p className="py-10 text-center text-[var(--ccme-muted)]">Chargement…</p>}
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </div>
      )}

      {!loading && !error && (
        <div className="overflow-x-auto rounded-xl border border-[var(--ccme-border)] bg-white shadow-sm">
          <table className="w-full min-w-[700px] text-sm">
            <thead className="border-b border-[var(--ccme-border)] bg-[var(--ccme-surface)] text-left text-[var(--ccme-muted)]">
              <tr>
                <th className="px-4 py-3 font-medium">Société</th>
                <th className="px-4 py-3 font-medium">Contact</th>
                <th className="px-4 py-3 font-medium">Ville</th>
                <th className="px-4 py-3 font-medium">Statut</th>
                <th className="px-4 py-3 font-medium">Reçue le</th>
                <th className="px-4 py-3 font-medium text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-[var(--ccme-muted)]">
                    Aucune demande reçue.
                  </td>
                </tr>
              ) : (
                rows.map((r) => (
                  <>
                    <tr
                      key={r.id}
                      className="border-b border-[var(--ccme-border)] last:border-0"
                    >
                      <td className="px-4 py-3 font-medium text-[var(--ccme-primary)]">
                        {r.company_name}
                      </td>
                      <td className="px-4 py-3">
                        <p>{r.contact_name ?? "—"}</p>
                        <p className="text-xs text-[var(--ccme-muted)]">{r.contact_email}</p>
                      </td>
                      <td className="px-4 py-3">{r.city ?? "—"}</td>
                      <td className="px-4 py-3">
                        <span
                          className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                            STATUS_COLORS[r.status] ?? "bg-slate-100 text-slate-600"
                          }`}
                        >
                          {STATUS_LABELS[r.status] ?? r.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs text-[var(--ccme-muted)]">
                        {new Date(r.created_at).toLocaleDateString("fr-MA")}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {r.status === "new" || r.status === "contacted" ? (
                          <button
                            type="button"
                            disabled={converting === r.id}
                            onClick={() => convertRequest(r.id)}
                            className="rounded-lg border border-[var(--ccme-border)] bg-white px-3 py-1.5 text-xs font-medium text-[var(--ccme-primary)] hover:bg-[var(--ccme-surface)] disabled:opacity-60"
                          >
                            {converting === r.id ? "Conversion…" : "Convertir en dossier"}
                          </button>
                        ) : (
                          <span className="text-xs text-[var(--ccme-muted)]">—</span>
                        )}
                      </td>
                    </tr>
                    {convertMsg[r.id] && (
                      <tr key={`msg-${r.id}`} className="border-b border-[var(--ccme-border)]">
                        <td
                          colSpan={6}
                          className="px-4 py-2 text-xs text-emerald-700"
                        >
                          {convertMsg[r.id]}
                        </td>
                      </tr>
                    )}
                  </>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </PortalPage>
  );
}
