"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import {
  findRequestByRef,
  getLastDossierRef,
} from "@/lib/modification-entreprise/storage";
import type { ModificationRequest } from "@/lib/modification-entreprise/types";
import { getModificationBySlug } from "@/lib/modification-entreprise/catalog";

export function ModificationConfirmation() {
  const searchParams = useSearchParams();
  const [request, setRequest] = useState<ModificationRequest | null>(null);

  useEffect(() => {
    const ref = searchParams.get("ref") ?? getLastDossierRef();
    if (!ref) return;
    const found = findRequestByRef(ref);
    if (found) setRequest(found);
  }, [searchParams]);

  if (!request) {
    return (
      <div className="rounded-xl border border-[var(--ccme-border)] bg-white p-6 text-sm text-[var(--ccme-muted)] shadow-sm">
        Aucune demande trouvée. Vous avez peut-être ouvert cette page sans avoir
        soumis le formulaire.
        <div className="mt-4">
          <Link
            href="/modification-entreprise"
            className="inline-flex h-10 items-center rounded-lg bg-[var(--ccme-accent)] px-4 text-sm font-semibold text-white"
          >
            Retour aux services
          </Link>
        </div>
      </div>
    );
  }

  const def = getModificationBySlug(request.modificationSlug);

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-5 text-emerald-900 shadow-sm">
        <p className="text-lg font-semibold">Merci, votre demande a bien été enregistrée.</p>
        <p className="mt-1 text-sm">
          Référence dossier :{" "}
          <span className="font-mono font-semibold">{request.dossierRef}</span>
        </p>
        {request.supabaseDossierId && (
          <p className="mt-1 text-xs text-emerald-800">
            Dossier interne CCME créé (ID : {request.supabaseDossierId}).
          </p>
        )}
      </div>

      <div className="rounded-xl border border-[var(--ccme-border)] bg-white p-5 text-sm shadow-sm">
        <p className="font-semibold text-[var(--ccme-primary)]">Détails</p>
        <ul className="mt-3 space-y-1 text-[var(--ccme-muted)]">
          <li>
            Opération :{" "}
            <span className="text-[var(--ccme-primary)]">
              {def?.label ?? request.operationCode}
            </span>
          </li>
          {request.operationSubtypeCode && def && (
            <li>
              Sous-type :{" "}
              <span className="text-[var(--ccme-primary)]">
                {def.subtypes.find((s) => s.code === request.operationSubtypeCode)
                  ?.label ?? request.operationSubtypeCode}
              </span>
            </li>
          )}
          <li>
            Société :{" "}
            <span className="text-[var(--ccme-primary)]">
              {request.company.denomination}
            </span>
          </li>
          <li>
            Contact :{" "}
            <span className="text-[var(--ccme-primary)]">
              {request.contact.fullName} — {request.contact.email}
            </span>
          </li>
          <li>
            Statut actuel : <span className="text-[var(--ccme-primary)]">{request.status}</span>
          </li>
        </ul>
      </div>

      <div className="rounded-xl border border-[var(--ccme-border)] bg-white p-5 text-sm shadow-sm">
        <p className="font-semibold text-[var(--ccme-primary)]">Prochaines étapes</p>
        <ol className="mt-3 list-decimal space-y-1 pl-5 text-[var(--ccme-muted)]">
          <li>Réception et vérification du dossier par le cabinet CCME.</li>
          <li>Collecte des documents manquants si nécessaire.</li>
          <li>Rédaction des actes juridiques (déjà initiée).</li>
          <li>Validation conjointe avant dépôt.</li>
          <li>Dépôt OMPIC / Tribunal et clôture du dossier.</li>
        </ol>
      </div>

      <div className="flex gap-3">
        <Link
          href="/modification-entreprise"
          className="inline-flex h-10 items-center rounded-lg border border-black bg-white px-4 text-sm font-semibold text-black hover:bg-neutral-100"
        >
          Retour aux services
        </Link>
        <Link
          href="/contact"
          className="inline-flex h-10 items-center rounded-lg bg-[var(--ccme-accent)] px-4 text-sm font-semibold text-white"
        >
          Nous contacter
        </Link>
      </div>
    </div>
  );
}
