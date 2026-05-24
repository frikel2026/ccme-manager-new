import Link from "next/link";

const FEATURES = [
  {
    title: "Tenue comptable",
    desc: "Saisie, contrôle et lettrage de toutes vos pièces comptables.",
  },
  {
    title: "États financiers",
    desc: "Bilan, CPC, tableau de flux et liasse fiscale conformes au CGNC.",
  },
  {
    title: "Déclarations fiscales",
    desc: "IS, IR, TVA, taxe professionnelle — dépôt électronique inclus.",
  },
  {
    title: "Paie & CNSS",
    desc: "Bulletins de salaire, déclarations CNSS et virements.",
  },
  {
    title: "Reporting mensuel",
    desc: "Tableaux de bord personnalisés envoyés chaque mois.",
  },
  {
    title: "Conseil fiscal",
    desc: "Optimisation fiscale, assistance lors des contrôles, planification.",
  },
];

export default function ComptabilitePage() {
  return (
    <main className="min-h-screen bg-[var(--ccme-surface)]">
      {/* Hero */}
      <section className="border-b border-[var(--ccme-border)] bg-white px-6 py-20 text-center">
        <p className="text-sm font-semibold uppercase tracking-widest text-[var(--ccme-accent)]">
          Service actif
        </p>
        <h1 className="mt-3 text-4xl font-bold text-[var(--ccme-primary)] sm:text-5xl">
          Comptabilité en ligne
        </h1>
        <p className="mx-auto mt-5 max-w-2xl text-lg text-[var(--ccme-muted)]">
          Externalisez votre comptabilité à CCME. Nos experts gèrent vos livres
          de comptes, vos déclarations fiscales et sociales, et vous fournissent
          un reporting mensuel clair.
        </p>
        <div className="mt-10 flex flex-wrap justify-center gap-4">
          <Link
            href="/comptabilite-en-ligne/demande"
            className="inline-flex h-12 items-center justify-center rounded-lg bg-[var(--ccme-primary)] px-8 text-sm font-semibold text-white shadow hover:opacity-90"
          >
            Demander un accompagnement comptable
          </Link>
          <Link
            href="/contact"
            className="inline-flex h-12 items-center justify-center rounded-lg border border-[var(--ccme-border)] bg-white px-8 text-sm font-semibold text-[var(--ccme-primary)] hover:bg-[var(--ccme-surface)]"
          >
            Nous contacter
          </Link>
        </div>
      </section>

      {/* Prestations */}
      <section className="mx-auto max-w-5xl px-6 py-16">
        <h2 className="text-2xl font-bold text-[var(--ccme-primary)]">Nos prestations</h2>
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f) => (
            <div
              key={f.title}
              className="rounded-xl border border-[var(--ccme-border)] bg-white p-6 shadow-sm"
            >
              <p className="font-semibold text-[var(--ccme-primary)]">{f.title}</p>
              <p className="mt-2 text-sm text-[var(--ccme-muted)]">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA bas */}
      <section className="border-t border-[var(--ccme-border)] bg-white px-6 py-14 text-center">
        <h2 className="text-2xl font-bold text-[var(--ccme-primary)]">
          Prêt à externaliser votre comptabilité ?
        </h2>
        <p className="mx-auto mt-3 max-w-xl text-[var(--ccme-muted)]">
          Remplissez notre formulaire en quelques minutes. Un expert CCME vous
          contactera sous 24 h pour vous proposer une offre adaptée.
        </p>
        <Link
          href="/comptabilite-en-ligne/demande"
          className="mt-8 inline-flex h-12 items-center justify-center rounded-lg bg-[var(--ccme-primary)] px-10 text-sm font-semibold text-white shadow hover:opacity-90"
        >
          Demander un accompagnement comptable
        </Link>
      </section>
    </main>
  );
}
