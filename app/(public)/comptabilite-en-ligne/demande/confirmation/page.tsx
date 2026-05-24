import Link from "next/link";

export const metadata = { title: "Demande envoyée — CCME" };

export default function Page() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[var(--ccme-surface)] px-4">
      <div className="mx-auto max-w-lg rounded-2xl border border-[var(--ccme-border)] bg-white p-10 text-center shadow-sm">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-3xl">
          ✓
        </div>
        <h1 className="mt-6 text-2xl font-bold text-[var(--ccme-primary)]">
          Demande envoyée avec succès
        </h1>
        <p className="mt-3 text-[var(--ccme-muted)]">
          Merci pour votre demande d&apos;accompagnement comptable. Un expert CCME vous
          contactera dans les prochaines 24 heures ouvrables.
        </p>
        <p className="mt-2 text-sm text-[var(--ccme-muted)]">
          En attendant, vous pouvez nous joindre directement par téléphone ou email
          via notre page{" "}
          <Link href="/contact" className="underline">
            contact
          </Link>
          .
        </p>
        <Link
          href="/"
          className="mt-8 inline-flex h-11 items-center justify-center rounded-lg border border-[var(--ccme-border)] bg-white px-6 text-sm font-semibold text-[var(--ccme-primary)] hover:bg-[var(--ccme-surface)]"
        >
          Retour à l&apos;accueil
        </Link>
      </div>
    </main>
  );
}
