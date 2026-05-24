"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle } from "lucide-react";

export default function AdminError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[admin]", error);
  }, [error]);

  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center px-6 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 text-red-600 ring-1 ring-red-100">
        <AlertTriangle className="h-7 w-7" />
      </div>
      <h2 className="mt-5 text-lg font-semibold text-[var(--ccme-primary)]">Erreur de chargement</h2>
      <p className="mt-2 max-w-md text-sm text-[var(--ccme-muted)]">
        Une erreur est survenue dans le back-office. Vous pouvez réessayer ou retourner au tableau de bord.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        <button
          type="button"
          onClick={reset}
          className="h-9 rounded-[var(--radius-md)] bg-[var(--ccme-primary)] px-4 text-[12px] font-semibold text-white"
        >
          Réessayer
        </button>
        <Link
          href="/admin/dashboard"
          className="inline-flex h-9 items-center rounded-[var(--radius-md)] border border-[var(--ccme-border)] bg-white px-4 text-[12px] font-semibold text-[var(--ccme-primary)]"
        >
          Tableau de bord
        </Link>
      </div>
    </div>
  );
}
