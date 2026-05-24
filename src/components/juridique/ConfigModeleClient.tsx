"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/src/components/ui/skeleton";
import { useToast } from "@/src/components/ui/Toast";
import {
  addVariable,
  deleteModele,
  deleteVariable,
  fetchModele,
  updateModele,
  updateVariable,
  type ModeleJuridique,
  type ModeleVariable,
} from "@/src/hooks/useModelesJuridiques";

type Props = { id: string };

function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div className="w-full max-w-md rounded-xl border border-[#1e2d42] bg-[#111b2e] p-6 shadow-xl">
        <h3 className="text-lg font-semibold text-[#e8edf5]">{title}</h3>
        <p className="mt-2 text-sm text-[#8fa3bf]">{description}</p>
        <div className="mt-6 flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onCancel}>
            Annuler
          </Button>
          <Button type="button" variant="destructive" onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}

export function ConfigModeleClient({ id }: Props) {
  const router = useRouter();
  const toast = useToast();

  const [modele, setModele] = useState<ModeleJuridique | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [editNom, setEditNom] = useState("");
  const [editCode, setEditCode] = useState("");
  const [editTypeDoc, setEditTypeDoc] = useState("");
  const [editOperation, setEditOperation] = useState("");
  const [editFichierNom, setEditFichierNom] = useState("");
  const [editStatut, setEditStatut] = useState<ModeleJuridique["statut"]>("actif");
  const [editDescription, setEditDescription] = useState("");

  const [showAddVar, setShowAddVar] = useState(false);
  const [newCle, setNewCle] = useState("");
  const [newLibelle, setNewLibelle] = useState("");
  const [newDescription, setNewDescription] = useState("");
  const [newExemple, setNewExemple] = useState("");
  const [newObligatoire, setNewObligatoire] = useState(true);

  const [editingVar, setEditingVar] = useState<ModeleVariable | null>(null);
  const [confirmDeleteModele, setConfirmDeleteModele] = useState(false);
  const [confirmDeleteVarId, setConfirmDeleteVarId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchModele(id);
      setModele(data);
      setEditNom(data.nom);
      setEditCode(data.code);
      setEditTypeDoc(data.type_doc);
      setEditOperation(data.operation);
      setEditFichierNom(data.fichier_nom ?? "");
      setEditStatut(data.statut);
      setEditDescription(data.description ?? "");
    } catch (e) {
      toast(e instanceof Error ? e.message : "Erreur chargement", "error");
      setModele(null);
    }
    setLoading(false);
  }, [id, toast]);

  useEffect(() => {
    load();
  }, [load]);

  async function handleSaveModele() {
    setSaving(true);
    try {
      await updateModele(id, {
        nom: editNom,
        code: editCode.toUpperCase(),
        type_doc: editTypeDoc,
        operation: editOperation,
        fichier_nom: editFichierNom || null,
        statut: editStatut,
        description: editDescription || null,
      });
      toast("Modèle sauvegardé ✓");
      load();
    } catch (e) {
      toast(e instanceof Error ? e.message : "Erreur", "error");
    }
    setSaving(false);
  }

  async function handleDeleteModele() {
    try {
      await deleteModele(id);
      toast("Modèle supprimé");
      router.push("/juridique/modeles");
    } catch (e) {
      toast(e instanceof Error ? e.message : "Erreur suppression", "error");
    }
  }

  async function handleAddVariable() {
    if (!newCle || !newLibelle) {
      toast("Clé et libellé requis", "error");
      return;
    }
    if (!/^[a-z_]+$/.test(newCle)) {
      toast("Clé : minuscules et _ uniquement", "error");
      return;
    }
    try {
      await addVariable({
        modele_id: id,
        cle: newCle,
        libelle: newLibelle,
        description: newDescription || null,
        exemple: newExemple || null,
        obligatoire: newObligatoire,
        ordre: (modele?.variables?.length ?? 0) + 1,
      });
      toast("Variable ajoutée ✓");
      setNewCle("");
      setNewLibelle("");
      setNewDescription("");
      setNewExemple("");
      setNewObligatoire(true);
      setShowAddVar(false);
      load();
    } catch (e) {
      toast(e instanceof Error ? e.message : "Erreur", "error");
    }
  }

  async function handleSaveVariable(v: ModeleVariable) {
    try {
      await updateVariable(v.id, {
        cle: v.cle,
        libelle: v.libelle,
        description: v.description,
        exemple: v.exemple,
        obligatoire: v.obligatoire,
      });
      toast("Variable modifiée ✓");
      setEditingVar(null);
      load();
    } catch (e) {
      toast(e instanceof Error ? e.message : "Erreur", "error");
    }
  }

  async function handleDeleteVariable(varId: string) {
    try {
      await deleteVariable(varId);
      toast("Variable supprimée");
      setConfirmDeleteVarId(null);
      load();
    } catch (e) {
      toast(e instanceof Error ? e.message : "Erreur", "error");
    }
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl space-y-4 p-2">
        {[...Array(6)].map((_, i) => (
          <Skeleton key={i} className="h-10 w-full" />
        ))}
      </div>
    );
  }

  if (!modele) {
    return (
      <div className="p-6 text-sm text-[#8fa3bf]">
        Modèle introuvable.{" "}
        <Link href="/juridique/modeles" className="text-[#c9a84c] hover:underline">
          Retour à la liste
        </Link>
      </div>
    );
  }

  const inputCls =
    "mt-1 w-full rounded-lg border border-[#1e2d42] bg-[#0a1018] px-3 py-2 text-sm text-[#e8edf5]";

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Link href="/juridique/modeles" className="text-sm text-[#c9a84c] hover:underline">
        ← Modèles juridiques ERP
      </Link>

      <section className="rounded-xl border border-[#1e2d42] bg-[#111b2e] p-6">
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-[#8fa3bf]">
              Configuration
            </p>
            <h1 className="mt-1 text-xl font-semibold text-[#e8edf5]">{modele.nom}</h1>
          </div>
          <span
            className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
              modele.statut === "actif"
                ? "bg-emerald-500/15 text-emerald-300"
                : "bg-slate-500/15 text-slate-400"
            }`}
          >
            ● {modele.statut.charAt(0).toUpperCase() + modele.statut.slice(1)}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="text-xs font-medium text-[#8fa3bf]">
            Nom du modèle *
            <input value={editNom} onChange={(e) => setEditNom(e.target.value)} className={inputCls} />
          </label>
          <label className="text-xs font-medium text-[#8fa3bf]">
            Code *
            <input
              value={editCode}
              onChange={(e) => setEditCode(e.target.value.toUpperCase())}
              className={`${inputCls} font-mono uppercase`}
              placeholder="STATUTS"
            />
          </label>
          <label className="text-xs font-medium text-[#8fa3bf]">
            Type de document
            <input value={editTypeDoc} onChange={(e) => setEditTypeDoc(e.target.value)} className={inputCls} />
          </label>
          <label className="text-xs font-medium text-[#8fa3bf]">
            Opération
            <select
              value={editOperation}
              onChange={(e) => setEditOperation(e.target.value)}
              className={inputCls}
            >
              <option value="constitution">Constitution</option>
              <option value="modification">Modification</option>
              <option value="dissolution">Dissolution</option>
              <option value="cession">Cession de parts</option>
              <option value="autre">Autre</option>
            </select>
          </label>
          <label className="text-xs font-medium text-[#8fa3bf]">
            Nom du fichier
            <input
              value={editFichierNom}
              onChange={(e) => setEditFichierNom(e.target.value)}
              className={`${inputCls} font-mono`}
              placeholder="STATUTS.doc"
            />
          </label>
          <label className="text-xs font-medium text-[#8fa3bf]">
            Statut
            <select
              value={editStatut}
              onChange={(e) => setEditStatut(e.target.value as ModeleJuridique["statut"])}
              className={inputCls}
            >
              <option value="actif">Actif</option>
              <option value="inactif">Inactif</option>
              <option value="brouillon">Brouillon</option>
            </select>
          </label>
          <label className="col-span-full text-xs font-medium text-[#8fa3bf]">
            Description
            <input
              value={editDescription}
              onChange={(e) => setEditDescription(e.target.value)}
              className={inputCls}
              placeholder="Description optionnelle…"
            />
          </label>
        </div>

        <div className="mt-4 flex flex-wrap gap-3 border-t border-[#1e2d42] pt-4">
          <Button
            type="button"
            disabled={saving}
            onClick={handleSaveModele}
            className="bg-[#c9a84c] text-[#0a1018] hover:bg-[#d4b65e]"
          >
            {saving ? "Sauvegarde…" : "Sauvegarder le modèle"}
          </Button>
          <Button
            type="button"
            variant="outline"
            className="border-red-500/40 text-red-400 hover:bg-red-950/30"
            onClick={() => setConfirmDeleteModele(true)}
          >
            Supprimer le modèle
          </Button>
        </div>
      </section>

      <section className="overflow-hidden rounded-xl border border-[#1e2d42] bg-[#111b2e]">
        <div className="flex items-center justify-between border-b border-[#1e2d42] px-6 py-4">
          <h2 className="text-sm font-semibold text-[#e8edf5]">
            Variables du modèle
            <span className="ml-2 text-xs font-normal text-[#8fa3bf]">
              ({modele.variables?.length ?? 0})
            </span>
          </h2>
          <Button
            type="button"
            size="sm"
            onClick={() => setShowAddVar(true)}
            className="h-8 bg-[#c9a84c] text-xs text-[#0a1018] hover:bg-[#d4b65e]"
          >
            + Ajouter une variable
          </Button>
        </div>

        <div className="grid grid-cols-12 gap-2 border-b border-[#1e2d42] bg-[#0a1018]/50 px-6 py-2 text-[10px] font-semibold uppercase tracking-wide text-[#8fa3bf]">
          <div className="col-span-3">Clé</div>
          <div className="col-span-3">Libellé</div>
          <div className="col-span-3">Description</div>
          <div className="col-span-2">Exemple</div>
          <div className="col-span-1 text-right">Actions</div>
        </div>

        {(modele.variables ?? []).map((v) => (
          <div
            key={v.id}
            className="grid grid-cols-12 items-center gap-2 border-b border-[#1e2d42]/50 px-6 py-3 hover:bg-[#0a1018]/30"
          >
            {editingVar?.id === v.id ? (
              <>
                <div className="col-span-3">
                  <input
                    className="h-8 w-full rounded border border-[#1e2d42] bg-[#0a1018] px-2 font-mono text-xs"
                    value={editingVar.cle}
                    onChange={(e) => setEditingVar({ ...editingVar, cle: e.target.value })}
                  />
                </div>
                <div className="col-span-3">
                  <input
                    className="h-8 w-full rounded border border-[#1e2d42] bg-[#0a1018] px-2 text-xs"
                    value={editingVar.libelle}
                    onChange={(e) => setEditingVar({ ...editingVar, libelle: e.target.value })}
                  />
                </div>
                <div className="col-span-3">
                  <input
                    className="h-8 w-full rounded border border-[#1e2d42] bg-[#0a1018] px-2 text-xs"
                    value={editingVar.description ?? ""}
                    onChange={(e) => setEditingVar({ ...editingVar, description: e.target.value })}
                  />
                </div>
                <div className="col-span-2">
                  <input
                    className="h-8 w-full rounded border border-[#1e2d42] bg-[#0a1018] px-2 text-xs"
                    value={editingVar.exemple ?? ""}
                    onChange={(e) => setEditingVar({ ...editingVar, exemple: e.target.value })}
                  />
                </div>
                <div className="col-span-1 flex justify-end gap-1">
                  <button
                    type="button"
                    className="rounded bg-emerald-600 px-2 py-1 text-xs text-white"
                    onClick={() => handleSaveVariable(editingVar)}
                  >
                    ✓
                  </button>
                  <button
                    type="button"
                    className="rounded px-2 py-1 text-xs text-[#8fa3bf]"
                    onClick={() => setEditingVar(null)}
                  >
                    ✕
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="col-span-3">
                  <code className="rounded bg-[#0a1018] px-2 py-0.5 font-mono text-xs text-[#c9a84c]">{`{{${v.cle}}}`}</code>
                </div>
                <div className="col-span-3 text-sm font-medium text-[#e8edf5]">{v.libelle}</div>
                <div className="col-span-3 text-xs text-[#8fa3bf]">{v.description ?? "—"}</div>
                <div className="col-span-2 text-xs text-[#6b8299]">{v.exemple ?? "—"}</div>
                <div className="col-span-1 flex justify-end gap-1">
                  <button
                    type="button"
                    className="px-1 text-xs text-[#8fa3bf] hover:text-[#e8edf5]"
                    onClick={() => setEditingVar({ ...v })}
                  >
                    ✎
                  </button>
                  <button
                    type="button"
                    className="px-1 text-xs text-[#6b8299] hover:text-red-400"
                    onClick={() => setConfirmDeleteVarId(v.id)}
                  >
                    ✕
                  </button>
                </div>
              </>
            )}
          </div>
        ))}

        {showAddVar && (
          <div className="grid grid-cols-12 items-end gap-2 border-t border-[#c9a84c]/20 bg-[#c9a84c]/5 px-6 py-4">
            <label className="col-span-3 text-xs text-[#8fa3bf]">
              Clé * (snake_case)
              <input
                className="mt-1 h-8 w-full rounded border border-[#1e2d42] bg-[#0a1018] px-2 font-mono text-xs"
                value={newCle}
                onChange={(e) => setNewCle(e.target.value.toLowerCase().replace(/[^a-z_]/g, ""))}
                placeholder="nom_variable"
              />
            </label>
            <label className="col-span-3 text-xs text-[#8fa3bf]">
              Libellé *
              <input
                className="mt-1 h-8 w-full rounded border border-[#1e2d42] bg-[#0a1018] px-2 text-xs"
                value={newLibelle}
                onChange={(e) => setNewLibelle(e.target.value)}
              />
            </label>
            <label className="col-span-2 text-xs text-[#8fa3bf]">
              Description
              <input
                className="mt-1 h-8 w-full rounded border border-[#1e2d42] bg-[#0a1018] px-2 text-xs"
                value={newDescription}
                onChange={(e) => setNewDescription(e.target.value)}
              />
            </label>
            <label className="col-span-2 text-xs text-[#8fa3bf]">
              Exemple
              <input
                className="mt-1 h-8 w-full rounded border border-[#1e2d42] bg-[#0a1018] px-2 text-xs"
                value={newExemple}
                onChange={(e) => setNewExemple(e.target.value)}
              />
            </label>
            <label className="col-span-1 flex items-center gap-1 pt-4 text-xs text-[#8fa3bf]">
              <input
                type="checkbox"
                checked={newObligatoire}
                onChange={(e) => setNewObligatoire(e.target.checked)}
              />
              Req.
            </label>
            <div className="col-span-1 flex gap-1 pt-4">
              <Button
                type="button"
                size="sm"
                onClick={handleAddVariable}
                className="h-8 bg-[#0a1018] text-xs text-[#c9a84c]"
              >
                Ajouter
              </Button>
              <button type="button" className="text-xs text-[#8fa3bf]" onClick={() => setShowAddVar(false)}>
                ✕
              </button>
            </div>
          </div>
        )}
      </section>

      <section className="rounded-xl border border-[#1e2d42] bg-[#111b2e] p-5">
        <h3 className="text-sm font-semibold text-[#e8edf5]">Aperçu des clés dans le document</h3>
        <div className="mt-3 flex flex-wrap gap-2">
          {(modele.variables ?? []).map((v) => (
            <code
              key={v.id}
              className="rounded bg-[#0a1018] px-2 py-1 font-mono text-xs text-[#c9a84c]"
            >
              {`{{${v.cle}}}`}
            </code>
          ))}
        </div>
      </section>

      <ConfirmDialog
        open={confirmDeleteModele}
        title="Supprimer ce modèle ?"
        description={`Cette action supprimera « ${modele.nom} » et toutes ses variables. Irréversible.`}
        confirmLabel="Supprimer définitivement"
        onConfirm={handleDeleteModele}
        onCancel={() => setConfirmDeleteModele(false)}
      />

      <ConfirmDialog
        open={Boolean(confirmDeleteVarId)}
        title="Supprimer la variable ?"
        description="Cette variable sera retirée du modèle."
        confirmLabel="Supprimer"
        onConfirm={() => confirmDeleteVarId && handleDeleteVariable(confirmDeleteVarId)}
        onCancel={() => setConfirmDeleteVarId(null)}
      />
    </div>
  );
}
