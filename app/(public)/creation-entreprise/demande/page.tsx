import Link from "next/link";
import { Suspense } from "react";
import { CreationDemandeForm } from "@/components/creation-entreprise/CreationDemandeForm";

function FormFallback() {
  return (
    <div className="h-48 w-full animate-pulse rounded-xl border border-[var(--ccme-border)] bg-white p-8 shadow-sm" />
  );
}

export default function CreationDemandePage() {
  return (
    <div className="w-full overflow-x-hidden bg-[var(--ccme-surface)]">
      <div className="mx-auto w-full max-w-5xl px-6 pt-8 pb-12 sm:pt-10">
        <header className="mb-8 border-b border-[var(--ccme-border)] pb-6">
          <Link
            href="/creation-entreprise"
            className="text-sm font-medium text-[var(--ccme-accent)] hover:underline"
          >
            ← Retour à la création d&apos;entreprise
          </Link>
          <h1 className="mt-3 text-2xl font-bold text-[var(--ccme-primary)] sm:text-3xl">
            Demande de création de société
          </h1>
          <p className="mt-2 text-sm text-[var(--ccme-muted)]">
            Parcours en 8 étapes — boutons en bas du formulaire.
          </p>
        </header>

        <Suspense fallback={<FormFallback />}>
          <CreationDemandeForm />
        </Suspense>
      </div>
    </div>
  );
}
