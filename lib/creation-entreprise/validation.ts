import {
  associateRoleIsManager,
  getPersonFullName,
  hasManagerAmongAssociates,
} from "./associate-utils";
import { getLegalFormConfig } from "./legal-forms";
import type {
  CreationFormState,
  LegalFormConfig,
  LegalFormSlug,
  WorkflowStepKey,
} from "./types";

function validatePersonIdentity(
  prefix: string,
  person: {
    firstName: string;
    lastName: string;
    identityType: string;
    identityNumber: string;
    identityExpirationDate: string;
    address: string;
    phone: string;
    email: string;
    role: string;
  },
  errors: Record<string, string>,
  options: { requireRole?: boolean; roleLabel?: string }
) {
  if (!person.firstName.trim()) {
    errors[`${prefix}_firstName`] = "Le prénom est obligatoire.";
  }
  if (!person.lastName.trim()) {
    errors[`${prefix}_lastName`] = "Le nom est obligatoire.";
  }
  if (!person.identityType) {
    errors[`${prefix}_identityType`] = "Le type de pièce est obligatoire.";
  }
  if (!person.identityNumber.trim()) {
    errors[`${prefix}_identityNumber`] = "Le numéro de pièce est obligatoire.";
  }
  if (!person.identityExpirationDate.trim()) {
    errors[`${prefix}_identityExpirationDate`] = "La date d'expiration est obligatoire.";
  }
  if (!person.address.trim()) {
    errors[`${prefix}_address`] = "L'adresse est obligatoire.";
  }
  if (!person.phone.trim()) {
    errors[`${prefix}_phone`] = "Le téléphone est obligatoire.";
  }
  if (!person.email.trim()) {
    errors[`${prefix}_email`] = "L'email est obligatoire.";
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(person.email)) {
    errors[`${prefix}_email`] = "Format d'email invalide.";
  }
  if (options.requireRole && !person.role.trim()) {
    errors[`${prefix}_role`] = options.roleLabel ?? "Le rôle est obligatoire.";
  }
}

export type ValidationResult = {
  errors: Record<string, string>;
  warnings: Record<string, string>;
};

function parsePercent(value: string): number {
  const n = parseFloat(value.replace(",", ".").replace("%", "").trim());
  return Number.isFinite(n) ? n : 0;
}

export function validateCreationStep(
  stepKey: WorkflowStepKey,
  form: CreationFormState,
  config: LegalFormConfig
): ValidationResult {
  const errors: Record<string, string> = {};
  const warnings: Record<string, string> = {};

  switch (stepKey) {
    case "demande":
      if (!form.legalForm) {
        errors.legalForm = "Sélectionnez une forme juridique.";
      }
      break;

    case "societe":
      if (!form.denomination.trim()) {
        errors.denomination = "La dénomination est obligatoire.";
      }
      if (!form.activite.trim()) {
        errors.activite = "L'activité principale est obligatoire.";
      }
      if (!form.siege.trim()) {
        errors.siege = "Le siège social est obligatoire.";
      }
      if (config.features.showCapitalStep && !form.capital.trim()) {
        errors.capital = "Le capital social est obligatoire.";
      }
      if (config.features.showObjetCivil && !form.objetCivil.trim()) {
        errors.objetCivil = "L'objet civil est obligatoire.";
      }
      if (config.features.showAutreFields) {
        if (!form.autreFormeDescription.trim()) {
          errors.autreFormeDescription = "Décrivez la forme juridique envisagée.";
        }
        if (!form.autreProjetDescription.trim()) {
          errors.autreProjetDescription = "Décrivez votre projet.";
        }
      }
      if (config.features.showParentCompany) {
        if (!form.parentCompanyName.trim()) {
          errors.parentCompanyName = "Le nom de la société mère est obligatoire.";
        }
        if (!form.parentCountry.trim()) {
          errors.parentCountry = "Le pays de la société mère est obligatoire.";
        }
        if (!form.parentRegistration.trim()) {
          errors.parentRegistration = "Le numéro d'immatriculation est obligatoire.";
        }
        if (!form.parentLegalRep.trim()) {
          errors.parentLegalRep = "Le représentant légal est obligatoire.";
        }
        if (config.slug === "filiale" && !form.parentOwnership.trim()) {
          errors.parentOwnership = "Le pourcentage de détention est obligatoire.";
        }
        if (config.slug === "filiale" && !form.subsidiaryMoroccanForm) {
          errors.subsidiaryMoroccanForm =
            "Sélectionnez la forme juridique marocaine de la filiale.";
        }
        if (config.slug === "succursale" && !form.parentHeadOffice.trim()) {
          errors.parentHeadOffice = "L'adresse du siège de la société mère est obligatoire.";
        }
      }
      if (config.features.showBranchInfo) {
        if (!form.branchName.trim()) errors.branchName = "Le nom de la succursale est obligatoire.";
        if (!form.branchAddress.trim()) {
          errors.branchAddress = "L'adresse marocaine est obligatoire.";
        }
        if (!form.branchActivity.trim()) {
          errors.branchActivity = "L'activité au Maroc est obligatoire.";
        }
        if (!form.branchManager.trim()) {
          errors.branchManager = "Le responsable de la succursale est obligatoire.";
        }
      }
      if (config.features.showGovernanceMode && !form.governanceMode) {
        errors.governanceMode = "Sélectionnez un mode de gouvernance.";
      }
      break;

    case "associes":
      if (config.slug === "autre") break;
      if (config.slug === "succursale") {
        const rep = form.management.find((m) => m.isExternalManager);
        if (
          !form.branchManager.trim() &&
          !getPersonFullName(rep ?? { firstName: "", lastName: "" })
        ) {
          errors.branchManager = "Indiquez le représentant légal de la succursale.";
        }
        form.management
          .filter((m) => m.isExternalManager)
          .forEach((m, i) => {
            validatePersonIdentity(`management_ext_${i}`, m, errors, {
              requireRole: true,
              roleLabel: "Le rôle du représentant est obligatoire.",
            });
          });
        break;
      }
      if (form.associates.length < config.minAssociates) {
        errors.associates = `Minimum ${config.minAssociates} ${config.labels.associates.toLowerCase()} requis.`;
      }
      if (
        config.maxAssociates !== undefined &&
        form.associates.length > config.maxAssociates
      ) {
        errors.associates = `Maximum ${config.maxAssociates} ${config.labels.associates.toLowerCase()} autorisé.`;
      }
      form.associates.forEach((a, i) => {
        validatePersonIdentity(`associate_${i}`, a, errors, {
          requireRole: config.features.associateRoles.length > 0,
          roleLabel: "Le rôle dans la société est obligatoire.",
        });
      });

      const managerAmongAssociates = hasManagerAmongAssociates(
        form.associates,
        config.slug
      );

      if (managerAmongAssociates) {
        break;
      }

      if (config.features.managementRoles.length === 0) {
        break;
      }

      if (form.managerSelectionMode === "among_associates") {
        if (!form.selectedManagerAssociateId) {
          errors.managerSelection =
            "Sélectionnez un gérant parmi les associés déjà saisis.";
        }
      } else if (form.managerSelectionMode === "external") {
        const externalManagers = form.management.filter((m) => m.isExternalManager);
        if (externalManagers.length === 0) {
          errors.externalManager =
            "Ajoutez un gérant non associé ou choisissez un gérant parmi les associés.";
        }
        externalManagers.forEach((m, i) => {
          validatePersonIdentity(`management_ext_${i}`, m, errors, {
            requireRole: true,
            roleLabel: `Le rôle du ${config.labels.manager.toLowerCase()} est obligatoire.`,
          });
        });
      } else if (config.slug === "sarl" || config.slug === "sarl-au") {
        warnings.managerRequired = `Sélectionnez un ${config.labels.manager.toLowerCase()} parmi les associés ou ajoutez un gérant non associé.`;
      } else if (config.slug === "sas" || config.slug === "sa") {
        warnings.managerRequired = `Indiquez un ${config.labels.manager.toLowerCase()} (parmi les associés ou en tant que personne distincte).`;
      }
      break;

    case "capital":
      if (!config.features.showCapitalTable) break;
      form.associates.forEach((a, i) => {
        if (!a.apport.trim()) {
          errors[`associate_${i}_apport`] = "L'apport est obligatoire.";
        }
        if (!a.units.trim()) {
          errors[`associate_${i}_units`] = `Le nombre de ${config.labels.capitalUnit} est obligatoire.`;
        }
      });
      const totalPct = form.associates.reduce(
        (sum, a) => sum + parsePercent(a.percentage),
        0
      );
      if (totalPct > 0 && Math.abs(totalPct - 100) > 0.01) {
        warnings.capitalTotal = `La répartition totale est de ${totalPct.toFixed(1)} % (attendu : 100 %).`;
      }
      break;

    case "documents":
      break;

    case "cloture":
      if (!form.contactName.trim()) {
        errors.contactName = "Le nom du contact est obligatoire.";
      }
      if (!form.telephone.trim()) {
        errors.telephone = "Le téléphone est obligatoire.";
      }
      if (!form.email.trim()) {
        errors.email = "L'email est obligatoire.";
      } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
        errors.email = "Format d'email invalide.";
      }
      if (!form.confirmed) {
        errors.confirmed = "Vous devez confirmer pour envoyer la demande.";
      }
      break;

    default:
      break;
  }

  return { errors, warnings };
}

export function validateStepByIndex(
  stepIndex: number,
  form: CreationFormState,
  slug: LegalFormSlug
): ValidationResult {
  const config = getLegalFormConfig(slug);
  const steps = config.workflowSteps;
  const stepKey = steps[stepIndex]?.key;
  if (!stepKey) return { errors: {}, warnings: {} };
  return validateCreationStep(stepKey, form, config);
}

export function hasBlockingErrors(result: ValidationResult): boolean {
  return Object.keys(result.errors).length > 0;
}
