"use client";

import Link from "next/link";
import { Plus, ExternalLink } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { ObligationStatusBadge } from "@/components/compliance/ObligationStatusBadge";
import { FormalityFormModal } from "./FormalityFormModal";
import { CATEGORY_LABELS, FORMALITIES_BASE } from "@/lib/compliance/constants";
import type { ClientObligation, ComplianceCategory } from "@/lib/compliance/types";
import { COMPLIANCE_CATEGORIES } from "@/lib/compliance/types";

type Props = {
  clientId: string;
  canManage?: boolean;
};

export function ClientFormalitiesPanel({ clientId, canManage = true }: Props) {
  const [obligations, setObligations] = useState<ClientObligation[]>([]);
  const [lookups, setLookups] = useState<{ staff: { id: string; name: string }[]; clients: { id: string; name: string }[] }>({
    staff: [],
    clients: [],
  });
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<ClientObligation | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const res = await fetch(
      `/api/admin/obligations-formalites?client_id=${clientId}&lookups=1`
    );
    const data = await res.json();
    if (data.ok) {
      setObligations(data.obligations ?? []);
      if (data.lookups) setLookups(data.lookups);
    }
    setLoading(false);
  }, [clientId]);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleGenerate() {
    const res = await fetch("/api/admin/obligations-formalites/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ client_id: clientId }),
    });
    const data = await res.json();
    if (res.ok) {
      await load();
      alert(`${data.created} créée(s), ${data.skipped} ignorée(s).`);
    }
  }

  const byCategory = COMPLIANCE_CATEGORIES.reduce(
    (acc, cat) => {
      acc[cat] = obligations.filter((o) => o.category === cat);
      return acc;
    },
    {} as Record<ComplianceCategory, ClientObligation[]>
  );

  return (
    <div className="space-y-4 rounded-xl border border-[var(--ccme-border)] bg-white p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-[15px] font-semibold text-[var(--ccme-primary)]">
            Obligations & formalités en cours
          </h3>
          <p className="text-[12px] text-[var(--ccme-muted)]">
            Suivi opérationnel fiscal, social, juridique, change et administratif.
          </p>
        </div>
        <div className="flex gap-2">
          <Link
            href={`${FORMALITIES_BASE}?client_id=${clientId}`}
            className="inline-flex items-center gap-1 rounded-lg border px-3 py-2 text-[12px] font-medium hover:bg-[var(--ccme-surface)]"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            Module complet
          </Link>
          {canManage && (
            <>
              <button
                type="button"
                onClick={() => void handleGenerate()}
                className="rounded-lg border px-3 py-2 text-[12px] font-medium"
              >
                Générer échéances
              </button>
              <button
                type="button"
                onClick={() => {
                  setEditItem(null);
                  setModalOpen(true);
                }}
                className="inline-flex items-center gap-1 rounded-lg bg-[var(--ccme-primary)] px-3 py-2 text-[12px] font-medium text-white"
              >
                <Plus className="h-3.5 w-3.5" />
                Créer une obligation
              </button>
            </>
          )}
        </div>
      </div>

      {loading ? (
        <p className="py-6 text-center text-sm text-[var(--ccme-muted)]">Chargement…</p>
      ) : obligations.length === 0 ? (
        <p className="py-6 text-center text-sm text-[var(--ccme-muted)]">
          Aucune obligation ou formalité pour le moment.
        </p>
      ) : (
        <div className="space-y-4">
          {COMPLIANCE_CATEGORIES.map((cat) => {
            const items = byCategory[cat];
            if (!items.length) return null;
            return (
              <div key={cat}>
                <h4 className="mb-2 text-[13px] font-semibold text-[var(--ccme-primary)]">
                  {CATEGORY_LABELS[cat]}
                </h4>
                <ul className="divide-y rounded-lg border">
                  {items.map((o) => (
                    <li
                      key={o.id}
                      className="flex cursor-pointer items-center justify-between gap-3 px-4 py-3 hover:bg-[var(--ccme-surface)]/50"
                      onClick={() => {
                        if (canManage) {
                          setEditItem(o);
                          setModalOpen(true);
                        }
                      }}
                    >
                      <div>
                        <p className="text-sm font-medium">{o.title}</p>
                        <p className="text-xs text-[var(--ccme-muted)]">
                          Échéance {o.dueDate}
                          {o.fiscalPeriod ? ` · ${o.fiscalPeriod}` : ""}
                        </p>
                      </div>
                      <ObligationStatusBadge status={o.status} />
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      )}

      <FormalityFormModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSaved={() => void load()}
        lookups={lookups}
        initial={editItem}
        defaultClientId={clientId}
      />
    </div>
  );
}
