"use client";

import { useState } from "react";

type ImportStatus = "idle" | "validating" | "validated" | "importing" | "done" | "error";

interface ValidationSummary {
  total_rows: number;
  valid: number;
  warnings: number;
  errors: number;
  duplicates: number;
  headers: { mapped: string[]; unmapped: string[] };
  sheet_name: string;
  has_credentials: boolean;
}

interface RowResult {
  row_number: number;
  status: string;
  company_name: string;
  client_code: string;
  errors: string[];
  warnings: string[];
  duplicate_of?: number;
}

export function ClientImportClient() {
  const [file, setFile] = useState<File | null>(null);
  const [status, setStatus] = useState<ImportStatus>("idle");
  const [summary, setSummary] = useState<ValidationSummary | null>(null);
  const [rows, setRows] = useState<RowResult[]>([]);
  const [importResult, setImportResult] = useState<Record<string, unknown> | null>(null);
  const [error, setError] = useState("");

  async function postImport(action: "validate" | "import") {
    if (!file) return;
    setStatus(action === "validate" ? "validating" : "importing");
    setError("");

    const formData = new FormData();
    formData.append("file", file);

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 120_000);

    try {
      const res = await fetch(
        `/api/admin/billing/clients/import?action=${action}`,
        { method: "POST", body: formData, signal: controller.signal }
      );
      const data = await res.json().catch(() => ({}));

      if (!res.ok || !data.ok) {
        setError(data.error || `Erreur serveur (${res.status})`);
        setStatus("error");
        return;
      }

      if (action === "validate") {
        setSummary(data.summary);
        setRows(data.rows);
        setStatus("validated");
      } else {
        setImportResult(data.summary);
        setStatus("done");
      }
    } catch (e) {
      if (e instanceof Error && e.name === "AbortError") {
        setError("Délai dépassé (120 s). Vérifiez Supabase ou réessayez.");
      } else {
        setError(String(e));
      }
      setStatus("error");
    } finally {
      clearTimeout(timeout);
    }
  }

  async function handleValidate() {
    await postImport("validate");
  }

  async function handleImport() {
    await postImport("import");
  }

  return (
    <div className="space-y-6">
      {/* Step 1: File Upload */}
      <div className="rounded-xl border border-[var(--ccme-border)] bg-white p-6">
        <h3 className="mb-4 text-sm font-semibold">1. Sélectionner le fichier Excel</h3>
        <input
          type="file"
          accept=".xlsx,.xls"
          onChange={(e) => {
            setFile(e.target.files?.[0] || null);
            setStatus("idle");
            setSummary(null);
            setRows([]);
            setImportResult(null);
          }}
          className="block w-full text-sm file:mr-4 file:rounded-lg file:border-0 file:bg-[var(--ccme-primary)] file:px-4 file:py-2 file:text-white"
        />
        {file && (
          <p className="mt-2 text-xs text-[var(--ccme-muted)]">
            Fichier: {file.name} ({(file.size / 1024).toFixed(1)} KB)
          </p>
        )}
      </div>

      {/* Step 2: Validate */}
      {file && status === "idle" && (
        <button
          onClick={handleValidate}
          className="rounded-lg bg-[var(--ccme-primary)] px-6 py-2.5 text-sm font-medium text-white hover:opacity-90"
        >
          Valider le fichier
        </button>
      )}

      {status === "validating" && (
        <div className="rounded-lg border border-blue-200 bg-blue-50 p-4 text-sm text-blue-800">
          Validation en cours… (lecture Excel + comparaison clients, jusqu&apos;à 2 min)
        </div>
      )}

      {/* Step 3: Validation Results */}
      {summary && status === "validated" && (
        <div className="space-y-4">
          <div className="rounded-xl border border-[var(--ccme-border)] bg-white p-6">
            <h3 className="mb-4 text-sm font-semibold">2. Résultats de validation</h3>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
              <Stat label="Total" value={summary.total_rows} />
              <Stat label="Valides" value={summary.valid} color="green" />
              <Stat label="Avertissements" value={summary.warnings} color="amber" />
              <Stat label="Erreurs" value={summary.errors} color="red" />
              <Stat label="Doublons" value={summary.duplicates} color="blue" />
            </div>
            <div className="mt-4 text-xs text-[var(--ccme-muted)]">
              Feuille: {summary.sheet_name} | Colonnes mappées: {summary.headers.mapped.length} |
              {summary.has_credentials && " Colonnes credentials détectées |"}
              Non mappées: {summary.headers.unmapped.length > 0 ? summary.headers.unmapped.join(", ") : "aucune"}
            </div>
          </div>

          {/* Row details */}
          <div className="rounded-xl border border-[var(--ccme-border)] bg-white p-6">
            <h3 className="mb-4 text-sm font-semibold">Détail par ligne (premiers 50)</h3>
            <div className="max-h-[400px] overflow-y-auto">
              <table className="w-full text-xs">
                <thead className="sticky top-0 bg-[var(--ccme-surface)]">
                  <tr>
                    <th className="px-2 py-1.5 text-left">#</th>
                    <th className="px-2 py-1.5 text-left">Code</th>
                    <th className="px-2 py-1.5 text-left">Société</th>
                    <th className="px-2 py-1.5 text-left">Statut</th>
                    <th className="px-2 py-1.5 text-left">Message</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.slice(0, 50).map((r) => (
                    <tr key={r.row_number} className="border-t border-[var(--ccme-border)]">
                      <td className="px-2 py-1.5">{r.row_number}</td>
                      <td className="px-2 py-1.5 font-mono">{r.client_code || "—"}</td>
                      <td className="px-2 py-1.5">{r.company_name || "—"}</td>
                      <td className="px-2 py-1.5">
                        <span className={`rounded px-1.5 py-0.5 ${
                          r.status === "valid" ? "bg-green-100 text-green-700" :
                          r.status === "warning" ? "bg-amber-100 text-amber-700" :
                          r.status === "duplicate" ? "bg-blue-100 text-blue-700" :
                          "bg-red-100 text-red-700"
                        }`}>
                          {r.status}
                        </span>
                      </td>
                      <td className="px-2 py-1.5 text-[var(--ccme-muted)]">
                        {r.errors.length > 0 ? r.errors.join(", ") : r.warnings.length > 0 ? r.warnings.join(", ") : r.duplicate_of ? `Doublon ID ${r.duplicate_of}` : "OK"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Step 4: Confirm */}
          <div className="flex gap-3">
            <button
              onClick={handleImport}
              className="rounded-lg bg-green-600 px-6 py-2.5 text-sm font-medium text-white hover:opacity-90"
            >
              Confirmer l&apos;import ({summary.valid + summary.warnings + summary.duplicates} lignes)
            </button>
            <button
              onClick={() => { setStatus("idle"); setSummary(null); setRows([]); }}
              className="rounded-lg border border-[var(--ccme-border)] px-6 py-2.5 text-sm hover:bg-[var(--ccme-surface)]"
            >
              Annuler
            </button>
          </div>
        </div>
      )}

      {status === "importing" && (
        <div className="rounded-lg border border-blue-200 bg-blue-50 p-4 text-sm text-blue-800">
          Import en cours... Veuillez patienter.
        </div>
      )}

      {/* Step 5: Import Report */}
      {importResult && status === "done" && (
        <div className="rounded-xl border border-green-200 bg-green-50 p-6">
          <h3 className="mb-3 text-sm font-semibold text-green-800">Import terminé avec succès</h3>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 text-sm">
            <div><span className="font-medium">Créés:</span> {String(importResult.created ?? 0)}</div>
            <div><span className="font-medium">Mis à jour:</span> {String(importResult.updated ?? 0)}</div>
            <div><span className="font-medium">Ignorés:</span> {String(importResult.skipped ?? 0)}</div>
            <div><span className="font-medium">Erreurs:</span> {String(importResult.errors ?? 0)}</div>
          </div>
        </div>
      )}

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          {error}
        </div>
      )}
    </div>
  );
}

function Stat({ label, value, color }: { label: string; value: number; color?: string }) {
  const colorClass = color === "green" ? "text-green-600" : color === "amber" ? "text-amber-600" : color === "red" ? "text-red-600" : color === "blue" ? "text-blue-600" : "";
  return (
    <div className="text-center">
      <div className={`text-2xl font-bold ${colorClass}`}>{value}</div>
      <div className="text-xs text-[var(--ccme-muted)]">{label}</div>
    </div>
  );
}
