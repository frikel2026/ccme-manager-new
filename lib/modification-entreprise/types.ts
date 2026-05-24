import type { LegalFormSlug } from "@/lib/creation-entreprise/types";
import type { ModificationSlug } from "./catalog";

export type ModificationRequest = {
  id: string;
  dossierRef: string;
  createdAt: string;
  status:
    | "Nouvelle demande"
    | "En traitement"
    | "En rédaction"
    | "Validée"
    | "Déposée"
    | "Clôturée";
  modificationSlug: ModificationSlug;
  operationCode: string;
  operationSubtypeCode: string | null;
  legalForm: LegalFormSlug;
  /** Identification société */
  company: {
    denomination: string;
    rcNumber: string;
    ice: string;
    siege: string;
  };
  /** Contact demandeur */
  contact: {
    fullName: string;
    email: string;
    phone: string;
  };
  /** Variables saisies pour la rédaction. */
  documentVariables: Record<string, string>;
  /** ID Supabase du dossier créé (si remontée serveur réussie). */
  supabaseDossierId?: string;
};
