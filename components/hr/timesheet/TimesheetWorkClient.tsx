"use client";

import { useState } from "react";
import { TimesheetSaisieChrono } from "@/components/hr/timesheet/TimesheetSaisieChrono";
import { TimesheetEntryModal } from "@/components/hr/timesheet/TimesheetEntryModal";
import { TimesheetReportsPanel } from "@/components/hr/timesheet/TimesheetReportsPanel";
import { HrDataTable } from "@/components/hr/HrDataTable";
import {
  BILLING_STATUS_LABELS,
  VALIDATION_STATUS_LABELS,
  type TimesheetEntryRow,
} from "@/lib/hr/timesheet/types";
import type { TimesheetCategory } from "@/lib/hr/timesheet/types";

type Props = {
  initialEntries: TimesheetEntryRow[];
  categories: TimesheetCategory[];
  staffId?: string;
  canViewAll: boolean;
  canValidate: boolean;
  canEditPerformance: boolean;
  staffOptions: { id: string; label: string }[];
};

function formatMinutes(m: number): string {
  const h = Math.floor(m / 60);
  const min = m % 60;
  if (h === 0) return `${min} min`;
  return `${h}h${min > 0 ? ` ${min}min` : ""}`;
}

export function TimesheetWorkClient({
  initialEntries,
  categories,
  staffId,
  canViewAll,
  canValidate,
  canEditPerformance,
  staffOptions,
}: Props) {
  const [tab, setTab] = useState<"timesheet" | "reports">("timesheet");
  const [entries, setEntries] = useState(initialEntries);
  const [showManual, setShowManual] = useState(false);
  const [editingEntry, setEditingEntry] = useState<TimesheetEntryRow | null>(null);

  const refreshEntries = async () => {
    const params = new URLSearchParams({ limit: "50" });
    if (staffId) params.set("staff_id", staffId);
    const res = await fetch(`/api/admin/hr/timesheets?${params}`);
    const json = await res.json();
    if (json.entries) setEntries(json.entries);
  };

  const patchValidation = async (id: string, status: "soumis" | "valide" | "rejete") => {
    await fetch("/api/admin/hr/timesheets", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, validation_status: status }),
    });
    refreshEntries();
  };

  const patchBilling = async (id: string, billingStatus: "a_facturer" | "facture" | "non_facture") => {
    const res = await fetch("/api/admin/hr/timesheets", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, billing_status: billingStatus }),
    });
    if (res.ok) refreshEntries();
  };

  const deleteEntry = async (id: string) => {
    if (!window.confirm("Supprimer cette entrée timesheet ?")) return;
    const res = await fetch(`/api/admin/hr/timesheets?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) refreshEntries();
  };

  const scrollToTimer = () => {
    document.getElementById("timesheet-timer")?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <div>
      <div className="mb-6 flex flex-wrap gap-2 border-b border-[var(--ccme-border)] pb-3">
        {(["timesheet", "reports"] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${
              tab === t
                ? "bg-[var(--ccme-primary)] text-white"
                : "text-[var(--ccme-muted)] hover:bg-[var(--ccme-surface)]"
            }`}
          >
            {t === "timesheet" ? "Saisie & chronomètre" : "Rapports & évaluation"}
          </button>
        ))}
      </div>

      {tab === "timesheet" ? (
        <>
          <TimesheetSaisieChrono
            staffId={staffId}
            categories={categories}
            canSelectStaff={canViewAll}
            staffOptions={staffOptions}
            onSaved={refreshEntries}
          />

          <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-sm font-semibold text-[var(--ccme-primary)]">Entrées récentes</h3>
            <button
              type="button"
              onClick={() => {
                setEditingEntry(null);
                setShowManual(true);
              }}
              className="rounded-lg border border-[var(--ccme-border)] px-3 py-1.5 text-xs font-semibold hover:bg-[var(--ccme-surface)]"
            >
              + Ajouter une entrée manuelle
            </button>
          </div>

          {entries.length === 0 ? (
            <div className="mt-6 rounded-xl border border-dashed border-[var(--ccme-border)] bg-[var(--ccme-surface)] p-10 text-center">
              <p className="text-sm text-[var(--ccme-muted)]">
                Aucune entrée timesheet pour le moment.
              </p>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                <button
                  type="button"
                  onClick={scrollToTimer}
                  className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
                >
                  Démarrer un chronomètre
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEditingEntry(null);
                    setShowManual(true);
                  }}
                  className="rounded-lg border border-[var(--ccme-border)] px-4 py-2 text-sm font-semibold hover:bg-white"
                >
                  Ajouter une entrée manuelle
                </button>
              </div>
            </div>
          ) : (
            <div className="mt-4">
              <HrDataTable
                data={entries.map((e) => ({ ...e, id: e.id }))}
                emptyMessage="Aucune entrée timesheet pour le moment."
                columns={[
                  { key: "staff", header: "Collaborateur", render: (r) => r.staffName ?? r.staffId },
                  { key: "date", header: "Date", render: (r) => r.workedOn },
                  { key: "client", header: "Client", render: (r) => r.clientName ?? "—" },
                  {
                    key: "obl",
                    header: "Obligation",
                    render: (r) => r.obligationLabel ?? r.obligationTitle ?? "—",
                  },
                  {
                    key: "oblCat",
                    header: "Cat. obligation",
                    render: (r) => r.obligationCategory ?? "—",
                  },
                  {
                    key: "mission",
                    header: "Mission",
                    render: (r) => r.missionTitle ?? "—",
                  },
                  {
                    key: "task",
                    header: "Tâche",
                    render: (r) => r.taskTitle ?? "—",
                  },
                  { key: "dur", header: "Durée", render: (r) => formatMinutes(r.durationMinutes) },
                  {
                    key: "prod",
                    header: "Productif",
                    render: (r) => (r.productivityType === "productive" ? "Oui" : "Non"),
                  },
                  {
                    key: "cat",
                    header: "Catégorie",
                    render: (r) => r.categoryLabel ?? r.categoryCode,
                  },
                  {
                    key: "bill",
                    header: "Facturation",
                    render: (r) =>
                      `${r.isBillable ? "Oui" : "Non"} — ${BILLING_STATUS_LABELS[r.billingStatus]}${
                        r.billableAmount != null ? ` (${r.billableAmount.toLocaleString("fr-MA")} MAD)` : ""
                      }`,
                  },
                  {
                    key: "val",
                    header: "Validation",
                    render: (r) => (
                      <span className="flex flex-wrap gap-1">
                        {r.validationStatus === "brouillon" && (
                          <button
                            type="button"
                            onClick={() => patchValidation(r.id, "soumis")}
                            className="text-xs text-sky-600 hover:underline"
                          >
                            Soumettre
                          </button>
                        )}
                        {canValidate && r.validationStatus === "soumis" && (
                          <>
                            <button
                              type="button"
                              onClick={() => patchValidation(r.id, "valide")}
                              className="text-xs text-emerald-600 hover:underline"
                            >
                              Valider
                            </button>
                            <button
                              type="button"
                              onClick={() => patchValidation(r.id, "rejete")}
                              className="text-xs text-red-600 hover:underline"
                            >
                              Rejeter
                            </button>
                          </>
                        )}
                        {!["brouillon", "soumis"].includes(r.validationStatus) ||
                        (r.validationStatus === "soumis" && !canValidate) ? (
                          <span>{VALIDATION_STATUS_LABELS[r.validationStatus]}</span>
                        ) : null}
                      </span>
                    ),
                  },
                  {
                    key: "actions",
                    header: "Actions",
                    render: (r) => (
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingEntry(r);
                            setShowManual(true);
                          }}
                          className="text-xs font-medium text-[var(--ccme-primary)] hover:underline"
                        >
                          Modifier
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteEntry(r.id)}
                          className="text-xs font-medium text-red-600 hover:underline"
                        >
                          Supprimer
                        </button>
                        {r.isBillable && r.billingStatus === "non_facture" && (
                          <button
                            type="button"
                            onClick={() => patchBilling(r.id, "a_facturer")}
                            className="text-xs font-medium text-amber-700 hover:underline"
                          >
                            À facturer
                          </button>
                        )}
                        {r.billingStatus === "a_facturer" && (
                          <button
                            type="button"
                            onClick={() => patchBilling(r.id, "facture")}
                            className="text-xs font-medium text-emerald-700 hover:underline"
                          >
                            Facturé
                          </button>
                        )}
                      </div>
                    ),
                  },
                ]}
              />
            </div>
          )}

          {showManual && (
            <TimesheetEntryModal
              categories={categories}
              staffId={staffId}
              canSelectStaff={canViewAll}
              staffOptions={staffOptions}
              entry={editingEntry ?? undefined}
              onClose={() => {
                setShowManual(false);
                setEditingEntry(null);
              }}
              onSaved={() => {
                setShowManual(false);
                setEditingEntry(null);
                refreshEntries();
              }}
            />
          )}
        </>
      ) : (
        <TimesheetReportsPanel
          canViewAll={canViewAll}
          canEditPerformance={canEditPerformance}
          staffOptions={staffOptions}
        />
      )}
    </div>
  );
}
