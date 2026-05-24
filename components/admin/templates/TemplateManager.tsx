"use client";

/**
 * TemplateManager — UI gestion modèles DOCX + variables.
 * Remplacez ce fichier par votre TemplateManager.jsx livré après adaptation :
 * - Renommer en .tsx
 * - Ajouter "use client"
 * - Imports @/components/ui/* et @/lib/supabase/client
 */

import { FileText, Loader2, RefreshCw, Upload } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { formatSupabaseError } from "@/lib/templates/format-supabase-error";

export type TemplateListRow = {
  id: string;
  slug: string;
  file_name: string;
  title: string;
  file_extension: string;
  file_size_bytes: number;
  operation_type: string;
  document_type: string;
  status?: string;
  updated_at: string;
};

type Props = {
  organizationId?: string | null;
};

const MAX_BYTES = 5 * 1024 * 1024;

async function readErrorMessage(res: Response, fallback: string): Promise<string> {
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

export default function TemplateManager({ organizationId: _organizationId }: Props) {
  void _organizationId;
  const [templates, setTemplates] = useState<TemplateListRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const loadTemplates = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/admin/templates", {
        method: "GET",
        cache: "no-store",
      });

      if (!res.ok) {
        throw new Error(await readErrorMessage(res, "Erreur de chargement"));
      }

      const json = (await res.json()) as { templates?: TemplateListRow[] };
      setTemplates(json.templates ?? []);
    } catch (e) {
      setError(formatSupabaseError(e, "Erreur de chargement"));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTemplates();
  }, [loadTemplates]);

  async function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > MAX_BYTES) {
      setError("Fichier trop volumineux (max 5 Mo).");
      return;
    }

    setUploading(true);
    setError(null);
    setMessage(null);

    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/admin/templates", {
        method: "POST",
        body: formData,
      });

      if (!res.ok) {
        throw new Error(await readErrorMessage(res, "Échec de l'import"));
      }

      const json = (await res.json()) as { message?: string };
      setMessage(json.message ?? `Modèle « ${file.name} » importé.`);
      await loadTemplates();
    } catch (err) {
      setError(formatSupabaseError(err, "Échec de l'import"));
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  }

  async function handleGenerate(templateId: string) {
    setMessage(null);
    setError(null);
    try {
      const res = await fetch("/api/documents/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          templateId,
          variables: {
            denomination_sociale: "ALPHA SARL",
            siege_social: "Tanger, Maroc",
            capital_social: "100 000 MAD",
          },
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Génération échouée");
      setMessage(json.message ?? "Document généré.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur génération");
    }
  }

  return (
    <div className="space-y-6">
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </div>
      )}
      {message && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          {message}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Upload className="h-5 w-5" />
              Importer un modèle
            </CardTitle>
            <CardDescription>
              Fichiers .doc / .docx — maximum 5 Mo. Stockage Supabase (BYTEA).
            </CardDescription>
          </CardHeader>
          <CardContent>
            <label className="flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed border-[var(--ccme-border)] bg-[var(--ccme-surface)] px-4 py-8 text-center hover:border-[var(--ccme-accent)]">
              <input
                type="file"
                accept=".doc,.docx,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                className="hidden"
                disabled={uploading}
                onChange={handleUpload}
              />
              {uploading ? (
                <Loader2 className="h-8 w-8 animate-spin text-[var(--ccme-muted)]" />
              ) : (
                <FileText className="h-8 w-8 text-[var(--ccme-muted)]" />
              )}
              <span className="mt-2 text-sm font-medium text-[var(--ccme-primary)]">
                {uploading ? "Import en cours…" : "Cliquez ou déposez un fichier"}
              </span>
            </label>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between space-y-0">
            <div>
              <CardTitle>Modèles enregistrés</CardTitle>
              <CardDescription>
                {templates.length} modèle(s) — vue légère sans binaire
              </CardDescription>
            </div>
            <Button variant="outline" size="sm" onClick={loadTemplates} disabled={loading}>
              <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
              Actualiser
            </Button>
          </CardHeader>
          <CardContent>
            {loading ? (
              <p className="text-sm text-[var(--ccme-muted)]">Chargement…</p>
            ) : templates.length === 0 ? (
              <p className="text-sm text-[var(--ccme-muted)]">
                Aucun modèle. Exécutez le seed SQL ou importez un fichier.
              </p>
            ) : (
              <div className="overflow-x-auto rounded-lg border border-[var(--ccme-border)]">
                <table className="w-full min-w-[640px] text-sm">
                  <thead className="bg-[var(--ccme-surface)] text-left text-[var(--ccme-muted)]">
                    <tr>
                      <th className="px-3 py-2 font-medium">Titre</th>
                      <th className="px-3 py-2 font-medium">Fichier</th>
                      <th className="px-3 py-2 font-medium">Type</th>
                      <th className="px-3 py-2 font-medium">Taille</th>
                      <th className="px-3 py-2 font-medium">Statut</th>
                      <th className="px-3 py-2 text-right font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {templates.map((t) => (
                      <tr key={t.id} className="border-t border-[var(--ccme-border)]">
                        <td className="px-3 py-2 font-medium">{t.title}</td>
                        <td className="px-3 py-2 font-mono text-xs">{t.file_name}</td>
                        <td className="px-3 py-2">{t.document_type}</td>
                        <td className="px-3 py-2">
                          {(t.file_size_bytes / 1024).toFixed(1)} Ko
                        </td>
                        <td className="px-3 py-2">{t.status ?? "active"}</td>
                        <td className="px-3 py-2 text-right">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleGenerate(t.id)}
                          >
                            Générer test
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Variables & configuration</CardTitle>
          <CardDescription>
            Liez ce composant à votre{" "}
            <code className="rounded bg-[var(--ccme-surface)] px-1">TemplateManager.jsx</code>{" "}
            livré ou configurez les variables dans{" "}
            <a href="/admin/actes-juridiques/variables" className="text-[var(--ccme-accent)] hover:underline">
              Actes juridiques → Variables
            </a>
            .
          </CardDescription>
        </CardHeader>
        <CardContent className="text-sm text-[var(--ccme-muted)]">
          Clés supportées : <code>{"{{denomination_sociale}}"}</code>,{" "}
          <code>{"{{gerant_nom}}"}</code>, <code>{"{{associes_liste}}"}</code>, etc.
        </CardContent>
      </Card>
    </div>
  );
}
