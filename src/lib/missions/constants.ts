export const TACHE_STATUTS = ["todo", "en_cours", "revision", "termine", "bloque"] as const;
export type TacheStatut = (typeof TACHE_STATUTS)[number];

export const TACHE_STATUT_LABELS: Record<TacheStatut, string> = {
  todo: "À faire",
  en_cours: "En cours",
  revision: "Révision",
  termine: "Terminé",
  bloque: "Bloqué",
};

export const TACHE_STATUT_COLORS: Record<TacheStatut, string> = {
  todo: "bg-slate-500/20 text-slate-300",
  en_cours: "bg-blue-500/20 text-blue-300",
  revision: "bg-amber-500/20 text-amber-300",
  termine: "bg-emerald-500/20 text-emerald-300",
  bloque: "bg-red-500/20 text-red-300",
};

export const MISSION_STATUTS = [
  "en_attente",
  "en_cours",
  "en_revision",
  "terminee",
  "suspendue",
  "annulee",
] as const;

export const MISSION_STATUT_LABELS: Record<string, string> = {
  en_attente: "En attente",
  en_cours: "En cours",
  en_revision: "En révision",
  terminee: "Terminée",
  suspendue: "Suspendue",
  annulee: "Annulée",
};

export const TYPE_MISSION_OPTIONS = [
  { value: "audit", label: "Audit" },
  { value: "comptabilite", label: "Comptabilité" },
  { value: "fiscalite", label: "Fiscalité" },
  { value: "juridique", label: "Juridique" },
  { value: "social", label: "Social" },
  { value: "conseil", label: "Conseil" },
  { value: "formation", label: "Formation" },
  { value: "autre", label: "Autre" },
];

export const TYPE_FACTURATION_OPTIONS = [
  { value: "regie", label: "Régie" },
  { value: "forfait", label: "Forfait" },
  { value: "abonnement", label: "Abonnement" },
  { value: "non_facturable", label: "Non facturable" },
];

export const PRIORITE_OPTIONS = [
  { value: "haute", label: "Haute" },
  { value: "normale", label: "Normale" },
  { value: "basse", label: "Basse" },
];
