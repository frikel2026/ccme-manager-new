import type { CatalogSeedRow } from "@/lib/compliance/formalities/catalog-seed";

function slugCode(label: string): string {
  return label
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_|_$/g, "")
    .slice(0, 80);
}

type StaticObligation = { label: string; category: string };

const RAW: StaticObligation[] = [
  { label: "Déclaration TVA mensuelle", category: "fiscale" },
  { label: "Déclaration TVA trimestrielle", category: "fiscale" },
  { label: "Déclaration IS", category: "fiscale" },
  { label: "Acomptes provisionnels IS", category: "fiscale" },
  { label: "Cotisation minimale", category: "fiscale" },
  { label: "Reliquat IS", category: "fiscale" },
  { label: "IR salaires", category: "fiscale" },
  { label: "RAS TVA", category: "fiscale" },
  { label: "RAS rémunérations allouées à des tiers", category: "fiscale" },
  { label: "État 9421", category: "fiscale" },
  { label: "Liasse fiscale", category: "fiscale" },
  { label: "Taxe professionnelle", category: "fiscale" },
  { label: "Taxe de services communaux", category: "fiscale" },
  { label: "Taxe terrains non bâtis", category: "fiscale" },
  { label: "Taxe débit de boissons", category: "fiscale" },
  { label: "Taxe terrasse", category: "fiscale" },
  { label: "Taxe enseignes et panneaux publicitaires", category: "fiscale" },
  { label: "Déclaration gasoil", category: "fiscale" },
  { label: "Contrôle fiscal", category: "fiscale" },
  { label: "Réclamation fiscale", category: "fiscale" },
  { label: "Déclaration CNSS mensuelle", category: "sociale" },
  { label: "Paiement CNSS", category: "sociale" },
  { label: "Déclaration AMO", category: "sociale" },
  { label: "Affiliation CNSS", category: "sociale" },
  { label: "Immatriculation salarié CNSS", category: "sociale" },
  { label: "Sortie salarié CNSS", category: "sociale" },
  { label: "Préparation paie", category: "sociale" },
  { label: "Bulletin de paie", category: "sociale" },
  { label: "Livre de paie", category: "sociale" },
  { label: "Déclaration ANAPEC", category: "sociale" },
  { label: "Approbation des comptes annuels", category: "juridique" },
  { label: "AGO annuelle", category: "juridique" },
  { label: "Dépôt états de synthèse au tribunal", category: "juridique" },
  { label: "Dépôt PV au greffe", category: "juridique" },
  { label: "Registre de commerce", category: "juridique" },
  { label: "Bénéficiaires effectifs", category: "juridique" },
  { label: "Registre des associés", category: "juridique" },
  { label: "Registre des décisions", category: "juridique" },
  { label: "Publication journal d'annonces légales", category: "juridique" },
  { label: "Publication bulletin officiel", category: "juridique" },
  { label: "Légalisation documents", category: "juridique" },
  { label: "Suivi dossier tribunal", category: "juridique" },
  { label: "Déclaration Office des Changes", category: "office_change" },
  { label: "Déclaration importation", category: "office_change" },
  { label: "Déclaration exportation", category: "office_change" },
  { label: "Paiement fournisseur étranger", category: "office_change" },
  { label: "Justificatifs transfert international", category: "office_change" },
  { label: "Dossier investissement étranger", category: "office_change" },
  { label: "Compte courant associé étranger", category: "office_change" },
  { label: "Prêt étranger", category: "office_change" },
  { label: "Déclaration créances et dettes extérieures", category: "office_change" },
  { label: "Demande attestation fiscale", category: "administrative" },
  { label: "Demande attestation CNSS", category: "administrative" },
  { label: "Demande attestation ICE", category: "administrative" },
  { label: "Demande certificat négatif", category: "administrative" },
  { label: "Création identifiant fiscal", category: "administrative" },
  { label: "Création taxe professionnelle", category: "administrative" },
  { label: "Création compte DGI", category: "administrative" },
  { label: "Création compte CNSS", category: "administrative" },
  { label: "Création compte ANAPEC", category: "administrative" },
  { label: "Demande caution bancaire", category: "administrative" },
  { label: "Dépôt dossier administratif", category: "administrative" },
  { label: "Collecte documents client", category: "autre" },
  { label: "Relance client", category: "autre" },
  { label: "Classement documents", category: "autre" },
  { label: "Upload GED", category: "autre" },
  { label: "Contrôle dossier", category: "autre" },
  { label: "Conseil client", category: "autre" },
  { label: "Suivi paiement honoraires", category: "autre" },
  { label: "Facturation honoraires", category: "autre" },
  { label: "Suivi impayés", category: "autre" },
  { label: "Mission exceptionnelle", category: "autre" },
];

/** Bibliothèque timesheet (prioritaire dans le select) */
export const TIMESHEET_STATIC_CATALOG: CatalogSeedRow[] = RAW.map((row) => ({
  code: slugCode(row.label),
  label: row.label,
  category: row.category === "office_change" ? "office_changes" : row.category === "autre" ? "cabinet" : row.category,
  subcategory_code: "timesheet",
  periodicity: "one_off" as const,
  is_active: true,
}));
