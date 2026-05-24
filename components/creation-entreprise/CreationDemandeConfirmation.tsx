"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { getLegalFormConfig, isLegalFormSlug } from "@/lib/creation-entreprise/legal-forms";
import {
  findRequestByRef,
  getLastDossierRef,
  type CompanyCreationRequest,
} from "@/lib/creation-entreprise/storage";

function companyLabel(slug: string): string {
  if (isLegalFormSlug(slug)) {
    return getLegalFormConfig(slug).label;
  }
  return slug;
}

export function CreationDemandeConfirmation() {
  const searchParams = useSearchParams();
  const [request, setRequest] = useState<CompanyCreationRequest | null>(null);

  useEffect(() => {
    const refParam = searchParams.get("ref");
    const ref = refParam || getLastDossierRef();
    if (ref) {
      const found = findRequestByRef(ref);
      setRequest(found ?? null);
    }
  }, [searchParams]);

  const dossierRef = request?.dossierRef ?? searchParams.get("ref") ?? "—";

  return (
    <div className="rounded-xl border border-[var(--ccme-border)] bg-white p-8 shadow-sm sm:p-10">
      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-3xl text-emerald-600">
        ✓
      </div>
      <h1 className="mt-6 text-center text-2xl font-bold text-[var(--ccme-primary)]">
        Votre demande a été enregistrée avec succès
      </h1>
      <p className="mt-2 text-center text-sm text-[var(--ccme-muted)]">
        Merci pour votre confiance. Le cabinet CCME prendra contact avec vous sous 24 à 48h
        ouvrées.
      </p>

      <div className="mx-auto mt-8 max-w-md rounded-lg border border-[var(--ccme-accent)]/30 bg-[var(--ccme-accent)]/10 px-6 py-4 text-center">
        <p className="text-xs font-medium uppercase tracking-wider text-[var(--ccme-muted)]">
          Numéro de dossier
        </p>
        <p className="mt-1 text-2xl font-bold text-[var(--ccme-primary)]">{dossierRef}</p>
      </div>

      {request && (
        <dl className="mx-auto mt-6 max-w-md space-y-2 text-sm">
          <div className="flex justify-between gap-4 border-b border-[var(--ccme-border)] py-2">
            <dt className="text-[var(--ccme-muted)]">Forme juridique</dt>
            <dd className="font-medium text-[var(--ccme-primary)]">
              {companyLabel(request.legalForm)}
            </dd>
          </div>
          <div className="flex justify-between gap-4 border-b border-[var(--ccme-border)] py-2">
            <dt className="text-[var(--ccme-muted)]">Dénomination</dt>
            <dd className="font-medium text-[var(--ccme-primary)]">
              {request.companyInformation.denomination}
            </dd>
          </div>
          <div className="flex justify-between gap-4 border-b border-[var(--ccme-border)] py-2">
            <dt className="text-[var(--ccme-muted)]">Statut</dt>
            <dd className="font-medium text-[var(--ccme-primary)]">{request.status}</dd>
          </div>
          <div className="flex justify-between gap-4 py-2">
            <dt className="text-[var(--ccme-muted)]">Contact</dt>
            <dd className="font-medium text-[var(--ccme-primary)]">{request.contact.name}</dd>
          </div>
        </dl>
      )}

      <div className="mt-8 rounded-lg bg-[var(--ccme-surface)] p-5">
        <h2 className="font-semibold text-[var(--ccme-primary)]">Prochaines étapes</h2>
        <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm text-[var(--ccme-muted)]">
          <li>Analyse par le cabinet CCME</li>
          <li>Vérification des informations</li>
          <li>Demande des pièces complémentaires si nécessaire</li>
          <li>Préparation des actes</li>
        </ol>
      </div>

      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link
          href="/creation-entreprise"
          className="inline-flex h-11 items-center rounded-lg border border-black bg-white px-6 text-sm font-semibold text-black hover:bg-neutral-100"
        >
          Retour à la création d&apos;entreprise
        </Link>
        <Link
          href="/client/dashboard"
          className="inline-flex h-11 items-center rounded-lg bg-black px-6 text-sm font-semibold text-white hover:bg-neutral-800"
        >
          Aller à l&apos;espace client
        </Link>
      </div>

      <p className="mt-6 text-center text-xs text-[var(--ccme-muted)]">
        Demande enregistrée localement (démonstration). Référence stockée dans votre navigateur.
      </p>
    </div>
  );
}
