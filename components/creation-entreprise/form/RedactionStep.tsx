"use client";

import {
  Download,
  Eye,
  FileText,
  Loader2,
  Sparkles,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { toLegalFormCode } from "@/lib/legal-erp/legal-form-map";
import type { AvailableClause } from "@/lib/legal-erp/clause-engine";
import type { SelectedDocument } from "@/lib/legal-erp/select-templates";
import type { TemplateListItem } from "@/lib/creation-entreprise/creation-act-documents";
import type { CreationDocumentVariables } from "@/lib/creation-entreprise/variable-mapping";
import type { GovernanceMode, LegalFormSlug } from "@/lib/creation-entreprise/types";
import { formatSupabaseError } from "@/lib/templates/format-supabase-error";

type Props = {
  variables: CreationDocumentVariables;
  legalForm: LegalFormSlug;
  governanceMode?: GovernanceMode | "";
  operationType?: string;
  operationSubtype?: string | null;
};

type ActRow = {
  documentType: string;
  documentLabel: string;
  isRequired: boolean;
  status: "missing_template" | "ready_to_generate" | "generated";
  template: TemplateListItem | null;
  missingMessage: string | null;
};

type RowState = {
  status: ActRow["status"];
  generating: boolean;
  generatedFileName: string | null;
  error: string | null;
};

const STATUS_LABELS: Record<ActRow["status"], string> = {
  missing_template: "Modèle manquant",
  ready_to_generate: "Prêt à générer",
  generated: "Généré",
};

function StatusBadge({ status }: { status: ActRow["status"] }) {
  const styles: Record<ActRow["status"], string> = {
    missing_template: "bg-amber-100 text-amber-900",
    ready_to_generate: "bg-sky-100 text-sky-900",
    generated: "bg-emerald-100 text-emerald-800",
  };
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${styles[status]}`}
    >
      {STATUS_LABELS[status]}
    </span>
  );
}

const DOCX_MIME =
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

function assertDocxZipArrayBuffer(buf: ArrayBuffer, label: string): void {
  const u8 = new Uint8Array(buf);
  if (u8.length < 4) {
    throw new Error(
      `${label} : fichier trop petit (${u8.length} octet(s), en-tête ZIP PK\\x03\\x04 attendu).`
    );
  }
  const isPk =
    u8[0] === 0x50 && u8[1] === 0x4b && u8[2] === 0x03 && u8[3] === 0x04;
  if (!isPk) {
    const hexHead = Array.from(u8.subarray(0, 16))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
    throw new Error(
      `${label} : réponse invalide (attendu 504b0304, reçu ${hexHead}). ` +
        "Le serveur a peut-être renvoyé du JSON ou du texte au lieu d'un DOCX binaire."
    );
  }
}

async function readApiError(res: Response, fallback: string): Promise<string> {
  try {
    const json = (await res.json()) as { error?: string; details?: unknown };
    const base = json.error ?? fallback;
    if (
      process.env.NODE_ENV === "development" &&
      json.details !== undefined &&
      json.details !== null
    ) {
      return `${base} — ${
        typeof json.details === "string"
          ? json.details
          : JSON.stringify(json.details)
      }`;
    }
    return base;
  } catch {
    return `${fallback} (HTTP ${res.status})`;
  }
}

function mapSelectionToRows(docs: SelectedDocument[]): ActRow[] {
  return docs.map((d) => ({
    documentType: d.documentType,
    documentLabel: d.documentLabel,
    isRequired: d.isRequired,
    status:
      d.status === "ready_to_generate" ? "ready_to_generate" : "missing_template",
    template: d.template,
    missingMessage: d.missingMessage,
  }));
}

export function RedactionStep({
  variables,
  legalForm,
  governanceMode = "",
  operationType = "constitution",
  operationSubtype = null,
}: Props) {
  const legalFormCode = useMemo(
    () => toLegalFormCode(legalForm, governanceMode),
    [legalForm, governanceMode]
  );

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [contextLabel, setContextLabel] = useState<string>("");
  const [acts, setActs] = useState<ActRow[]>([]);
  const [availableClauses, setAvailableClauses] = useState<AvailableClause[]>([]);
  const [selectedClauseCodes, setSelectedClauseCodes] = useState<string[]>([]);
  const [rowState, setRowState] = useState<Record<string, RowState>>({});
  const [bulkGenerating, setBulkGenerating] = useState(false);
  const [bulkMessage, setBulkMessage] = useState<string | null>(null);

  const loadTemplates = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const params = new URLSearchParams({
        legal_form: legalFormCode,
        operation_type: operationType,
      });
      if (operationSubtype) {
        params.set("operation_subtype", operationSubtype);
      }
      if (governanceMode) {
        params.set("governance_mode", governanceMode);
      }
      if (selectedClauseCodes.length) {
        params.set("selected_clauses", selectedClauseCodes.join(","));
      }

      const res = await fetch(`/api/creation/templates?${params}`, {
        cache: "no-store",
      });
      if (!res.ok) {
        throw new Error(await readApiError(res, "Impossible de charger les modèles"));
      }

      const json = (await res.json()) as {
        selection?: {
          allDocuments: SelectedDocument[];
          legalFormLabel: string;
          operationLabel: string;
          operationSubtypeCode: string | null;
          availableClauses: AvailableClause[];
        };
      };

      const selection = json.selection;
      if (!selection) {
        throw new Error("Réponse de sélection invalide.");
      }

      const rows = mapSelectionToRows(selection.allDocuments);
      setActs(rows);
      setAvailableClauses(selection.availableClauses ?? []);
      setContextLabel(
        [
          selection.legalFormLabel,
          selection.operationLabel,
          selection.operationSubtypeCode,
        ]
          .filter(Boolean)
          .join(" — ")
      );

      setRowState((prev) => {
        const next: Record<string, RowState> = {};
        for (const act of rows) {
          next[act.documentType] = {
            status: act.status,
            generating: false,
            generatedFileName: prev[act.documentType]?.generatedFileName ?? null,
            error: null,
          };
        }
        return next;
      });
    } catch (e) {
      setLoadError(formatSupabaseError(e, "Erreur de chargement des modèles"));
    } finally {
      setLoading(false);
    }
  }, [
    legalFormCode,
    operationType,
    operationSubtype,
    governanceMode,
    selectedClauseCodes,
  ]);

  useEffect(() => {
    loadTemplates();
  }, [loadTemplates]);

  const readyCount = useMemo(
    () => acts.filter((a) => a.template).length,
    [acts]
  );

  const generatedCount = useMemo(
    () =>
      Object.values(rowState).filter((r) => r.status === "generated").length,
    [rowState]
  );

  function toggleClause(code: string) {
    setSelectedClauseCodes((prev) =>
      prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code]
    );
  }

  async function generateOne(
    act: ActRow,
    options: { preview?: boolean; download?: boolean }
  ): Promise<boolean> {
    if (!act.template) return false;

    const key = act.documentType;
    setRowState((s) => ({
      ...s,
      [key]: { ...s[key], generating: true, error: null },
    }));

    try {
      const res = await fetch("/api/creation/documents/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          templateId: act.template.id,
          variables,
          preview: options.preview === true,
          outputFileName: act.template.file_name,
          legalFormCode,
          operationCode: operationType,
          operationSubtypeCode: operationSubtype,
          selectedClauseCodes,
        }),
      });

      if (!res.ok) {
        throw new Error(await readApiError(res, "Génération échouée"));
      }

      const contentType = res.headers.get("Content-Type") ?? "";
      if (contentType.includes("application/json")) {
        throw new Error(
          await readApiError(res, "Le serveur a renvoyé du JSON au lieu d'un DOCX")
        );
      }

      const arrayBuffer = await res.arrayBuffer();
      assertDocxZipArrayBuffer(
        arrayBuffer,
        act.documentLabel ?? act.template.file_name
      );

      const blob = new Blob([arrayBuffer], {
        type: contentType.includes("wordprocessingml") ? contentType : DOCX_MIME,
      });
      const url = URL.createObjectURL(blob);
      const fileName =
        res.headers.get("Content-Disposition")?.match(/filename="([^"]+)"/)?.[1] ??
        act.template.file_name;

      if (options.preview) {
        window.open(url, "_blank", "noopener,noreferrer");
      }
      if (options.download !== false) {
        const a = document.createElement("a");
        a.href = url;
        a.download = fileName;
        a.click();
      }
      setTimeout(() => URL.revokeObjectURL(url), 60_000);

      setRowState((s) => ({
        ...s,
        [key]: {
          status: "generated",
          generating: false,
          generatedFileName: fileName,
          error: null,
        },
      }));
      return true;
    } catch (e) {
      setRowState((s) => ({
        ...s,
        [key]: {
          ...s[key],
          generating: false,
          error: formatSupabaseError(e, "Génération échouée"),
        },
      }));
      return false;
    }
  }

  async function handleGenerateAll() {
    setBulkGenerating(true);
    setBulkMessage(null);
    let ok = 0;
    let fail = 0;

    for (const act of acts) {
      if (!act.template) {
        fail += 1;
        continue;
      }
      const success = await generateOne(act, { preview: false, download: true });
      if (success) ok += 1;
      else fail += 1;
    }

    setBulkMessage(
      fail === 0
        ? `${ok} document(s) généré(s).`
        : `${ok} généré(s), ${fail} en échec ou sans modèle.`
    );
    setBulkGenerating(false);
  }

  return (
    <div className="space-y-5">
      <div className="rounded-lg border border-[var(--ccme-border)] bg-white p-5 shadow-sm">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h3 className="flex items-center gap-2 text-lg font-semibold text-[var(--ccme-primary)]">
              <FileText className="h-5 w-5 text-[var(--ccme-accent)]" />
              Rédaction des actes juridiques
            </h3>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[var(--ccme-muted)]">
              Modèles sélectionnés pour{" "}
              <span className="font-medium text-[var(--ccme-primary)]">
                {contextLabel || "…"}
              </span>
              . Les variables saisies aux étapes précédentes et les clauses
              cochées sont injectées dans chaque DOCX.
            </p>
          </div>
          <Button
            type="button"
            className="shrink-0 gap-2"
            disabled={bulkGenerating || readyCount === 0}
            onClick={handleGenerateAll}
          >
            {bulkGenerating ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Sparkles className="h-4 w-4" />
            )}
            Générer tous les actes
          </Button>
        </div>

        {loadError && (
          <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            {loadError}
            <button
              type="button"
              className="ml-2 font-medium underline"
              onClick={loadTemplates}
            >
              Réessayer
            </button>
          </div>
        )}

        {bulkMessage && (
          <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
            {bulkMessage}
          </div>
        )}

        <div className="mt-4 flex flex-wrap gap-3 text-xs text-[var(--ccme-muted)]">
          <span>
            Modèles trouvés : <strong>{readyCount}</strong> / {acts.length}
          </span>
          <span>
            Générés cette session : <strong>{generatedCount}</strong>
          </span>
        </div>
      </div>

      {availableClauses.length > 0 && (
        <div className="rounded-lg border border-[var(--ccme-border)] bg-white p-4 shadow-sm">
          <p className="text-sm font-medium text-[var(--ccme-primary)]">
            Clauses dynamiques (optionnelles)
          </p>
          <ul className="mt-3 space-y-2">
            {availableClauses.map((clause) => (
              <li key={clause.clauseCode} className="flex items-start gap-2 text-sm">
                <input
                  id={`clause-${clause.clauseCode}`}
                  type="checkbox"
                  className="mt-1"
                  checked={selectedClauseCodes.includes(clause.clauseCode)}
                  onChange={() => toggleClause(clause.clauseCode)}
                />
                <label htmlFor={`clause-${clause.clauseCode}`} className="cursor-pointer">
                  {clause.clauseLabel}
                </label>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-[var(--ccme-muted)]">
            Rechargez la liste après avoir modifié les clauses (changement appliqué à la
            prochaine génération).
          </p>
        </div>
      )}

      <div className="overflow-x-auto rounded-lg border border-[var(--ccme-border)] bg-white shadow-sm">
        <table className="w-full min-w-[720px] text-sm">
          <thead className="bg-[var(--ccme-surface)] text-left text-[var(--ccme-muted)]">
            <tr>
              <th className="px-4 py-3 font-medium">Document</th>
              <th className="px-4 py-3 font-medium">Statut</th>
              <th className="px-4 py-3 font-medium">Modèle</th>
              <th className="px-4 py-3 text-right font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={4} className="px-4 py-8 text-center text-[var(--ccme-muted)]">
                  <Loader2 className="mx-auto h-6 w-6 animate-spin" />
                  <p className="mt-2">Chargement des modèles…</p>
                </td>
              </tr>
            ) : acts.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-4 py-8 text-center text-[var(--ccme-muted)]">
                  Aucun modèle configuré pour ce contexte juridique.
                </td>
              </tr>
            ) : (
              acts.map((act) => {
                const state = rowState[act.documentType];
                const disabled = !act.template || state?.generating;

                return (
                  <tr
                    key={act.documentType}
                    className="border-t border-[var(--ccme-border)]"
                  >
                    <td className="px-4 py-3 font-medium text-[var(--ccme-primary)]">
                      {act.documentLabel}
                      {!act.isRequired && (
                        <span className="ml-2 text-xs font-normal text-[var(--ccme-muted)]">
                          (optionnel)
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={state?.status ?? act.status} />
                      {act.missingMessage && (
                        <p className="mt-1 max-w-xs text-xs text-amber-800">
                          {act.missingMessage}
                        </p>
                      )}
                      {state?.error && (
                        <p className="mt-1 max-w-xs text-xs text-red-600">
                          {state.error}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-[var(--ccme-muted)]">
                      {act.template?.file_name ?? "—"}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap justify-end gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={disabled}
                          onClick={() =>
                            generateOne(act, { preview: true, download: false })
                          }
                        >
                          {state?.generating ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Eye className="h-3.5 w-3.5" />
                          )}
                          Aperçu
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={disabled}
                          onClick={() =>
                            generateOne(act, { preview: false, download: true })
                          }
                        >
                          {state?.generating ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Download className="h-3.5 w-3.5" />
                          )}
                          Générer DOCX
                        </Button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <p className="text-xs text-[var(--ccme-muted)]">
        La conversion PDF n&apos;est pas encore disponible. Les fichiers sont
        générés au format Word (.docx).
      </p>
    </div>
  );
}
