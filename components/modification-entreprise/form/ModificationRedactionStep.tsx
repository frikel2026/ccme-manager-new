"use client";

import {
  CheckSquare,
  Download,
  Loader2,
  RotateCcw,
  Sparkles,
  Square,
  Tag,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { formatSupabaseError } from "@/lib/templates/format-supabase-error";
import type { AvailableClause, ChecklistItem, ModificationInput } from "@/lib/modification-engine/types";

// ─── Types locaux ────────────────────────────────────────────────────────────

type ItemState = {
  isSelected: boolean;
  generating: boolean;
  generated: boolean;
  generatedFileName: string | null;
  error: string | null;
};

// ─── Helpers ─────────────────────────────────────────────────────────────────

const DOCX_MIME =
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

function assertDocxPkHeader(buf: ArrayBuffer, label: string): void {
  const u8 = new Uint8Array(buf);
  if (u8.length < 4) {
    throw new Error(`${label} : fichier trop petit (${u8.length} octet(s)).`);
  }
  const ok = u8[0] === 0x50 && u8[1] === 0x4b && u8[2] === 0x03 && u8[3] === 0x04;
  if (!ok) {
    const hex = Array.from(u8.subarray(0, 16))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
    throw new Error(
      `${label} : en-tête invalide (reçu ${hex}, attendu 504b0304). Le serveur n'a pas renvoyé un DOCX binaire valide.`
    );
  }
}

async function readApiError(res: Response, fallback: string): Promise<string> {
  try {
    const json = (await res.json()) as { error?: string; details?: unknown };
    const base = json.error ?? fallback;
    if (process.env.NODE_ENV === "development" && json.details) {
      return `${base} — ${typeof json.details === "string" ? json.details : JSON.stringify(json.details)}`;
    }
    return base;
  } catch {
    return `${fallback} (HTTP ${res.status})`;
  }
}

// ─── Sous-composants ─────────────────────────────────────────────────────────

function StatusBadge({ item, state }: { item: ChecklistItem; state: ItemState }) {
  if (state.generated) {
    return (
      <span className="inline-flex items-center rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-800">
        Généré
      </span>
    );
  }
  if (item.templateStatus === "found") {
    return (
      <span className="inline-flex items-center rounded-full bg-sky-100 px-2 py-0.5 text-xs font-medium text-sky-800">
        Prêt
      </span>
    );
  }
  if (item.isRequired) {
    return (
      <span className="inline-flex items-center rounded-full bg-red-100 px-2 py-0.5 text-xs font-medium text-red-800">
        Modèle manquant (obligatoire)
      </span>
    );
  }
  return (
    <span className="inline-flex items-center rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800">
      Modèle non configuré
    </span>
  );
}

function SourceTags({ sources }: { sources: string[] }) {
  if (sources.length === 0) return null;
  return (
    <div className="mt-1 flex flex-wrap gap-1">
      {sources.map((s) => (
        <span
          key={s}
          className="inline-flex items-center gap-1 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-600"
        >
          <Tag className="h-2.5 w-2.5" />
          {s}
        </span>
      ))}
    </div>
  );
}

// ─── Composant principal ─────────────────────────────────────────────────────

type Props = {
  modifications: ModificationInput[];
  legalFormCode: string;
  /** Variables à injecter dans chaque document. */
  documentVariables: Record<string, string>;
};

export function ModificationRedactionStep({
  modifications,
  legalFormCode,
  documentVariables,
}: Props) {
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isMixed, setIsMixed] = useState(false);
  const [checklist, setChecklist] = useState<ChecklistItem[]>([]);
  const [availableClauses, setAvailableClauses] = useState<AvailableClause[]>([]);
  const [selectedClauseCodes, setSelectedClauseCodes] = useState<string[]>([]);
  const [itemStates, setItemStates] = useState<Record<string, ItemState>>({});
  const [bulkGenerating, setBulkGenerating] = useState(false);
  const [bulkMessage, setBulkMessage] = useState<string | null>(null);
  const [warning, setWarning] = useState<string | null>(null);

  // ── Chargement de la checklist ────────────────────────────────────────────

  const loadChecklist = useCallback(async () => {
    if (modifications.length === 0) {
      setChecklist([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setLoadError(null);
    setBulkMessage(null);
    setWarning(null);

    try {
      const res = await fetch("/api/modification/checklist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          legalFormCode,
          modifications: modifications.map((m) => ({
            code: m.code,
            subtypeCode: m.subtypeCode ?? null,
          })),
        }),
        cache: "no-store",
      });

      if (!res.ok) {
        throw new Error(await readApiError(res, "Erreur lors du chargement de la checklist"));
      }

      const json = (await res.json()) as {
        ok: boolean;
        isMixed: boolean;
        documents: ChecklistItem[];
        availableClauses: AvailableClause[];
        warning?: string;
      };

      setIsMixed(json.isMixed);
      setChecklist(json.documents ?? []);
      setAvailableClauses(json.availableClauses ?? []);
      if (json.warning) setWarning(json.warning);

      // Initialiser les états
      const states: Record<string, ItemState> = {};
      for (const doc of json.documents ?? []) {
        states[doc.documentType] = {
          isSelected: doc.isDefaultChecked,
          generating: false,
          generated: false,
          generatedFileName: null,
          error: null,
        };
      }
      setItemStates(states);
    } catch (e) {
      setLoadError(formatSupabaseError(e, "Impossible de charger la checklist"));
    } finally {
      setLoading(false);
    }
  }, [modifications, legalFormCode]);

  useEffect(() => {
    loadChecklist();
  }, [loadChecklist]);

  // ── Actions checklist ─────────────────────────────────────────────────────

  function toggleItem(docType: string, canBeUnchecked: boolean) {
    if (!canBeUnchecked) return;
    setItemStates((prev) => ({
      ...prev,
      [docType]: { ...prev[docType], isSelected: !prev[docType]?.isSelected },
    }));
  }

  function checkAll() {
    setItemStates((prev) => {
      const next = { ...prev };
      for (const doc of checklist) {
        next[doc.documentType] = { ...next[doc.documentType], isSelected: true };
      }
      return next;
    });
  }

  function uncheckAll() {
    setItemStates((prev) => {
      const next = { ...prev };
      for (const doc of checklist) {
        if (doc.canBeUnchecked) {
          next[doc.documentType] = { ...next[doc.documentType], isSelected: false };
        }
      }
      return next;
    });
  }

  function resetToDefault() {
    setItemStates((prev) => {
      const next = { ...prev };
      for (const doc of checklist) {
        next[doc.documentType] = {
          ...next[doc.documentType],
          isSelected: doc.isDefaultChecked,
          generated: false,
          generatedFileName: null,
          error: null,
        };
      }
      return next;
    });
  }

  function toggleClause(code: string) {
    setSelectedClauseCodes((prev) =>
      prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code]
    );
  }

  // ── Génération DOCX ───────────────────────────────────────────────────────

  async function generateDoc(item: ChecklistItem): Promise<boolean> {
    if (!item.templateId) return false;
    const key = item.documentType;

    setItemStates((s) => ({
      ...s,
      [key]: { ...s[key], generating: true, error: null },
    }));

    try {
      // Merge variables : globales + par modification source
      const mergedVars: Record<string, string> = { ...documentVariables };
      for (const mod of modifications) {
        if (item.sourceModifications.includes(mod.code) && mod.variables) {
          Object.assign(mergedVars, mod.variables);
        }
      }

      // Clauses pour ce document uniquement
      const docClauseCodes = selectedClauseCodes.filter((code) => {
        const clause = availableClauses.find((c) => c.clauseCode === code);
        return !clause?.documentType || clause.documentType === item.documentType;
      });

      const res = await fetch("/api/creation/documents/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          templateId: item.templateId,
          variables: mergedVars,
          outputFileName: item.templateFileName ?? `${item.documentType}.docx`,
          legalFormCode,
          operationCode: modifications[0]?.code,
          operationSubtypeCode: modifications[0]?.subtypeCode ?? null,
          selectedClauseCodes: docClauseCodes,
        }),
      });

      if (!res.ok) {
        throw new Error(await readApiError(res, "Génération échouée"));
      }
      if ((res.headers.get("Content-Type") ?? "").includes("application/json")) {
        throw new Error(
          await readApiError(res, "Le serveur a renvoyé du JSON au lieu d'un DOCX")
        );
      }

      const buf = await res.arrayBuffer();
      assertDocxPkHeader(buf, item.documentLabel);

      const contentType = res.headers.get("Content-Type") ?? DOCX_MIME;
      const blob = new Blob([buf], {
        type: contentType.includes("wordprocessingml") ? contentType : DOCX_MIME,
      });
      const url = URL.createObjectURL(blob);
      const fileName =
        res.headers.get("Content-Disposition")?.match(/filename="([^"]+)"/)?.[1] ??
        (item.templateFileName ?? `${item.documentType}.docx`);

      const a = document.createElement("a");
      a.href = url;
      a.download = fileName;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 60_000);

      setItemStates((s) => ({
        ...s,
        [key]: {
          ...s[key],
          generating: false,
          generated: true,
          generatedFileName: fileName,
          error: null,
        },
      }));
      return true;
    } catch (e) {
      setItemStates((s) => ({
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

  async function handleGenerateSelected() {
    setBulkGenerating(true);
    setBulkMessage(null);
    let ok = 0;
    let fail = 0;
    let skipped = 0;

    for (const doc of checklist) {
      const state = itemStates[doc.documentType];
      if (!state?.isSelected) { skipped += 1; continue; }
      if (!doc.templateId) { fail += 1; continue; }
      const success = await generateDoc(doc);
      if (success) ok += 1; else fail += 1;
    }

    setBulkMessage(
      [
        fail === 0 ? null : `${fail} en échec ou sans modèle`,
        ok > 0 ? `${ok} généré(s)` : null,
        skipped > 0 ? `${skipped} ignoré(s) (décochés)` : null,
      ]
        .filter(Boolean)
        .join(", ") || "Aucun document à générer."
    );
    setBulkGenerating(false);
  }

  async function handleGenerateRequired() {
    setBulkGenerating(true);
    setBulkMessage(null);
    let ok = 0;
    let fail = 0;

    for (const doc of checklist) {
      if (!doc.isRequired || !doc.templateId) { if (doc.isRequired) fail += 1; continue; }
      const success = await generateDoc(doc);
      if (success) ok += 1; else fail += 1;
    }

    setBulkMessage(
      fail === 0
        ? `${ok} acte(s) obligatoire(s) généré(s).`
        : `${ok} généré(s), ${fail} en échec ou sans modèle.`
    );
    setBulkGenerating(false);
  }

  // ── Stats ──────────────────────────────────────────────────────────────────

  const stats = useMemo(() => {
    const selected = Object.values(itemStates).filter((s) => s.isSelected).length;
    const generated = Object.values(itemStates).filter((s) => s.generated).length;
    const withTemplate = checklist.filter((d) => d.templateId).length;
    const required = checklist.filter((d) => d.isRequired).length;
    return { selected, generated, withTemplate, required };
  }, [itemStates, checklist]);

  // ─── Rendu ────────────────────────────────────────────────────────────────

  return (
    <div className="space-y-5">
      {/* En-tête + actions globales */}
      <div className="rounded-lg border border-[var(--ccme-border)] bg-white p-5 shadow-sm">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h3 className="flex items-center gap-2 text-lg font-semibold text-[var(--ccme-primary)]">
              <Sparkles className="h-5 w-5 text-[var(--ccme-accent)]" />
              Rédaction des actes
              {isMixed && (
                <span className="rounded-full bg-violet-100 px-2.5 py-0.5 text-xs font-medium text-violet-800">
                  Modification mixte
                </span>
              )}
            </h3>
            <p className="mt-1 max-w-xl text-sm text-[var(--ccme-muted)]">
              {isMixed
                ? `${modifications.length} modifications sélectionnées — checklist fusionnée.`
                : `Checklist pour ${modifications[0]?.code ?? "la modification"}.`}
            </p>
          </div>

          <div className="flex shrink-0 flex-wrap gap-2">
            <Button type="button" variant="outline" size="sm" onClick={checkAll}
              disabled={loading || checklist.length === 0}>
              <CheckSquare className="mr-1 h-3.5 w-3.5" /> Tout cocher
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={uncheckAll}
              disabled={loading || checklist.length === 0}>
              <Square className="mr-1 h-3.5 w-3.5" /> Tout décocher
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={resetToDefault}
              disabled={loading || checklist.length === 0}>
              <RotateCcw className="mr-1 h-3.5 w-3.5" /> Par défaut
            </Button>
          </div>
        </div>

        {/* Statistiques */}
        <div className="mt-4 flex flex-wrap gap-4 text-xs text-[var(--ccme-muted)]">
          <span>Documents : <strong>{checklist.length}</strong></span>
          <span>Obligatoires : <strong>{stats.required}</strong></span>
          <span>Modèles trouvés : <strong>{stats.withTemplate}</strong></span>
          <span>Cochés : <strong>{stats.selected}</strong></span>
          <span>Générés : <strong>{stats.generated}</strong></span>
        </div>

        {/* Messages */}
        {loadError && (
          <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            {loadError}{" "}
            <button type="button" className="font-medium underline" onClick={loadChecklist}>
              Réessayer
            </button>
          </div>
        )}
        {warning && (
          <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
            {warning}
          </div>
        )}
        {bulkMessage && (
          <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
            {bulkMessage}
          </div>
        )}

        {/* Boutons génération en masse */}
        {!loading && checklist.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-2">
            <Button
              type="button"
              size="sm"
              disabled={bulkGenerating || stats.selected === 0}
              onClick={handleGenerateSelected}
            >
              {bulkGenerating ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : <Download className="mr-1.5 h-3.5 w-3.5" />}
              Générer les actes cochés ({stats.selected})
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={bulkGenerating || stats.required === 0}
              onClick={handleGenerateRequired}
            >
              {bulkGenerating ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : <Sparkles className="mr-1.5 h-3.5 w-3.5" />}
              Générer tous les obligatoires ({stats.required})
            </Button>
          </div>
        )}
      </div>

      {/* Clauses dynamiques */}
      {availableClauses.length > 0 && (
        <div className="rounded-lg border border-[var(--ccme-border)] bg-white p-4 shadow-sm">
          <p className="text-sm font-medium text-[var(--ccme-primary)]">
            Clauses dynamiques (optionnelles)
          </p>
          <p className="mt-1 text-xs text-[var(--ccme-muted)]">
            Les clauses cochées seront injectées dans les modèles correspondants.
            Les clauses non cochées seront remplacées par une chaîne vide.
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
                  <span className="font-medium text-[var(--ccme-primary)]">{clause.clauseLabel}</span>
                  {clause.modificationCode && (
                    <span className="ml-2 text-xs text-[var(--ccme-muted)]">
                      ({clause.modificationCode})
                    </span>
                  )}
                </label>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Table des documents */}
      <div className="overflow-x-auto rounded-lg border border-[var(--ccme-border)] bg-white shadow-sm">
        <table className="w-full min-w-[700px] text-sm">
          <thead className="bg-[var(--ccme-surface)] text-left text-[var(--ccme-muted)]">
            <tr>
              <th className="w-8 px-4 py-3" />
              <th className="px-4 py-3 font-medium">Document</th>
              <th className="px-4 py-3 font-medium">Statut</th>
              <th className="px-4 py-3 font-medium">Modèle</th>
              <th className="px-4 py-3 text-right font-medium">Action</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={5} className="px-4 py-10 text-center text-[var(--ccme-muted)]">
                  <Loader2 className="mx-auto h-6 w-6 animate-spin" />
                  <p className="mt-2 text-sm">Chargement de la checklist…</p>
                </td>
              </tr>
            ) : checklist.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-10 text-center text-sm text-[var(--ccme-muted)]">
                  Aucun document requis configuré pour ce contexte.
                </td>
              </tr>
            ) : (
              checklist.map((item) => {
                const state = itemStates[item.documentType] ?? {
                  isSelected: item.isDefaultChecked,
                  generating: false,
                  generated: false,
                  generatedFileName: null,
                  error: null,
                };
                const disabled =
                  !item.templateId || state.generating || bulkGenerating;

                return (
                  <tr
                    key={item.documentType}
                    className={`border-t border-[var(--ccme-border)] ${
                      !state.isSelected ? "opacity-50" : ""
                    }`}
                  >
                    {/* Checkbox */}
                    <td className="px-4 py-3 text-center">
                      <input
                        type="checkbox"
                        checked={state.isSelected}
                        disabled={!item.canBeUnchecked}
                        onChange={() => toggleItem(item.documentType, item.canBeUnchecked)}
                        title={
                          !item.canBeUnchecked
                            ? "Document obligatoire — ne peut pas être décoché"
                            : undefined
                        }
                        className="h-4 w-4 cursor-pointer disabled:cursor-not-allowed"
                      />
                    </td>

                    {/* Libellé + sources */}
                    <td className="px-4 py-3">
                      <p className="font-medium text-[var(--ccme-primary)]">
                        {item.documentLabel}
                        {item.isRequired ? null : (
                          <span className="ml-2 text-xs font-normal text-[var(--ccme-muted)]">
                            (optionnel)
                          </span>
                        )}
                      </p>
                      {isMixed && item.sourceModifications.length > 0 && (
                        <SourceTags sources={item.sourceModifications} />
                      )}
                      {state.error && (
                        <p className="mt-1 text-xs text-red-600">{state.error}</p>
                      )}
                    </td>

                    {/* Statut */}
                    <td className="px-4 py-3">
                      <StatusBadge item={item} state={state} />
                      {item.templateStatus === "missing" && item.isRequired && (
                        <p className="mt-1 text-xs text-red-700">
                          Modèle obligatoire manquant. Ajoutez-le dans{" "}
                          <a href="/admin/templates" className="underline">
                            /admin/templates
                          </a>
                          .
                        </p>
                      )}
                      {item.templateStatus === "missing" && !item.isRequired && (
                        <p className="mt-1 text-xs text-amber-700">
                          Modèle optionnel non configuré.
                        </p>
                      )}
                    </td>

                    {/* Modèle */}
                    <td className="px-4 py-3 font-mono text-xs text-[var(--ccme-muted)]">
                      {item.templateFileName ?? "—"}
                    </td>

                    {/* Action */}
                    <td className="px-4 py-3">
                      <div className="flex justify-end">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={disabled}
                          onClick={() => generateDoc(item)}
                          title={!item.templateId ? "Modèle non disponible" : undefined}
                        >
                          {state.generating ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Download className="h-3.5 w-3.5" />
                          )}
                          <span className="ml-1.5">DOCX</span>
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
        Les fichiers sont générés au format Word (.docx). La conversion PDF n&apos;est pas encore disponible.
      </p>
    </div>
  );
}
