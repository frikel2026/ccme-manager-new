"use client";

import { useEffect, useState } from "react";
import * as XLSX from "xlsx";
import { Download } from "lucide-react";
import { useRapportFacturable } from "@/src/hooks/useRapportFacturable";
import { useToast } from "@/src/components/ui/Toast";
import { Skeleton } from "@/src/components/ui/skeleton";

type TabKey = "client" | "collaborateur" | "mission" | "detail";

export function RapportFacturationClient() {
  const {
    loading,
    fetchRapportClient,
    fetchRapportCollaborateur,
    fetchRapportMission,
    fetchLignesDetail,
    genererFactureDepuisHeures,
  } = useRapportFacturable();
  const showToast = useToast();
  const [tab, setTab] = useState<TabKey>("client");
  const [data, setData] = useState<Record<string, unknown>[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  useEffect(() => {
    (async () => {
      let rows: Record<string, unknown>[] = [];
      if (tab === "client") rows = (await fetchRapportClient()) as Record<string, unknown>[];
      else if (tab === "collaborateur") rows = (await fetchRapportCollaborateur()) as Record<string, unknown>[];
      else if (tab === "mission") rows = (await fetchRapportMission()) as Record<string, unknown>[];
      else rows = (await fetchLignesDetail()) as Record<string, unknown>[];
      setData(rows);
      setSelectedIds([]);
    })();
  }, [tab, fetchRapportClient, fetchRapportCollaborateur, fetchRapportMission, fetchLignesDetail]);

  async function exportXlsx() {
    const wb = XLSX.utils.book_new();
    const [clients, collabs, missions, lignes] = await Promise.all([
      fetchRapportClient(),
      fetchRapportCollaborateur(),
      fetchRapportMission(),
      fetchLignesDetail(),
    ]);
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(clients as object[]), "Par client");
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(collabs as object[]), "Par collaborateur");
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(missions as object[]), "Par mission");
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(lignes as object[]), "Détail lignes");
    XLSX.writeFile(wb, `rapport-facturation-${new Date().toISOString().slice(0, 10)}.xlsx`);
    showToast("Export Excel téléchargé");
  }

  async function facturerSelection() {
    if (tab !== "detail" || selectedIds.length === 0) {
      showToast("Sélectionnez des lignes dans l'onglet Détail", "error");
      return;
    }
    const first = data.find((r) => r.id === selectedIds[0]);
    const clientId = first?.client_id as string | undefined;
    if (!clientId) {
      showToast("Client introuvable", "error");
      return;
    }
    try {
      const factureId = await genererFactureDepuisHeures(selectedIds, clientId);
      showToast(`Facture brouillon créée (${factureId.slice(0, 8)}…)`);
      setData((await fetchLignesDetail()) as Record<string, unknown>[]);
      setSelectedIds([]);
    } catch (e) {
      showToast(e instanceof Error ? e.message : "Erreur facturation", "error");
    }
  }

  const tabs: { key: TabKey; label: string }[] = [
    { key: "client", label: "Par client" },
    { key: "collaborateur", label: "Par collaborateur" },
    { key: "mission", label: "Par mission" },
    { key: "detail", label: "Détail lignes" },
  ];

  const columns =
    data.length > 0
      ? Object.keys(data[0]).filter((k) => !k.startsWith("_"))
      : ["—"];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-accent">Rapport facturation</h1>
          <p className="text-sm text-muted-foreground">Heures facturables agrégées et export</p>
        </div>
        <div className="flex gap-2">
          {tab === "detail" && selectedIds.length > 0 && (
            <button
              type="button"
              onClick={facturerSelection}
              className="rounded-lg bg-accent px-4 py-2 text-sm font-medium text-primary"
            >
              Générer facture ({selectedIds.length})
            </button>
          )}
          <button
            type="button"
            onClick={exportXlsx}
            className="inline-flex items-center gap-2 rounded-lg border border-border px-4 py-2 text-sm hover:border-accent"
          >
            <Download className="h-4 w-4" />
            Export Excel (4 onglets)
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-1 border-b border-border">
        {tabs.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key)}
            className={`px-4 py-2 text-sm ${
              tab === t.key ? "border-b-2 border-accent text-accent" : "text-muted-foreground"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {loading ? (
        <Skeleton className="h-64 w-full" />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-border">
          <table className="w-full min-w-[640px] text-sm">
            <thead className="border-b border-border bg-muted/80 text-left text-xs uppercase text-muted-foreground">
              <tr>
                {tab === "detail" && <th className="px-3 py-2" />}
                {columns.slice(0, 8).map((c) => (
                  <th key={c} className="px-3 py-2">
                    {c.replace(/_/g, " ")}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.map((row, i) => (
                <tr key={String(row.id ?? i)} className="border-b border-border/50 hover:bg-muted/50">
                  {tab === "detail" && (
                    <td className="px-3 py-2">
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(String(row.id))}
                        disabled={row.facture_statut !== "non_facture"}
                        onChange={(e) => {
                          const id = String(row.id);
                          setSelectedIds((prev) =>
                            e.target.checked ? [...prev, id] : prev.filter((x) => x !== id)
                          );
                        }}
                      />
                    </td>
                  )}
                  {columns.slice(0, 8).map((c) => (
                    <td key={c} className="px-3 py-2 text-foreground">
                      {String(row[c] ?? "—")}
                    </td>
                  ))}
                </tr>
              ))}
              {data.length === 0 && (
                <tr>
                  <td colSpan={columns.length + 1} className="px-4 py-8 text-center text-muted-foreground">
                    Aucune donnée — saisissez des heures sur les tâches missions.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
