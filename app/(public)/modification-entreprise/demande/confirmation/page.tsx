import Link from "next/link";
import { Suspense } from "react";
import { ModificationConfirmation } from "@/components/modification-entreprise/ModificationConfirmation";

function Fallback() {
  return (
    <div className="h-48 w-full animate-pulse rounded-xl border border-[var(--ccme-border)] bg-white shadow-sm" />
  );
}

export default function ConfirmationPage() {
  return (
    <div className="w-full overflow-x-hidden bg-[var(--ccme-surface)]">
      <div className="mx-auto w-full max-w-3xl px-6 pt-10 pb-14">
        <header className="mb-8">
          <Link
            href="/modification-entreprise"
            className="text-sm font-medium text-[var(--ccme-accent)] hover:underline"
          >
            ← Retour aux services de modification
          </Link>
          <h1 className="mt-3 text-2xl font-bold text-[var(--ccme-primary)]">
            Demande reçue
          </h1>
        </header>

        <Suspense fallback={<Fallback />}>
          <ModificationConfirmation />
        </Suspense>
      </div>
    </div>
  );
}
