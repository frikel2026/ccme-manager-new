import Link from "next/link";

export const metadata = { title: "Documents comptables — CCME" };

const REQUIRED_DOCS = [
  { label: "Factures de ventes",                   note: "Factures émises sur la période" },
  { label: "Factures d'achats",                    note: "Factures fournisseurs" },
  { label: "Relevés bancaires",                    note: "Pour chaque compte bancaire" },
  { label: "Journal de caisse",                    note: "Si transactions en espèces" },
  { label: "Bulletins de paie",                    note: "Si gestion de la paie incluse" },
  { label: "Déclaration CNSS",                     note: "Bordereau CNSS mensuel" },
  { label: "Contrats et conventions (nouveaux)",   note: "Contrats signés sur la période" },
  { label: "Autres pièces justificatives",          note: "Notes de frais, ordres de virement…" },
];

export default function Page() {
  return (
    <main className="min-h-screen bg-[var(--ccme-surface)] px-4 py-16">
      <div className="mx-auto max-w-2xl">
        <div className="text-center">
          <p className="text-sm font-semibold uppercase tracking-widest text-[var(--ccme-accent)]">
            Comptabilité en ligne
          </p>
          <h1 className="mt-2 text-3xl font-bold text-[var(--ccme-primary)]">
            Documents à transmettre
          </h1>
          <p className="mt-3 text-[var(--ccme-muted)]">
            Transmettez chaque mois les documents ci-dessous à votre gestionnaire CCME
            pour permettre la saisie comptable dans les délais.
          </p>
        </div>

        <ul className="mt-10 space-y-3">
          {REQUIRED_DOCS.map((d) => (
            <li
              key={d.label}
              className="flex items-start gap-4 rounded-xl border border-[var(--ccme-border)] bg-white p-4 shadow-sm"
            >
              <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--ccme-primary)] text-xs font-bold text-white">
                ✓
              </span>
              <div>
                <p className="font-medium text-[var(--ccme-primary)]">{d.label}</p>
                <p className="text-sm text-[var(--ccme-muted)]">{d.note}</p>
              </div>
            </li>
          ))}
        </ul>

        <div className="mt-10 rounded-xl border border-[var(--ccme-border)] bg-white p-6 text-center shadow-sm">
          <p className="text-sm text-[var(--ccme-muted)]">
            La transmission sécurisée de vos documents est disponible depuis votre espace client.
            Si vous n&apos;avez pas encore d&apos;espace client actif, déposez une demande.
          </p>
          <Link
            href="/comptabilite-en-ligne/demande"
            className="mt-5 inline-flex h-11 items-center justify-center rounded-lg bg-[var(--ccme-primary)] px-8 text-sm font-semibold text-white hover:opacity-90"
          >
            Déposer une demande d&apos;accompagnement
          </Link>
        </div>
      </div>
    </main>
  );
}
