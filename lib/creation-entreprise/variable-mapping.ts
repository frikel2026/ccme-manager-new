import {
  associateRoleIsManager,
  getPersonFullName,
  hasManagerAmongAssociates,
} from "./associate-utils";
import type { CreationFormState, LegalFormConfig } from "./types";

export type CreationDocumentVariables = Record<string, string>;

function formatAssociatesList(form: CreationFormState): string {
  return form.associates
    .map((a, i) => {
      const name = getPersonFullName(a);
      const id = `${a.identityType} ${a.identityNumber}`.trim();
      return `${i + 1}. ${name} — ${a.role || "—"} — ${id} — ${a.address || "—"}`;
    })
    .join("\n");
}

function pickPrimaryManager(form: CreationFormState, config: LegalFormConfig) {
  const amongAssociate = form.associates.find(
    (a) =>
      a.id === form.selectedManagerAssociateId ||
      a.isManager ||
      associateRoleIsManager(a.role, config.slug)
  );
  if (amongAssociate) return { type: "associate" as const, person: amongAssociate };

  const external = form.management.find((m) => m.isExternalManager);
  if (external) return { type: "external" as const, person: external };

  if (config.slug === "succursale" && form.branchManager.trim()) {
    return {
      type: "branch" as const,
      person: {
        firstName: form.branchManager,
        lastName: "",
        identityNumber: "",
        address: form.branchAddress,
        identityExpirationDate: "",
      },
    };
  }

  return null;
}

export function buildCreationDocumentVariables(
  form: CreationFormState,
  config: LegalFormConfig
): CreationDocumentVariables {
  const manager = pickPrimaryManager(form, config);
  const managerName = manager ? getPersonFullName(manager.person) : "";
  const managerFirst = manager?.person.firstName ?? "";
  const managerCin = manager?.person.identityNumber ?? "";
  const managerAddress = manager?.person.address ?? "";
  const managerExp = manager?.person.identityExpirationDate ?? "";

  const isPresident = config.slug === "sas";
  const isSuccursale = config.slug === "succursale";

  const certificatDisponible = form.documentsAvailable["certificat-negatif"]
    ? "oui"
    : "non";

  return {
    denomination_sociale: form.denomination.trim(),
    siege_social: form.siege.trim(),
    capital_social: form.capital.trim(),
    objet_social: form.activite.trim(),
    forme_juridique: config.label,
    activite: form.activite.trim(),
    numero_certificat_negatif: "",
    certificat_negatif_disponible: certificatDisponible,
    associes_liste: formatAssociatesList(form),
    gerant_nom: isPresident || isSuccursale ? "" : managerName,
    gerant_prenom: isPresident || isSuccursale ? "" : managerFirst,
    gerant_cin: isPresident || isSuccursale ? "" : managerCin,
    gerant_adresse: isPresident || isSuccursale ? "" : managerAddress,
    gerant_piece_expiration: isPresident || isSuccursale ? "" : managerExp,
    representant_nom: isSuccursale ? managerName : isPresident ? managerName : "",
    representant_cin: isSuccursale || isPresident ? managerCin : "",
    president_nom: isPresident ? managerName : "",
    president_prenom: isPresident ? managerFirst : "",
    president_cin: isPresident ? managerCin : "",
    has_manager_among_associates: hasManagerAmongAssociates(
      form.associates,
      config.slug
    )
      ? "oui"
      : "non",
  };
}
