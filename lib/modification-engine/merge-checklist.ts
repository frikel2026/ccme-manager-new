/**
 * Logique de fusion de la checklist pour les modifications mixtes.
 *
 * Algorithme :
 * 1. Pour chaque modification sélectionnée, charger les exigences de documents.
 * 2. Dédupliquer par `merge_key` (ou `document_type` si merge_key absent).
 * 3. `is_required` = OR sur toutes les sources.
 * 4. `can_be_unchecked` = AND (si une source dit non → non).
 * 5. `generation_order` = MIN.
 * 6. Si modification mixte (≥ 2 modifications) et plusieurs sources requièrent
 *    le même document fusionnable (pv_age, statuts_mis_a_jour, etc.),
 *    remplacer par la version "_mixed".
 */

import type {
  ChecklistItem,
  FormalityDocRequirement,
  ModificationInput,
} from "./types";
import { FUSIONABLE_TYPES, MIXED_LABELS, MIXED_SUBSTITUTIONS } from "./types";

type RequirementSet = {
  modification: ModificationInput;
  requirements: FormalityDocRequirement[];
};

export function mergeRequirements(
  requirementSets: RequirementSet[]
): ChecklistItem[] {
  const isMixed = requirementSets.length > 1;
  const byKey = new Map<
    string,
    {
      base: FormalityDocRequirement;
      sources: Set<string>;
      isRequired: boolean;
      canBeUnchecked: boolean;
      generationOrder: number;
    }
  >();

  for (const { modification, requirements } of requirementSets) {
    for (const req of requirements) {
      const key = req.merge_key ?? req.document_type;

      const existing = byKey.get(key);
      if (!existing) {
        byKey.set(key, {
          base: req,
          sources: new Set([modification.code]),
          isRequired: req.is_required,
          canBeUnchecked: req.can_be_unchecked,
          generationOrder: req.generation_order,
        });
      } else {
        existing.sources.add(modification.code);
        existing.isRequired = existing.isRequired || req.is_required;
        existing.canBeUnchecked = existing.canBeUnchecked && req.can_be_unchecked;
        existing.generationOrder = Math.min(
          existing.generationOrder,
          req.generation_order
        );
      }
    }
  }

  // Construire la liste initiale
  const items: ChecklistItem[] = Array.from(byKey.entries()).map(
    ([key, entry]) => ({
      documentType: key,
      documentLabel: entry.base.document_label,
      isRequired: entry.isRequired,
      isDefaultChecked: entry.base.is_default_checked,
      canBeUnchecked: entry.canBeUnchecked,
      generationOrder: entry.generationOrder,
      sourceModifications: Array.from(entry.sources),
      templateId: null,
      templateFileName: null,
      templateStatus: "missing" as const,
    })
  );

  // Si mixte : fusionne les documents qui apparaissent dans ≥2 sources
  if (isMixed) {
    items.push(...buildMixedDocuments(byKey));
  }

  return items.sort((a, b) => a.generationOrder - b.generationOrder);
}

function buildMixedDocuments(
  byKey: Map<string, { sources: Set<string>; isRequired: boolean }>
): ChecklistItem[] {
  const mixed: ChecklistItem[] = [];
  const addedTypes = new Set<string>();

  for (const [key, entry] of byKey.entries()) {
    if (FUSIONABLE_TYPES.has(key) && entry.sources.size > 1) {
      const mixedType = MIXED_SUBSTITUTIONS[key];
      if (!mixedType || addedTypes.has(mixedType)) continue;

      addedTypes.add(mixedType);
      mixed.push({
        documentType: mixedType,
        documentLabel:
          MIXED_LABELS[mixedType] ??
          `${key} (modification mixte)`,
        isRequired: entry.isRequired,
        isDefaultChecked: true,
        canBeUnchecked: false,
        generationOrder: 5,
        sourceModifications: Array.from(entry.sources),
        templateId: null,
        templateFileName: null,
        templateStatus: "missing",
      });
    }
  }

  return mixed;
}
