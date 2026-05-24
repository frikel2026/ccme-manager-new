"use client";

import { useMemo, useState, useCallback } from "react";
import Link from "next/link";
import {
  FileText,
  Grid3X3,
  List,
  Search,
  Upload,
  Download,
  Trash2,
  Pin,
  Eye,
  RefreshCw,
} from "lucide-react";
import { PortalPage } from "@/components/templates/PortalPage";
import { ErpPageHeader, ErpEmptyState } from "@/components/erp";
import { GedConnectionBanner } from "@/components/ged/GedConnectionBanner";
import { BillingButton } from "@/components/billing/ui/BillingButton";
import type { GedConnectionStatus, GedDocument } from "@/lib/ged/types";
import { cn } from "@/lib/utils";

type Props = {
  connection: GedConnectionStatus;
  documents: GedDocument[];
  loadError?: string | null;
};

function formatSize(bytes: number | null): string {
  if (bytes == null) return "—";
  if (bytes < 1024) return `${bytes} o`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} Ko`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} Mo`;
}

export function DocumentsLibraryView({ connection, documents, loadError }: Props) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string | null>(null);
  const [view, setView] = useState<"grid" | "list">("grid");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);

  const categories = useMemo(() => {
    const set = new Set(documents.map((d) => d.category));
    return Array.from(set).sort();
  }, [documents]);

  const filtered = useMemo(() => {
    let rows = documents;
    if (category) rows = rows.filter((d) => d.category === category);
    if (query.trim()) {
      const q = query.toLowerCase();
      rows = rows.filter(
        (d) =>
          d.fileName.toLowerCase().includes(q) ||
          d.clientName?.toLowerCase().includes(q) ||
          d.tags.some((t) => t.toLowerCase().includes(q))
      );
    }
    return rows;
  }, [documents, category, query]);

  const pinned = useMemo(() => filtered.filter((d) => d.isPinned), [filtered]);
  const recent = useMemo(
    () => [...filtered].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 6),
    [filtered]
  );

  const selected = filtered.find((d) => d.id === selectedId) ?? documents.find((d) => d.id === selectedId);

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    // Upload API — phase suivante
  }, []);

  return (
    <PortalPage title="Documents" hideHeader>
      <ErpPageHeader
        title="Bibliothèque documentaire"
        description="GED cabinet — classement, recherche, liens clients, dossiers, facturation et conformité."
        badge={{ label: connection.mode === "supabase" && connection.tablesReady ? "Actif" : "Démo", tone: "beta" }}
        actions={
          <div className="flex flex-wrap gap-2">
            <Link href="/admin/ged">
              <BillingButton variant="secondary">Hub GED</BillingButton>
            </Link>
            <BillingButton variant="secondary" onClick={() => window.location.reload()}>
              <RefreshCw className="h-3.5 w-3.5" />
              Actualiser
            </BillingButton>
          </div>
        }
      />

      <GedConnectionBanner connection={connection} error={loadError} />

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={onDrop}
        className={cn(
          "mb-6 rounded-[var(--radius-lg)] border-2 border-dashed p-8 text-center transition",
          dragOver
            ? "border-[var(--ccme-accent)] bg-[var(--ccme-accent-muted)]"
            : "border-[var(--ccme-border)] bg-[var(--ccme-surface-elevated)]"
        )}
      >
        <Upload className="mx-auto h-8 w-8 text-[var(--ccme-accent)]" strokeWidth={1.5} />
        <p className="mt-2 text-[13px] font-semibold text-[var(--ccme-primary)]">
          Glissez-déposez vos fichiers ici
        </p>
        <p className="mt-1 text-[12px] text-[var(--ccme-muted)]">PDF, images, Office — max 25 Mo</p>
        <label className="mt-4 inline-block cursor-pointer">
          <span className="inline-flex h-9 items-center rounded-[var(--radius-md)] bg-[var(--ccme-primary)] px-4 text-[12px] font-semibold text-white">
            Parcourir…
          </span>
          <input type="file" className="hidden" multiple disabled={connection.mode !== "supabase"} />
        </label>
      </div>

      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative max-w-md flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ccme-muted)]" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Rechercher un document, client, tag…"
            className="h-10 w-full rounded-[var(--radius-md)] border border-[var(--ccme-border)] bg-white py-2 pl-10 pr-3 text-[13px] outline-none focus:ring-2 focus:ring-[var(--ccme-accent)]/20"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-lg border border-[var(--ccme-border)] bg-white p-0.5">
            <button
              type="button"
              onClick={() => setView("grid")}
              className={cn(
                "rounded-md p-2",
                view === "grid" ? "bg-[var(--ccme-primary)] text-white" : "text-[var(--ccme-muted)]"
              )}
              aria-label="Grille"
            >
              <Grid3X3 className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setView("list")}
              className={cn(
                "rounded-md p-2",
                view === "list" ? "bg-[var(--ccme-primary)] text-white" : "text-[var(--ccme-muted)]"
              )}
              aria-label="Liste"
            >
              <List className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      <div className="mb-4 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setCategory(null)}
          className={cn(
            "rounded-full px-3 py-1 text-[11px] font-semibold transition",
            !category ? "bg-[var(--ccme-primary)] text-white" : "bg-white ring-1 ring-[var(--ccme-border)]"
          )}
        >
          Tous
        </button>
        {categories.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setCategory(c)}
            className={cn(
              "rounded-full px-3 py-1 text-[11px] font-semibold transition",
              category === c ? "bg-[var(--ccme-primary)] text-white" : "bg-white ring-1 ring-[var(--ccme-border)]"
            )}
          >
            {c}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <ErpEmptyState
          title="Aucun document"
          description="Importez un fichier ou reliez un dossier client pour commencer."
          tips={["Utilisez les catégories Juridique, Fiscal, Comptabilité", "Liez chaque document à un client ou dossier"]}
          actions={[
            { label: "Hub GED", href: "/admin/ged", variant: "secondary" },
            { label: "Dossiers", href: "/admin/dossiers", variant: "primary" },
          ]}
        />
      ) : (
        <div className="grid gap-6 xl:grid-cols-[1fr_320px]">
          <div className="space-y-6">
            {pinned.length > 0 && (
              <section>
                <h3 className="mb-2 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-[var(--ccme-muted)]">
                  <Pin className="h-3.5 w-3.5" /> Épinglés
                </h3>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {pinned.map((d) => (
                    <DocumentCard key={d.id} doc={d} active={selectedId === d.id} onSelect={() => setSelectedId(d.id)} />
                  ))}
                </div>
              </section>
            )}

            <section>
              <h3 className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[var(--ccme-muted)]">
                {query || category ? `Résultats (${filtered.length})` : "Documents récents"}
              </h3>
              {view === "grid" ? (
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {(query || category ? filtered : recent).map((d) => (
                    <DocumentCard
                      key={d.id}
                      doc={d}
                      active={selectedId === d.id}
                      onSelect={() => setSelectedId(d.id)}
                    />
                  ))}
                </div>
              ) : (
                <ul className="divide-y divide-[var(--ccme-border)] overflow-hidden rounded-[var(--radius-lg)] border border-[var(--ccme-border)] bg-white shadow-sm">
                  {filtered.map((d) => (
                    <li key={d.id}>
                      <button
                        type="button"
                        onClick={() => setSelectedId(d.id)}
                        className={cn(
                          "flex w-full items-center gap-4 px-4 py-3 text-left transition hover:bg-[var(--ccme-surface)]",
                          selectedId === d.id && "bg-[var(--ccme-accent-muted)]"
                        )}
                      >
                        <FileText className="h-5 w-5 shrink-0 text-[var(--ccme-accent)]" />
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-medium text-[var(--ccme-primary)]">{d.fileName}</p>
                          <p className="text-[11px] text-[var(--ccme-muted)]">
                            {d.category} · {formatSize(d.fileSizeBytes)}
                          </p>
                        </div>
                        <span className="text-[11px] text-[var(--ccme-muted)]">{d.createdAt.slice(0, 10)}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>

          <aside className="xl:sticky xl:top-28 h-fit rounded-[var(--radius-lg)] border border-[var(--ccme-border)] bg-white p-5 shadow-[var(--shadow-card)]">
            {selected ? (
              <PreviewPanel doc={selected} />
            ) : (
              <div className="py-8 text-center text-[12px] text-[var(--ccme-muted)]">
                <Eye className="mx-auto h-8 w-8 opacity-40" />
                <p className="mt-2">Sélectionnez un document pour l&apos;aperçu</p>
              </div>
            )}
          </aside>
        </div>
      )}
    </PortalPage>
  );
}

function DocumentCard({
  doc,
  active,
  onSelect,
}: {
  doc: GedDocument;
  active: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      className={cn(
        "w-full rounded-[var(--radius-lg)] border bg-white p-4 text-left shadow-sm transition hover:shadow-md",
        active ? "border-[var(--ccme-accent)] ring-2 ring-[var(--ccme-accent)]/20" : "border-[var(--ccme-border)]"
      )}
    >
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[var(--ccme-accent-muted)]">
          <FileText className="h-5 w-5 text-[var(--ccme-accent)]" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="line-clamp-2 font-semibold text-[13px] text-[var(--ccme-primary)]">{doc.fileName}</p>
          <p className="mt-1 text-[11px] text-[var(--ccme-muted)]">{doc.category}</p>
          {doc.clientName && (
            <p className="mt-0.5 truncate text-[10px] text-[var(--ccme-muted-light)]">{doc.clientName}</p>
          )}
        </div>
        {doc.isPinned && <Pin className="h-3 w-3 shrink-0 text-[var(--ccme-accent)]" />}
      </div>
    </button>
  );
}

function PreviewPanel({ doc }: { doc: GedDocument }) {
  return (
    <div>
      <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--ccme-muted)]">Aperçu</p>
      <h4 className="mt-2 text-[15px] font-semibold leading-snug text-[var(--ccme-primary)]">{doc.fileName}</h4>
      <dl className="mt-4 space-y-2 text-[12px]">
        <div className="flex justify-between gap-2">
          <dt className="text-[var(--ccme-muted)]">Catégorie</dt>
          <dd className="font-medium">{doc.category}</dd>
        </div>
        <div className="flex justify-between gap-2">
          <dt className="text-[var(--ccme-muted)]">Taille</dt>
          <dd>{formatSize(doc.fileSizeBytes)}</dd>
        </div>
        <div className="flex justify-between gap-2">
          <dt className="text-[var(--ccme-muted)]">Ajouté</dt>
          <dd>{doc.createdAt.slice(0, 10)}</dd>
        </div>
        {doc.isConfidential && (
          <p className="rounded bg-amber-50 px-2 py-1 text-[11px] text-amber-800">Confidentiel</p>
        )}
      </dl>
      {doc.links.length > 0 && (
        <div className="mt-4">
          <p className="text-[10px] font-semibold uppercase text-[var(--ccme-muted)]">Liens modules</p>
          <ul className="mt-2 space-y-1">
            {doc.links.map((l) => (
              <li key={`${l.type}-${l.href}`}>
                <Link href={l.href} className="text-[12px] font-medium text-[var(--ccme-accent)] hover:underline">
                  {l.label} →
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
      <div className="mt-5 flex flex-wrap gap-2">
        <BillingButton variant="secondary" size="sm" disabled={!doc.storagePath}>
          <Download className="h-3.5 w-3.5" />
          Télécharger
        </BillingButton>
        <BillingButton variant="ghost" size="sm" disabled>
          <Trash2 className="h-3.5 w-3.5" />
        </BillingButton>
      </div>
    </div>
  );
}
