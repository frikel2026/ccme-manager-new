import Link from "next/link";

export const metadata = { title: "Reporting comptable — CCME" };

export default function Page() {
  return (
    <main className="min-h-screen bg-[var(--ccme-surface)] px-4 py-16">
      <div className="mx-auto max-w-2xl text-center">
        <p className="text-sm font-semibold uppercase tracking-widest text-[var(--ccme-accent)]">
          Comptabilité en ligne
        </p>
        <h1 className="mt-2 text-3xl font-bold text-[var(--ccme-primary)]">
          Reporting mensuel
        </h1>
        <p className="mt-4 text-[var(--ccme-muted)]">
          Reporting en attente des données comptables.
        </p>
        <p className="mt-2 text-sm text-[var(--ccme-muted)]">
          Chaque mois, dès la clôture de vos écritures, CCME vous adresse un rapport
          de synthèse incluant votre situation de trésorerie, votre résultat provisoire
          et le suivi de vos indicateurs clés.
        </p>

        <div className="mt-10 grid gap-4 text-left sm:grid-cols-2">
          {[
            { title: "Situation de trésorerie",  desc: "Position bancaire et caisse en temps réel." },
            { title: "Résultat provisoire",       desc: "Estimation du résultat mensuel avant clôture." },
            { title: "TVA à reverser",            desc: "Montant de TVA collectée – TVA déductible." },
            { title: "Charges par catégorie",     desc: "Analyse des charges par poste comptable." },
          ].map((r) => (
            <div key={r.title} className="rounded-xl border border-[var(--ccme-border)] bg-white p-5 shadow-sm">
              <p className="font-semibold text-[var(--ccme-primary)]">{r.title}</p>
              <p className="mt-1 text-sm text-[var(--ccme-muted)]">{r.desc}</p>
              <p className="mt-3 text-xs text-[var(--ccme-muted)] italic">
                Reporting en attente des données comptables.
              </p>
            </div>
          ))}
        </div>

        <div className="mt-10 rounded-xl border border-[var(--ccme-border)] bg-white p-6 shadow-sm">
          <p className="text-sm text-[var(--ccme-muted)]">
            Le reporting personnalisé est transmis chaque mois à votre adresse email.
            Pour y accéder, vous devez avoir un dossier comptable actif chez CCME.
          </p>
          <Link
            href="/comptabilite-en-ligne/demande"
            className="mt-5 inline-flex h-11 items-center justify-center rounded-lg bg-[var(--ccme-primary)] px-8 text-sm font-semibold text-white hover:opacity-90"
          >
            Démarrer avec CCME
          </Link>
        </div>
      </div>
    </main>
  );
}
