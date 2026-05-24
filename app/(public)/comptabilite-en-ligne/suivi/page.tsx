import Link from "next/link";

export const metadata = { title: "Suivi de dossier comptable — CCME" };

export default function Page() {
  return (
    <main className="min-h-screen bg-[var(--ccme-surface)] px-4 py-16">
      <div className="mx-auto max-w-2xl text-center">
        <p className="text-sm font-semibold uppercase tracking-widest text-[var(--ccme-accent)]">
          Espace client
        </p>
        <h1 className="mt-2 text-3xl font-bold text-[var(--ccme-primary)]">
          Suivi de votre dossier comptable
        </h1>
        <p className="mt-4 text-[var(--ccme-muted)]">
          Le suivi en ligne de votre dossier comptable est disponible dans votre
          espace client personnel, accessible sur invitation de votre gestionnaire CCME.
        </p>
        <div className="mt-8 rounded-xl border border-[var(--ccme-border)] bg-white p-6 shadow-sm">
          <p className="text-sm text-[var(--ccme-muted)]">
            Vous n&apos;avez pas encore de dossier actif ?
          </p>
          <Link
            href="/comptabilite-en-ligne/demande"
            className="mt-4 inline-flex h-11 items-center justify-center rounded-lg bg-[var(--ccme-primary)] px-8 text-sm font-semibold text-white hover:opacity-90"
          >
            Déposer une demande
          </Link>
        </div>
        <p className="mt-6 text-sm text-[var(--ccme-muted)]">
          Vous avez déjà un dossier ?{" "}
          <Link href="/contact" className="font-medium text-[var(--ccme-accent)] underline">
            Contactez votre gestionnaire
          </Link>
          .
        </p>
      </div>
    </main>
  );
}
