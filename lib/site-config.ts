/**
 * Coordonnées et identité publique du cabinet CCME.
 */
export const siteContact = {
  cabinet: "CONSULTING MAGHREB EXPERTISE",
  shortName: "CCME",
  email: "info@ccme.ma",
  phones: ["0660040804", "0644080749"] as const,
  city: "Tanger, Maroc",
} as const;

export type SiteContact = typeof siteContact;
