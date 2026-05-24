"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, RefreshCw } from "lucide-react";

export default function DocumentsError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[GED /admin/documents]", error.message, error.digest, error.stack);
  }, [error]);

  return (
    <div className="mx-auto max-w-lg px-6 py-16">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 text-red-600 ring-1 ring-red-100">
        <AlertTriangle className="h-7 w-7" />
      </div>
      <h2 className="mt-5 text-lg font-semibold text-[var(--ccme-primary)]">Erreur — module Documents</h2>
      <p className="mt-2 text-[13px] text-[var(--ccme-muted)]">
        Le chargement de la bibliothèque documentaire a échoué. Détail technique :
      </p>
      <pre className="mt-4 max-h-40 overflow-auto rounded-lg border border-red-100 bg-red-50/50 p-3 text-left text-[11px] text-red-900 whitespace-pre-wrap break-words">
        {error.message}
        {error.digest ? `\n\nDigest: ${error.digest}` : ""}
      </pre>
      <div className="mt-6 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={reset}
          className="inline-flex h-9 items-center gap-2 rounded-[var(--radius-md)] bg-[var(--ccme-primary)] px-4 text-[12px] font-semibold text-white"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Réessayer
        </button>
        <Link
          href="/admin/ged"
          className="inline-flex h-9 items-center rounded-[var(--radius-md)] border border-[var(--ccme-border)] bg-white px-4 text-[12px] font-semibold"
        >
          Hub GED
        </Link>
        <Link
          href="/admin/dashboard"
          className="inline-flex h-9 items-center rounded-[var(--radius-md)] border border-[var(--ccme-border)] px-4 text-[12px] font-semibold text-[var(--ccme-muted)]"
        >
          Tableau de bord
        </Link>
      </div>
    </div>
  );
}
