import Link from "next/link";
import type { ModificationSlug } from "@/lib/modification-entreprise/catalog";

type Props = {
  slug: ModificationSlug;
  label?: string;
};

/**
 * Bouton "Démarrer la demande" qui ouvre /modification-entreprise/demande?type=<slug>.
 * Utilisé sur chaque landing de modification.
 */
export function ModificationStartCTA({ slug, label }: Props) {
  return (
    <div className="mt-2 flex flex-wrap items-center gap-3 rounded-lg border border-[var(--ccme-border)] bg-[var(--ccme-surface)] p-4">
      <p className="flex-1 text-sm text-[var(--ccme-muted)]">
        Démarrez maintenant votre demande. Le cabinet CCME vous accompagne sur les 6
        étapes : demande, documents, rédaction, validation, dépôt, clôture.
      </p>
      <Link
        href={`/modification-entreprise/demande?type=${slug}`}
        className="inline-flex h-10 items-center rounded-lg bg-[var(--ccme-accent)] px-5 text-sm font-semibold text-white transition-colors hover:bg-[var(--ccme-accent-light)]"
      >
        {label ?? "Démarrer la demande"}
      </Link>
    </div>
  );
}
