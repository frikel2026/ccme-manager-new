export const TYPE_ACTE_OPTIONS = [
  { value: "constitution", label: "Constitution" },
  { value: "modification", label: "Modification" },
  { value: "dissolution", label: "Dissolution" },
  { value: "cession_parts", label: "Cession de parts" },
  { value: "pv_ag", label: "PV AG" },
  { value: "contrat", label: "Contrat" },
  { value: "convention", label: "Convention" },
  { value: "autre", label: "Autre" },
];

export const ACTE_STATUTS = ["brouillon", "en_cours", "depose", "valide", "archive"] as const;
export type ActeStatut = (typeof ACTE_STATUTS)[number];

export const ACTE_STATUT_LABELS: Record<ActeStatut, string> = {
  brouillon: "Brouillon",
  en_cours: "En cours",
  depose: "Déposé",
  valide: "Validé",
  archive: "Archivé",
};

export const ACTE_STATUT_COLORS: Record<ActeStatut, string> = {
  brouillon: "bg-slate-500/20 text-slate-300",
  en_cours: "bg-blue-500/20 text-blue-300",
  depose: "bg-amber-500/20 text-amber-300",
  valide: "bg-emerald-500/20 text-emerald-300",
  archive: "bg-gray-500/20 text-gray-400",
};

export function alerteLevel(date: string | null | undefined): "none" | "j30" | "j7" | "past" {
  if (!date) return "none";
  const d = new Date(date);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  d.setHours(0, 0, 0, 0);
  const diff = Math.ceil((d.getTime() - today.getTime()) / 86400000);
  if (diff < 0) return "past";
  if (diff <= 7) return "j7";
  if (diff <= 30) return "j30";
  return "none";
}
