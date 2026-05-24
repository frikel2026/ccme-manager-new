import type { NavGroup, NavItem } from "./types";

export const publicMainNav: NavGroup[] = [
  { label: "Services", href: "/services" },
  {
    label: "Création",
    href: "/creation-entreprise",
    items: [
      { href: "/creation-entreprise/sarl", label: "SARL" },
      { href: "/creation-entreprise/sarl-au", label: "SARL AU" },
      { href: "/creation-entreprise/sas", label: "SAS" },
      { href: "/creation-entreprise/sa", label: "SA" },
      { href: "/creation-entreprise/filiale", label: "Filiale" },
      { href: "/creation-entreprise/succursale", label: "Succursale" },
    ],
  },
  {
    label: "Modification",
    href: "/modification-entreprise",
    items: [
      {
        href: "/modification-entreprise/changement-gerant",
        label: "Changement de gérant",
      },
      {
        href: "/modification-entreprise/transfert-siege",
        label: "Transfert de siège",
      },
      {
        href: "/modification-entreprise/changement-activite",
        label: "Changement d'activité",
      },
      {
        href: "/modification-entreprise/changement-denomination",
        label: "Changement de dénomination",
      },
      {
        href: "/modification-entreprise/augmentation-capital",
        label: "Augmentation de capital",
      },
      {
        href: "/modification-entreprise/cession-parts",
        label: "Cession de parts",
      },
      {
        href: "/modification-entreprise/reduction-capital",
        label: "Réduction de capital",
      },
      {
        href: "/modification-entreprise/mise-a-jour-statuts",
        label: "Mise à jour des statuts",
      },
      {
        href: "/modification-entreprise/pouvoirs-signataire",
        label: "Pouvoirs / signataire",
      },
      {
        href: "/modification-entreprise/transformation-forme-juridique",
        label: "Transformation de forme juridique",
      },
      { href: "/modification-entreprise/dissolution", label: "Dissolution" },
      { href: "/modification-entreprise/liquidation", label: "Liquidation" },
    ],
  },
  { label: "Comptabilité", href: "/comptabilite-en-ligne" },
  { label: "Fiscalité", href: "/fiscalite" },
  { label: "Paie & CNSS", href: "/paie-cnss" },
  { label: "Calendrier fiscal", href: "/calendrier-fiscal" },
  { label: "Tarifs", href: "/tarifs" },
  { label: "Contact", href: "/contact" },
];

export const publicFooterNav: NavItem[] = [
  { href: "/depot-marque", label: "Dépôt de marque" },
  { href: "/coffre-fort-documentaire", label: "Coffre-fort documentaire" },
  { href: "/faq", label: "FAQ" },
  { href: "/blog", label: "Blog" },
];
