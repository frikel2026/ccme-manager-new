import Link from "next/link";
import {
  creationCompanyOptions,
  creationDetailBySlug,
  creationWorkflowSteps,
} from "@/lib/content/creation-entreprise";

export default function CreationEntreprisePage() {
  return (
    <div className="bg-[var(--ccme-surface)]">
      <section className="border-b border-[var(--ccme-border)] bg-[var(--ccme-primary)] text-white">
        <div className="mx-auto max-w-6xl px-6 py-16 sm:py-20">
          <p className="text-xs font-semibold uppercase tracking-widest text-[var(--ccme-accent)]">
            CCME Manager — Offre cabinet
          </p>
          <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl lg:text-5xl">
            Création d&apos;entreprise au Maroc
          </h1>
          <p className="mt-5 max-w-3xl text-lg leading-relaxed text-white/85">
            Du choix de la forme juridique à l&apos;immatriculation au registre de commerce, CCME
            structure votre projet : statuts, capital, associés et formalités OMPIC — le tout suivi
            dans un parcours clair et traçable.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/creation-entreprise/demande"
              className="inline-flex h-12 items-center justify-center rounded-lg bg-[var(--ccme-accent)] px-6 text-sm font-semibold text-white hover:bg-[var(--ccme-accent-light)]"
            >
              Démarrer une demande
            </Link>
            <Link
              href="/contact"
              className="inline-flex h-12 items-center justify-center rounded-lg border border-white/35 px-6 text-sm font-semibold text-white hover:bg-white/10"
            >
              Parler à un conseiller
            </Link>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-6 py-14">
        <div className="mx-auto max-w-3xl text-center">
          <h2 className="text-2xl font-bold text-[var(--ccme-primary)]">
            Un accompagnement professionnel, de bout en bout
          </h2>
          <p className="mt-3 text-[var(--ccme-muted)]">
            Chaque création est unique. Nous consolidons vos informations, sécurisons la
            conformité des actes et pilotons les délais auprès des administrations, tout en vous
            tenant informé dans votre espace client CCME Manager.
          </p>
        </div>

        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {creationCompanyOptions.map(({ slug, href }) => {
            const detail = creationDetailBySlug[slug];
            return (
              <article
                key={slug}
                className="flex flex-col rounded-2xl border border-[var(--ccme-border)] bg-white p-6 shadow-sm transition-shadow hover:shadow-md"
              >
                <span className="inline-flex w-fit rounded-full bg-[var(--ccme-primary)]/10 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-[var(--ccme-primary)]">
                  {detail.shortLabel}
                </span>
                <h3 className="mt-4 text-lg font-bold text-[var(--ccme-primary)]">
                  {detail.title}
                </h3>
                <p className="mt-2 flex-1 text-sm leading-relaxed text-[var(--ccme-muted)]">
                  {detail.cardSummary}
                </p>
                <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:items-center">
                  <Link
                    href={href}
                    className="inline-flex h-11 flex-1 items-center justify-center rounded-lg border border-[var(--ccme-border)] text-sm font-semibold text-[var(--ccme-primary)] transition-colors hover:bg-[var(--ccme-surface)]"
                  >
                    En savoir plus
                  </Link>
                  <Link
                    href={`/creation-entreprise/demande?type=${slug}`}
                    className="inline-flex h-11 flex-1 items-center justify-center rounded-lg bg-[var(--ccme-accent)] text-sm font-semibold text-white transition-colors hover:bg-[var(--ccme-accent-light)]"
                  >
                    Commencer la demande
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      <section className="border-t border-[var(--ccme-border)] bg-white">
        <div className="mx-auto max-w-6xl px-6 py-14">
          <div className="mx-auto max-w-3xl text-center">
            <h2 className="text-2xl font-bold text-[var(--ccme-primary)]">
              Parcours type de création
            </h2>
            <p className="mt-3 text-sm text-[var(--ccme-muted)]">
              Sept étapes pour structurer le dossier, du premier contact à la clôture administrative.
              Cliquez sur une étape pour accéder au formulaire correspondant.
            </p>
          </div>

          <ol className="mx-auto mt-12 grid max-w-5xl gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {creationWorkflowSteps.map((item) => (
              <li key={item.step}>
                <Link
                  href={item.href}
                  className="group relative flex gap-4 rounded-xl border border-[var(--ccme-border)] bg-[var(--ccme-surface)] p-5 transition-all hover:border-[var(--ccme-accent)] hover:bg-white hover:shadow-md"
                >
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--ccme-primary)] text-sm font-bold text-white transition-colors group-hover:bg-[var(--ccme-accent)]">
                    {item.step}
                  </span>
                  <div className="flex-1">
                    <p className="font-semibold text-[var(--ccme-primary)] group-hover:text-[var(--ccme-accent)]">
                      {item.label}
                    </p>
                    <p className="mt-1 text-xs text-[var(--ccme-muted)]">{item.hint}</p>
                    <span className="mt-2 inline-block text-xs font-medium text-[var(--ccme-accent)] opacity-0 transition-opacity group-hover:opacity-100">
                      Accéder à cette étape →
                    </span>
                  </div>
                </Link>
              </li>
            ))}
          </ol>

          <div className="mx-auto mt-12 max-w-2xl rounded-xl border border-dashed border-[var(--ccme-border)] bg-[var(--ccme-surface)] p-6 text-center">
            <p className="text-sm text-[var(--ccme-muted)]">
              Les délais varient selon la forme, la complétude du dossier et les instances. Les
              échéances réelles sont communiquées dossier par dossier.
            </p>
            <Link
              href="/creation-entreprise/demande"
              className="mt-4 inline-flex h-11 items-center justify-center rounded-lg bg-[var(--ccme-primary)] px-6 text-sm font-semibold text-white hover:bg-[var(--ccme-primary-light)]"
            >
              Commencer la demande
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
