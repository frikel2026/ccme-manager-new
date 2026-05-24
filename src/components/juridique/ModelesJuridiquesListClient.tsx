"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Plus, Settings2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/src/components/ui/skeleton";
import { useToast } from "@/src/components/ui/Toast";
import {
  createModele,
  fetchModeles,
  updateModele,
  type ModeleJuridique,
} from "@/src/hooks/useModelesJuridiques";

const OPERATIONS = [
  { value: "", label: "Toutes les opérations" },
  { value: "constitution", label: "Constitution" },
  { value: "modification", label: "Modification" },
  { value: "dissolution", label: "Dissolution" },
  { value: "cession", label: "Cession de parts" },
  { value: "autre", label: "Autre" },
];

function statutBadge(statut: ModeleJuridique["statut"]) {
  if (statut === "actif") return "bg-emerald-500/15 text-emerald-300 ring-emerald-500/30";
  if (statut === "brouillon") return "bg-amber-500/15 text-amber-300 ring-amber-500/30";
  return "bg-slate-500/15 text-slate-400 ring-slate-500/30";
}

export function ModelesJuridiquesListClient() {
  const router = useRouter();
  const toast = useToast();
  const [modeles, setModeles] = useState<ModeleJuridique[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterOp, setFilterOp] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [creating, setCreating] = useState(false);
  const [newNom, setNewNom] = useState("");
  const [newCode, setNewCode] = useState("");
  const [newTypeDoc, setNewTypeDoc] = useState("Statuts");
  const [newOperation, setNewOperation] = useState("constitution");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setModeles(await fetchModeles());
    } catch (e) {
      toast(e instanceof Error ? e.message : "Erreur chargement", "error");
    }
    setLoading(false);
  }, [toast]);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = useMemo(
    () => (filterOp ? modeles.filter((m) => m.operation === filterOp) : modeles),
    [modeles, filterOp]
  );

  async function handleToggleStatut(m: ModeleJuridique) {
    const next = m.statut === "actif" ? "inactif" : "actif";
    try {
      await updateModele(m.id, { statut: next });
      toast(`Modèle ${next === "actif" ? "activé" : "désactivé"} ✓`);
      load();
    } catch (e) {
      toast(e instanceof Error ? e.message : "Erreur", "error");
    }
  }

  async function handleCreate() {
    if (!newNom.trim() || !newCode.trim()) {
      toast("Nom et code requis", "error");
      return;
    }
    setCreating(true);
    try {
      const created = await createModele({
        nom: newNom.trim(),
        code: newCode.trim().toUpperCase(),
        type_doc: newTypeDoc.trim(),
        operation: newOperation,
        statut: "brouillon",
      });
      toast("Modèle créé ✓");
      setShowCreate(false);
      setNewNom("");
      setNewCode("");
      router.push(`/juridique/modeles/${created.id}`);
    } catch (e) {
      toast(e instanceof Error ? e.message : "Erreur création", "error");
    }
    setCreating(false);
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link
            href="/juridique"
            className="text-sm text-[#c9a84c] hover:underline"
          >
            ← Actes & formalités
          </Link>
          <h1 className="mt-2 text-2xl font-semibold text-[#c9a84c]">Modèles juridiques ERP</h1>
          <p className="text-sm text-[#8fa3bf]">
            Configuration des modèles documentaires et variables de fusion
          </p>
        </div>
        <Button
          type="button"
          onClick={() => setShowCreate(true)}
          className="bg-[#c9a84c] text-[#0a1018] hover:bg-[#d4b65e]"
        >
          <Plus className="h-4 w-4" />
          Nouveau modèle
        </Button>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <select
          value={filterOp}
          onChange={(e) => setFilterOp(e.target.value)}
          className="rounded-lg border border-[#1e2d42] bg-[#111b2e] px-3 py-2 text-sm text-[#e8edf5]"
        >
          {OPERATIONS.map((o) => (
            <option key={o.value || "all"} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <span className="text-xs text-[#8fa3bf]">{filtered.length} modèle(s)</span>
      </div>

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[...Array(6)].map((_, i) => (
            <Skeleton key={i} className="h-40 w-full" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <p className="rounded-xl border border-dashed border-[#1e2d42] p-10 text-center text-sm text-[#8fa3bf]">
          Aucun modèle pour ce filtre.
        </p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((m) => (
            <article
              key={m.id}
              className="flex flex-col rounded-xl border border-[#1e2d42] bg-[#111b2e] p-5 shadow-sm"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-mono text-xs text-[#c9a84c]">{m.code}</p>
                  <h2 className="mt-1 font-semibold text-[#e8edf5]">{m.nom}</h2>
                </div>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ring-1 ${statutBadge(m.statut)}`}
                >
                  {m.statut}
                </span>
              </div>
              <p className="mt-2 text-xs text-[#8fa3bf]">
                {m.type_doc} · {m.operation}
                {m.fichier_nom ? (
                  <span className="mt-1 block font-mono text-[#6b8299]">{m.fichier_nom}</span>
                ) : null}
              </p>
              <p className="mt-3 text-xs text-[#8fa3bf]">
                {m.variables?.length ?? 0} variable(s)
              </p>
              <div className="mt-4 flex flex-wrap gap-2 border-t border-[#1e2d42] pt-4">
                <Link
                  href={`/juridique/modeles/${m.id}`}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#c9a84c] px-3 py-1.5 text-xs font-semibold text-[#0a1018] hover:bg-[#d4b65e]"
                >
                  <Settings2 className="h-3.5 w-3.5" />
                  Configurer
                </Link>
                <button
                  type="button"
                  onClick={() => handleToggleStatut(m)}
                  className="rounded-lg border border-[#1e2d42] px-3 py-1.5 text-xs font-medium text-[#8fa3bf] hover:bg-[#0a1018]"
                >
                  {m.statut === "actif" ? "Désactiver" : "Activer"}
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-md rounded-xl border border-[#1e2d42] bg-[#111b2e] p-6 shadow-xl">
            <h2 className="text-lg font-semibold text-[#e8edf5]">Nouveau modèle</h2>
            <div className="mt-4 space-y-3">
              <label className="block text-xs font-medium text-[#8fa3bf]">
                Nom *
                <input
                  value={newNom}
                  onChange={(e) => setNewNom(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#1e2d42] bg-[#0a1018] px-3 py-2 text-sm"
                  placeholder="Statuts de constitution"
                />
              </label>
              <label className="block text-xs font-medium text-[#8fa3bf]">
                Code *
                <input
                  value={newCode}
                  onChange={(e) => setNewCode(e.target.value.toUpperCase())}
                  className="mt-1 w-full rounded-lg border border-[#1e2d42] bg-[#0a1018] px-3 py-2 font-mono text-sm uppercase"
                  placeholder="STATUTS"
                />
              </label>
              <label className="block text-xs font-medium text-[#8fa3bf]">
                Type de document
                <input
                  value={newTypeDoc}
                  onChange={(e) => setNewTypeDoc(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#1e2d42] bg-[#0a1018] px-3 py-2 text-sm"
                />
              </label>
              <label className="block text-xs font-medium text-[#8fa3bf]">
                Opération
                <select
                  value={newOperation}
                  onChange={(e) => setNewOperation(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#1e2d42] bg-[#0a1018] px-3 py-2 text-sm"
                >
                  {OPERATIONS.filter((o) => o.value).map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setShowCreate(false)}>
                Annuler
              </Button>
              <Button
                type="button"
                disabled={creating}
                onClick={handleCreate}
                className="bg-[#c9a84c] text-[#0a1018] hover:bg-[#d4b65e]"
              >
                {creating ? "Création…" : "Créer"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
