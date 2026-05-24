"use client";

import { useRef } from "react";
import type { DocumentDefinition, DocumentFileMeta } from "@/lib/creation-entreprise/types";

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} o`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} Ko`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} Mo`;
}

function DocumentStatusBadge({
  fileMeta,
  available,
}: {
  fileMeta: DocumentFileMeta | null;
  available: boolean;
}) {
  if (fileMeta?.selected) {
    return (
      <span className="inline-flex items-center rounded-full bg-sky-100 px-2.5 py-0.5 text-xs font-semibold text-sky-900">
        Fichier sélectionné
      </span>
    );
  }
  if (available) {
    return (
      <span className="inline-flex items-center rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
        Disponible
      </span>
    );
  }
  return (
    <span className="inline-flex items-center rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-900">
      À fournir
    </span>
  );
}

function DocumentFileCell({
  docId,
  fileMeta,
  onSelect,
  onRemove,
}: {
  docId: string;
  fileMeta: DocumentFileMeta | null;
  onSelect: (file: File) => void;
  onRemove: () => void;
}) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) onSelect(file);
    e.target.value = "";
  }

  if (fileMeta?.selected) {
    return (
      <div className="flex min-w-0 flex-col gap-1.5">
        <p className="truncate text-xs font-medium text-[var(--ccme-primary)]" title={fileMeta.fileName}>
          {fileMeta.fileName}
        </p>
        <p className="text-xs text-[var(--ccme-muted)]">{formatFileSize(fileMeta.fileSize)}</p>
        <button
          type="button"
          onClick={() => {
            onRemove();
            if (fileInputRef.current) fileInputRef.current.value = "";
          }}
          className="inline-flex w-fit text-xs font-medium text-red-600 hover:underline"
        >
          Retirer
        </button>
      </div>
    );
  }

  return (
    <>
      <input
        ref={fileInputRef}
        id={`doc-file-${docId}`}
        type="file"
        className="sr-only"
        onChange={handleFileChange}
        accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
      />
      <button
        type="button"
        onClick={() => fileInputRef.current?.click()}
        className="inline-flex items-center rounded-lg border border-dashed border-[var(--ccme-border)] bg-white px-3 py-2 text-xs font-medium text-[var(--ccme-primary)] hover:bg-[var(--ccme-surface)]"
      >
        Ajouter un fichier
      </button>
    </>
  );
}

type Props = {
  documents: DocumentDefinition[];
  documentsAvailable: Record<string, boolean>;
  documentFiles: Record<string, DocumentFileMeta | null>;
  onAvailableChange: (id: string, value: boolean) => void;
  onFileSelect: (id: string, documentName: string, file: File) => void;
  onFileRemove: (id: string) => void;
};

export function DocumentsStep({
  documents,
  documentsAvailable,
  documentFiles,
  onAvailableChange,
  onFileSelect,
  onFileRemove,
}: Props) {
  const providedCount = documents.filter((d) => documentsAvailable[d.id]).length;
  const filesCount = documents.filter((d) => documentFiles[d.id]?.selected).length;

  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-[var(--ccme-border)] bg-[var(--ccme-surface)] px-4 py-3">
        <p className="text-sm font-medium text-[var(--ccme-primary)]">
          Dossier documentaire — création de société
        </p>
        <p className="mt-1 text-sm text-[var(--ccme-muted)]">
          Sélection locale des fichiers (aperçu). Aucun envoi serveur pour le moment.
        </p>
        <p className="mt-2 text-xs text-[var(--ccme-muted)]">
          {providedCount} / {documents.length} disponibles
          {filesCount > 0 ? ` · ${filesCount} fichier(s) sélectionné(s)` : ""}
        </p>
      </div>

      <div className="overflow-hidden rounded-xl border border-[var(--ccme-border)] bg-white shadow-sm">
        <ul className="divide-y divide-[var(--ccme-border)]">
          {documents.map((doc, index) => {
            const available = documentsAvailable[doc.id] ?? false;
            const fileMeta = documentFiles[doc.id] ?? null;
            const inputId = `doc-available-${doc.id}`;

            return (
              <li
                key={doc.id}
                className="space-y-3 px-4 py-4 sm:grid sm:grid-cols-[1fr_120px_100px_minmax(160px,1fr)] sm:items-start sm:gap-3"
              >
                <div className="min-w-0">
                  <div className="flex items-start gap-2">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--ccme-primary)] text-xs font-bold text-white">
                      {index + 1}
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-[var(--ccme-primary)]">{doc.name}</p>
                      <p className="mt-0.5 text-xs text-[var(--ccme-muted)]">{doc.description}</p>
                    </div>
                  </div>
                </div>
                <div className="flex sm:justify-center">
                  <DocumentStatusBadge fileMeta={fileMeta} available={available} />
                </div>
                <label htmlFor={inputId} className="inline-flex cursor-pointer items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    id={inputId}
                    checked={available}
                    onChange={(e) => onAvailableChange(doc.id, e.target.checked)}
                    className="h-4 w-4 rounded"
                  />
                  Disponible
                </label>
                <DocumentFileCell
                  docId={doc.id}
                  fileMeta={fileMeta}
                  onSelect={(file) => onFileSelect(doc.id, doc.name, file)}
                  onRemove={() => onFileRemove(doc.id)}
                />
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
