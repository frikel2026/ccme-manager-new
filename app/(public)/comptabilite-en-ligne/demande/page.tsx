import { Suspense } from "react";
import { AccountingRequestForm } from "@/components/comptabilite/AccountingRequestForm";

export const metadata = { title: "Demande d'accompagnement comptable — CCME" };

export default function Page() {
  return (
    <main className="min-h-screen bg-[var(--ccme-surface)] px-4 py-12">
      <div className="mx-auto max-w-3xl">
        <div className="mb-8 text-center">
          <p className="text-sm font-semibold uppercase tracking-widest text-[var(--ccme-accent)]">
            Comptabilité en ligne
          </p>
          <h1 className="mt-2 text-3xl font-bold text-[var(--ccme-primary)]">
            Demande d&apos;accompagnement comptable
          </h1>
          <p className="mt-3 text-[var(--ccme-muted)]">
            Remplissez ce formulaire. Un expert CCME vous recontactera sous 24 h.
          </p>
        </div>
        <Suspense fallback={<p className="text-center text-[var(--ccme-muted)]">Chargement…</p>}>
          <AccountingRequestForm />
        </Suspense>
      </div>
    </main>
  );
}
