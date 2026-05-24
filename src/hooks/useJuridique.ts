"use client";

import { useCallback, useState } from "react";
import { createErpClient } from "@/src/lib/supabase";
import type { Database } from "@/src/types/database";

type Acte = Database["public"]["Tables"]["actes_juridiques"]["Row"];

type ActeFilters = {
  type_acte?: string;
  statut?: string;
  client_id?: string;
  date_debut?: string;
  date_fin?: string;
};

export function useJuridique() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchActes = useCallback(async (filters?: ActeFilters) => {
    setLoading(true);
    setError(null);
    try {
      const supabase = createErpClient();
      let q = supabase
        .from("actes_juridiques")
        .select("*, erp_clients(raison_sociale)")
        .order("created_at", { ascending: false });
      if (filters?.type_acte) q = q.eq("type_acte", filters.type_acte);
      if (filters?.statut) q = q.eq("statut", filters.statut);
      if (filters?.client_id) q = q.eq("client_id", filters.client_id);
      if (filters?.date_debut) q = q.gte("date_acte", filters.date_debut);
      if (filters?.date_fin) q = q.lte("date_acte", filters.date_fin);
      const { data, error: err } = await q;
      if (err) throw err;
      return data ?? [];
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erreur actes");
      return [];
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchActe = useCallback(async (id: string) => {
    const supabase = createErpClient();
    const { data, error: err } = await supabase
      .from("actes_juridiques")
      .select("*, erp_clients(raison_sociale, email)")
      .eq("id", id)
      .maybeSingle();
    if (err) throw new Error(err.message);
    return data;
  }, []);

  const createActe = useCallback(
    async (payload: Database["public"]["Tables"]["actes_juridiques"]["Insert"]) => {
      const supabase = createErpClient();
      const { data, error: err } = await supabase.from("actes_juridiques").insert(payload).select("*").single();
      if (err) throw new Error(err.message);
      return data as Acte;
    },
    []
  );

  const updateActe = useCallback(
    async (id: string, payload: Database["public"]["Tables"]["actes_juridiques"]["Update"]) => {
      const supabase = createErpClient();
      const { error: err } = await supabase
        .from("actes_juridiques")
        .update({ ...payload, updated_at: new Date().toISOString() })
        .eq("id", id);
      if (err) throw new Error(err.message);
    },
    []
  );

  const uploadDocument = useCallback(async (acteId: string, file: File) => {
    const supabase = createErpClient();
    const path = `${acteId}/${Date.now()}-${file.name}`;
    const { error: upErr } = await supabase.storage.from("juridique-docs").upload(path, file);
    if (upErr) throw new Error(upErr.message);

    const { data: acte, error: fErr } = await supabase
      .from("actes_juridiques")
      .select("documents")
      .eq("id", acteId)
      .single();
    if (fErr) throw fErr;

    const docs = Array.isArray(acte.documents) ? acte.documents : [];
    const next = [...docs, { name: file.name, path, size: file.size, uploaded_at: new Date().toISOString() }];
    const { error: uErr } = await supabase.from("actes_juridiques").update({ documents: next }).eq("id", acteId);
    if (uErr) throw uErr;
    return path;
  }, []);

  return { loading, error, fetchActes, fetchActe, createActe, updateActe, uploadDocument };
}
