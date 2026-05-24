import { siteContact } from "@/lib/site-config";

export const APP_NAME = "CCME Manager";
export const APP_BRAND_LINE = "CCME — Cabinet Consulting Maghreb Expertise";
export const APP_TAGLINE =
  "Plateforme marocaine de gestion juridique, comptable, fiscale, sociale et documentaire";
export const APP_DESCRIPTION =
  "Une plateforme intégrée pensée pour centraliser le suivi des clients, les obligations fiscales, sociales et juridiques, la gestion documentaire, la facturation, les actes juridiques, les ressources humaines et le pilotage opérationnel du cabinet.";

export const FIRM_NAME = siteContact.shortName;
export const FIRM_FULL_NAME = siteContact.cabinet;
export const FIRM_EMAIL = siteContact.email;
export const FIRM_PHONES = [...siteContact.phones];
export const FIRM_PHONE = siteContact.phones[0];
export const FIRM_CITY = siteContact.city;
