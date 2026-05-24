import Link from "next/link";
import { Suspense } from "react";
import { ModificationDemandeForm } from "@/components/modification-entreprise/ModificationDemandeForm";

function FormFallback() {
  return (
    <div className="h-48 w-full animate-pulse rounded-xl border border-[var(--ccme-border)] bg-white p-8 shadow-sm" />
  );
}

export default function ModificationDemandePage() {
  return (
    <div className="w-full overflow-x-hidden bg-[var(--ccme-surface)]">
      <div className="mx-auto w-full max-w-5xl px-6 pt-8 pb-12 sm:pt-10">
        <header className="mb-8 border-b border-[var(--ccme-border)] pb-6">
          <Link
            href="/modification-entreprise"
            className="text-sm font-medium text-[var(--ccme-accent)] hover:underline"
          >
            ← Retour aux services de modification
          </Link>
          <h1 className="mt-3 text-2xl font-bold text-[var(--ccme-primary)] sm:text-3xl">
            Demande de modification d&apos;entreprise
          </h1>
          <p className="mt-2 text-sm text-[var(--ccme-muted)]">
            Parcours en 4 étapes : demande, documents, rédaction, validation.
          </p>
        </header>

        <Suspense fallback={<FormFallback />}>
          <ModificationDemandeForm />
        </Suspense>
      </div>
    </div>
  );
}
