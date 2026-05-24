"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Upload } from "lucide-react";
import { useJuridique } from "@/src/hooks/useJuridique";
import { useToast } from "@/src/components/ui/Toast";
import { Skeleton } from "@/src/components/ui/skeleton";
import { TYPE_ACTE_OPTIONS, ACTE_STATUTS, ACTE_STATUT_LABELS } from "@/src/lib/juridique/constants";
import { createErpClient } from "@/src/lib/supabase";

type Client = { id: string; raison_sociale: string };

type Props = {
  acteId?: string;
};

export function ActeFormClient({ acteId }: Props) {
  const router = useRouter();
  const { fetchActe, createActe, updateActe, uploadDocument, loading } = useJuridique();
  const showToast = useToast();
  const [clients, setClients] = useState<Client[]>([]);
  const [saving, setSaving] = useState(false);
  const [documents, setDocuments] = useState<Array<{ name: string; path: string }>>([]);
  const [form, setForm] = useState({
    titre: "",
    type_acte: "constitution",
    client_id: "",
    statut: "brouillon",
    date_acte: "",
    date_depot_rc: "",
    tribunal: "",
    notaire: "",
    montant_honoraires: "",
    alerte_renouvellement: "",
    notes: "",
  });

  useEffect(() => {
    (async () => {
      const { data } = await createErpClient().from("erp_clients").select("id, raison_sociale").order("raison_sociale");
      setClients((data ?? []) as Client[]);

      if (acteId) {
        const acte = await fetchActe(acteId);
        if (acte) {
          setForm({
            titre: acte.titre,
            type_acte: acte.type_acte,
            client_id: acte.client_id ?? "",
            statut: acte.statut ?? "brouillon",
            date_acte: acte.date_acte ?? "",
            date_depot_rc: acte.date_depot_rc ?? "",
            tribunal: acte.tribunal ?? "",
            notaire: acte.notaire ?? "",
            montant_honoraires: String(acte.montant_honoraires ?? ""),
            alerte_renouvellement: acte.alerte_renouvellement ?? "",
            notes: acte.notes ?? "",
          });
          const docs = Array.isArray(acte.documents) ? acte.documents : [];
          setDocuments(docs as Array<{ name: string; path: string }>);
        }
      }
    })();
  }, [acteId, fetchActe]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.titre.trim()) return;
    setSaving(true);
    const payload = {
      titre: form.titre.trim(),
      type_acte: form.type_acte,
      client_id: form.client_id || null,
      statut: form.statut,
      date_acte: form.date_acte || null,
      date_depot_rc: form.date_depot_rc || null,
      tribunal: form.tribunal || null,
      notaire: form.notaire || null,
      montant_honoraires: form.montant_honoraires ? Number(form.montant_honoraires) : null,
      alerte_renouvellement: form.alerte_renouvellement || null,
      notes: form.notes || null,
    };
    try {
      if (acteId) {
        await updateActe(acteId, payload);
        showToast("Acte mis à jour");
      } else {
        const created = await createActe(payload);
        showToast("Acte créé");
        router.push(`/juridique/${created.id}`);
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Erreur", "error");
    } finally {
      setSaving(false);
    }
  }

  async function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !acteId) return;
    try {
      await uploadDocument(acteId, file);
      setDocuments((prev) => [...prev, { name: file.name, path: file.name }]);
      showToast("Document uploadé");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Erreur upload (bucket juridique-docs ?)", "error");
    }
  }

  if (loading && acteId) return <Skeleton className="h-96 w-full" />;

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <Link href="/juridique" className="inline-flex items-center gap-1 text-xs text-[#8fa3bf] hover:text-[#c9a84c]">
        <ArrowLeft className="h-3.5 w-3.5" />
        Retour liste
      </Link>
      <h1 className="text-2xl font-semibold text-[#c9a84c]">
        {acteId ? "Modifier l'acte" : "Nouvel acte juridique"}
      </h1>

      <form onSubmit={handleSubmit} className="space-y-4 rounded-xl border border-[#1e2d42] bg-[#111b2e] p-6">
        <input
          required
          placeholder="Titre *"
          value={form.titre}
          onChange={(e) => setForm({ ...form, titre: e.target.value })}
          className="w-full rounded-lg border border-[#1e2d42] bg-[#0d1520] px-3 py-2 text-sm"
        />
        <div className="grid gap-3 sm:grid-cols-2">
          <select
            value={form.type_acte}
            onChange={(e) => setForm({ ...form, type_acte: e.target.value })}
            className="rounded-lg border border-[#1e2d42] bg-[#0d1520] px-3 py-2 text-sm"
          >
            {TYPE_ACTE_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
          <select
            value={form.statut}
            onChange={(e) => setForm({ ...form, statut: e.target.value })}
            className="rounded-lg border border-[#1e2d42] bg-[#0d1520] px-3 py-2 text-sm"
          >
            {ACTE_STATUTS.map((s) => (
              <option key={s} value={s}>
                {ACTE_STATUT_LABELS[s]}
              </option>
            ))}
          </select>
        </div>
        <select
          value={form.client_id}
          onChange={(e) => setForm({ ...form, client_id: e.target.value })}
          className="w-full rounded-lg border border-[#1e2d42] bg-[#0d1520] px-3 py-2 text-sm"
        >
          <option value="">Client</option>
          {clients.map((c) => (
            <option key={c.id} value={c.id}>
              {c.raison_sociale}
            </option>
          ))}
        </select>
        <div className="grid gap-3 sm:grid-cols-2">
          <input
            type="date"
            value={form.date_acte}
            onChange={(e) => setForm({ ...form, date_acte: e.target.value })}
            className="rounded-lg border border-[#1e2d42] bg-[#0d1520] px-3 py-2 text-sm"
          />
          <input
            type="date"
            value={form.date_depot_rc}
            onChange={(e) => setForm({ ...form, date_depot_rc: e.target.value })}
            className="rounded-lg border border-[#1e2d42] bg-[#0d1520] px-3 py-2 text-sm"
          />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <input
            placeholder="Tribunal"
            value={form.tribunal}
            onChange={(e) => setForm({ ...form, tribunal: e.target.value })}
            className="rounded-lg border border-[#1e2d42] bg-[#0d1520] px-3 py-2 text-sm"
          />
          <input
            placeholder="Notaire"
            value={form.notaire}
            onChange={(e) => setForm({ ...form, notaire: e.target.value })}
            className="rounded-lg border border-[#1e2d42] bg-[#0d1520] px-3 py-2 text-sm"
          />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <input
            type="number"
            step="0.01"
            placeholder="Honoraires MAD"
            value={form.montant_honoraires}
            onChange={(e) => setForm({ ...form, montant_honoraires: e.target.value })}
            className="rounded-lg border border-[#1e2d42] bg-[#0d1520] px-3 py-2 text-sm"
          />
          <input
            type="date"
            value={form.alerte_renouvellement}
            onChange={(e) => setForm({ ...form, alerte_renouvellement: e.target.value })}
            className="rounded-lg border border-[#1e2d42] bg-[#0d1520] px-3 py-2 text-sm"
            title="Alerte renouvellement"
          />
        </div>
        <textarea
          placeholder="Notes"
          value={form.notes}
          onChange={(e) => setForm({ ...form, notes: e.target.value })}
          rows={3}
          className="w-full rounded-lg border border-[#1e2d42] bg-[#0d1520] px-3 py-2 text-sm"
        />

        {acteId && (
          <div className="border-t border-[#1e2d42] pt-4">
            <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-[#c9a84c]">
              <Upload className="h-4 w-4" />
              Upload document
              <input type="file" className="hidden" onChange={handleUpload} />
            </label>
            <ul className="mt-2 space-y-1 text-xs text-[#8fa3bf]">
              {documents.map((d) => (
                <li key={d.path}>{d.name}</li>
              ))}
            </ul>
          </div>
        )}

        <button
          type="submit"
          disabled={saving}
          className="w-full rounded-lg bg-[#c9a84c] py-2 text-sm font-medium text-[#0d1520] disabled:opacity-50"
        >
          {saving ? "Enregistrement…" : acteId ? "Mettre à jour" : "Créer l'acte"}
        </button>
      </form>
    </div>
  );
}
