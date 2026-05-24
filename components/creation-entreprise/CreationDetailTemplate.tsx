import Link from "next/link";
import { creationWorkflowSteps } from "@/lib/content/creation-entreprise";
import type { CreationDetailContent } from "@/lib/content/creation-entreprise";

type CreationDetailTemplateProps = {
  content: CreationDetailContent;
};

export function CreationDetailTemplate({ content }: CreationDetailTemplateProps) {
  const demandeHref = `/creation-entreprise/demande?type=${content.slug}`;

  return (
    <div className="bg-[var(--ccme-surface)]">
      <div className="border-b border-[var(--ccme-border)] bg-[var(--ccme-primary)] text-white">
        <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 sm:py-16">
          <Link
            href="/creation-entreprise"
            className="text-sm font-medium text-white/80 transition-colors hover:text-[var(--ccme-accent)]"
          >
            ← Retour à la création d&apos;entreprise
          </Link>
          <p className="mt-4 text-xs font-semibold uppercase tracking-widest text-[var(--ccme-accent)]">
            CCME Manager — Création
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
            {content.title}
          </h1>
          <p className="mt-4 max-w-3xl text-base leading-relaxed text-white/85">
            {content.description}
          </p>
          <div className="mt-8">
            <Link
              href={demandeHref}
              className="inline-flex h-12 items-center justify-center rounded-lg bg-[var(--ccme-accent)] px-8 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[var(--ccme-accent-light)]"
            >
              Commencer la demande
            </Link>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-5xl space-y-12 px-4 py-12 sm:px-6">
        <section>
          <h2 className="text-xl font-bold text-[var(--ccme-primary)]">
            Pourquoi choisir cette forme avec CCME
          </h2>
          <ul className="mt-4 space-y-3">
            {content.advantages.map((item) => (
              <li
                key={item}
                className="flex gap-3 rounded-lg border border-[var(--ccme-border)] bg-white p-4 text-sm text-[var(--ccme-muted)] shadow-sm"
              >
                <span className="mt-0.5 shrink-0 text-[var(--ccme-accent)]">✓</span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </section>

        <section>
          <h2 className="text-xl font-bold text-[var(--ccme-primary)]">
            Documents généralement requis
          </h2>
          <p className="mt-2 text-sm text-[var(--ccme-muted)]">
            La liste exacte est adaptée à votre projet après analyse du dossier.
          </p>
          <ol className="mt-4 list-decimal space-y-2 pl-5 text-sm text-[var(--ccme-muted)]">
            {content.requiredDocuments.map((doc) => (
              <li key={doc} className="pl-1">
                {doc}
              </li>
            ))}
          </ol>
        </section>

        <section>
          <h2 className="text-xl font-bold text-[var(--ccme-primary)]">
            Déroulement du dossier
          </h2>
          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            {creationWorkflowSteps.map((item) => (
              <Link
                key={item.step}
                href={item.href}
                className="group flex gap-4 rounded-xl border border-[var(--ccme-border)] bg-white p-4 shadow-sm transition-colors hover:border-[var(--ccme-accent)]"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--ccme-primary)] text-sm font-bold text-white group-hover:bg-[var(--ccme-accent)]">
                  {item.step}
                </span>
                <p className="pt-1 text-sm font-medium text-[var(--ccme-primary)] group-hover:text-[var(--ccme-accent)]">
                  {item.label}
                </p>
              </Link>
            ))}
          </div>
        </section>

        <section className="rounded-xl border border-[var(--ccme-border)] bg-white p-8 text-center shadow-sm">
          <h2 className="text-lg font-semibold text-[var(--ccme-primary)]">
            Prêt à lancer votre dossier ?
          </h2>
          <p className="mt-2 text-sm text-[var(--ccme-muted)]">
            Remplissez le formulaire de demande : un conseiller CCME reviendra vers vous sous 24 à 48h ouvrées.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Link
              href={demandeHref}
              className="inline-flex h-12 items-center justify-center rounded-lg bg-[var(--ccme-accent)] px-8 text-sm font-semibold text-white hover:bg-[var(--ccme-accent-light)]"
            >
              Commencer la demande
            </Link>
            <Link
              href="/creation-entreprise/demande"
              className="inline-flex h-12 items-center justify-center rounded-lg border border-[var(--ccme-border)] px-6 text-sm font-semibold text-[var(--ccme-primary)] hover:bg-[var(--ccme-surface)]"
            >
              Commencer la demande
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
