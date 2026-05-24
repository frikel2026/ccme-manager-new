"use client";

import {
  associateRoleIsManager,
  defaultManagerAssociateRole,
  getExternalManagementRoles,
  getPersonFullName,
  hasManagerAmongAssociates,
} from "@/lib/creation-entreprise/associate-utils";
import type { LegalFormConfig } from "@/lib/creation-entreprise/types";
import {
  createEmptyAssociate,
  createEmptyExternalManager,
  type AssociateEntry,
  type CreationFormState,
  type ManagementEntry,
} from "@/lib/creation-entreprise/types";
import { FieldError, WarningsBanner, inputClass } from "./shared";
import { PersonIdentityFields } from "./PersonIdentityFields";

type Props = {
  form: CreationFormState;
  config: LegalFormConfig;
  errors: Record<string, string>;
  warnings: Record<string, string>;
  onUpdateAssociate: (index: number, patch: Partial<AssociateEntry>) => void;
  onAddAssociate: () => void;
  onRemoveAssociate: (index: number) => void;
  onPatchForm: (patch: Partial<CreationFormState>) => void;
  onUpdateExternalManager: (index: number, patch: Partial<ManagementEntry>) => void;
  onAddExternalManager: () => void;
};

export function AssociatesStep({
  form,
  config,
  errors,
  warnings,
  onUpdateAssociate,
  onAddAssociate,
  onRemoveAssociate,
  onPatchForm,
  onUpdateExternalManager,
  onAddExternalManager,
}: Props) {
  const managerAmongAssociates = hasManagerAmongAssociates(
    form.associates,
    config.slug
  );
  const externalManagers = form.management.filter((m) => m.isExternalManager);
  const externalRoles = getExternalManagementRoles(config.features.managementRoles);
  const showManagerChoice =
    config.features.managementRoles.length > 0 && !managerAmongAssociates;

  function handleAssociateRoleChange(index: number, role: string) {
    const isManager = associateRoleIsManager(role, config.slug);
    onUpdateAssociate(index, { role, isManager });
    if (isManager) {
      onPatchForm({
        managerSelectionMode: "",
        selectedManagerAssociateId: "",
        management: form.management.filter((m) => !m.isExternalManager),
      });
    }
  }

  function selectManagerAmongAssociates(associateId: string) {
    if (!associateId) {
      onPatchForm({ selectedManagerAssociateId: "" });
      return;
    }
    const managerRole = defaultManagerAssociateRole(config.slug);
    onPatchForm({
      managerSelectionMode: "among_associates",
      selectedManagerAssociateId: associateId,
      management: [],
      associates: form.associates.map((a) => ({
        ...a,
        isManager: a.id === associateId,
        role: a.id === associateId ? managerRole : a.role,
      })),
    });
  }

  function enableExternalManagerMode() {
    onPatchForm({
      managerSelectionMode: "external",
      selectedManagerAssociateId: "",
    });
    if (externalManagers.length === 0) {
      onAddExternalManager();
    }
  }

  return (
    <div className="space-y-6">
      <p className="text-sm text-[var(--ccme-muted)]">{config.managementRules}</p>
      <WarningsBanner warnings={warnings} />
      <FieldError message={errors.associates} />

      {form.associates.map((a, i) => (
        <div
          key={a.id}
          className="space-y-4 rounded-lg border border-[var(--ccme-border)] p-4"
        >
          <div className="flex items-center justify-between">
            <h4 className="font-semibold text-[var(--ccme-primary)]">
              {config.labels.associateSingular} {i + 1}
              {a.isManager && (
                <span className="ml-2 text-xs font-normal text-[var(--ccme-accent)]">
                  ({config.labels.manager})
                </span>
              )}
            </h4>
            {!config.features.singleAssociateOnly &&
              form.associates.length > config.minAssociates && (
                <button
                  type="button"
                  onClick={() => onRemoveAssociate(i)}
                  className="text-xs text-red-600 hover:underline"
                >
                  Retirer
                </button>
              )}
          </div>

          <PersonIdentityFields
            prefix={`associate_${i}`}
            person={a}
            errors={errors}
            onChange={(patch) => {
              if (patch.role !== undefined) {
                handleAssociateRoleChange(i, patch.role);
              } else {
                onUpdateAssociate(i, patch);
              }
            }}
            showRole={config.features.associateRoles.length > 0}
            roleOptions={config.features.associateRoles}
            roleLabel="Rôle dans la société"
          />

          {config.features.partnerTypes.length > 0 && (
            <div>
              <label className="text-sm font-medium">Type d&apos;associé</label>
              <select
                value={a.partnerType ?? ""}
                onChange={(e) => onUpdateAssociate(i, { partnerType: e.target.value })}
                className={inputClass}
              >
                <option value="">Sélectionnez</option>
                {config.features.partnerTypes.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      ))}

      {!config.features.singleAssociateOnly &&
        (config.maxAssociates === undefined ||
          form.associates.length < config.maxAssociates) && (
          <button
            type="button"
            onClick={onAddAssociate}
            className="text-sm font-semibold text-[var(--ccme-accent)] hover:underline"
          >
            + Ajouter un {config.labels.associateSingular.toLowerCase()}
          </button>
        )}

      {showManagerChoice && (
        <section className="rounded-lg border border-amber-200 bg-amber-50/60 p-4">
          <h3 className="font-semibold text-[var(--ccme-primary)]">
            Désignation du {config.labels.manager.toLowerCase()}
          </h3>
          <p className="mt-1 text-sm text-[var(--ccme-muted)]">
            Aucun {config.labels.associateSingular.toLowerCase()} n&apos;est encore
            identifié comme {config.labels.manager.toLowerCase()}. Choisissez une option
            ci-dessous.
          </p>
          <FieldError message={errors.managerSelection} />
          <div className="mt-4 flex flex-col gap-3 sm:flex-row">
            <button
              type="button"
              onClick={() =>
                onPatchForm({
                  managerSelectionMode: "among_associates",
                  management: [],
                })
              }
              className={`rounded-lg border px-4 py-2.5 text-sm font-semibold transition-colors ${
                form.managerSelectionMode === "among_associates"
                  ? "border-[var(--ccme-primary)] bg-[var(--ccme-primary)] text-white"
                  : "border-[var(--ccme-border)] bg-white text-[var(--ccme-primary)] hover:bg-[var(--ccme-surface)]"
              }`}
            >
              Choisir un {config.labels.manager.toLowerCase()} parmi les associés
            </button>
            <button
              type="button"
              onClick={enableExternalManagerMode}
              className={`rounded-lg border px-4 py-2.5 text-sm font-semibold transition-colors ${
                form.managerSelectionMode === "external"
                  ? "border-[var(--ccme-primary)] bg-[var(--ccme-primary)] text-white"
                  : "border-[var(--ccme-border)] bg-white text-[var(--ccme-primary)] hover:bg-[var(--ccme-surface)]"
              }`}
            >
              Ajouter un {config.labels.manager.toLowerCase()} non associé
            </button>
          </div>

          {form.managerSelectionMode === "among_associates" && (
            <div className="mt-4">
              <label className="text-sm font-medium">
                {config.labels.manager} parmi les associés{" "}
                <span className="text-red-500">*</span>
              </label>
              <select
                value={form.selectedManagerAssociateId}
                onChange={(e) => selectManagerAmongAssociates(e.target.value)}
                className={inputClass}
              >
                <option value="">Sélectionnez</option>
                {form.associates.map((assoc) => (
                  <option key={assoc.id} value={assoc.id}>
                    {getPersonFullName(assoc) || `Associé ${form.associates.indexOf(assoc) + 1}`}
                  </option>
                ))}
              </select>
              <p className="mt-1 text-xs text-[var(--ccme-muted)]">
                Les informations d&apos;identité déjà saisies seront reprises — aucune
                saisie en double.
              </p>
            </div>
          )}
        </section>
      )}

      {config.features.managementRoles.length > 0 &&
        !managerAmongAssociates &&
        form.managerSelectionMode === "external" && (
          <section className="space-y-4 rounded-lg border border-[var(--ccme-border)] bg-[var(--ccme-surface)] p-4">
            <div>
              <h3 className="font-semibold text-[var(--ccme-primary)]">
                {config.labels.manager} non associé, si applicable
              </h3>
              <p className="mt-1 text-sm text-[var(--ccme-muted)]">
                À remplir uniquement si le {config.labels.manager.toLowerCase()} n&apos;est
                pas déjà déclaré parmi les associés.
              </p>
            </div>
            <FieldError message={errors.externalManager} />

            {externalManagers.map((m, i) => {
              const globalIndex = form.management.findIndex((x) => x.id === m.id);
              return (
                <div
                  key={m.id}
                  className="space-y-3 rounded-lg border border-[var(--ccme-border)] bg-white p-4"
                >
                  <h4 className="text-sm font-semibold text-[var(--ccme-primary)]">
                    {config.labels.manager} non associé {i + 1}
                  </h4>
                  <PersonIdentityFields
                    prefix={`management_ext_${i}`}
                    person={m}
                    errors={errors}
                    onChange={(patch) =>
                      onUpdateExternalManager(globalIndex, patch)
                    }
                    showRole
                    roleOptions={
                      externalRoles.length > 0
                        ? externalRoles
                        : config.features.managementRoles
                    }
                    roleLabel={`Rôle du ${config.labels.manager.toLowerCase()}`}
                  />
                </div>
              );
            })}

            <button
              type="button"
              onClick={onAddExternalManager}
              className="text-sm font-semibold text-[var(--ccme-accent)] hover:underline"
            >
              + Ajouter un {config.labels.manager.toLowerCase()} non associé
            </button>
          </section>
        )}
    </div>
  );
}
