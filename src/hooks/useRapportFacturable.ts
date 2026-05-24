"use client";

import { useCallback, useState } from "react";
import { createErpClient } from "@/src/lib/supabase";

type Filters = {
  client_id?: string;
  mission_id?: string;
  employe_id?: string;
  date_debut?: string;
  date_fin?: string;
};

export function useRapportFacturable() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const applyFilters = <T extends { gte: (c: string, v: string) => T; lte: (c: string, v: string) => T; eq: (c: string, v: string) => T }>(
    q: T,
    filters?: Filters
  ) => {
    let query = q;
    if (filters?.client_id) query = query.eq("client_id", filters.client_id);
    if (filters?.mission_id) query = query.eq("mission_id", filters.mission_id);
    if (filters?.employe_id) query = query.eq("employe_id", filters.employe_id);
    if (filters?.date_debut) query = query.gte("date", filters.date_debut);
    if (filters?.date_fin) query = query.lte("date", filters.date_fin);
    return query;
  };

  const fetchRapportClient = useCallback(async (filters?: Filters) => {
    setLoading(true);
    setError(null);
    try {
      const supabase = createErpClient();
      let q = supabase.from("v_rapport_client").select("*");
      if (filters?.client_id) q = q.eq("client_id", filters.client_id);
      const { data, error: err } = await q;
      if (err) throw err;
      return data ?? [];
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erreur rapport client");
      return [];
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchRapportCollaborateur = useCallback(async () => {
    const supabase = createErpClient();
    const { data, error: err } = await supabase.from("v_rapport_collaborateur").select("*");
    if (err) throw new Error(err.message);
    return data ?? [];
  }, []);

  const fetchRapportMission = useCallback(async (filters?: Filters) => {
    const supabase = createErpClient();
    let q = supabase.from("v_rapport_mission").select("*");
    if (filters?.mission_id) q = q.eq("mission_id", filters.mission_id);
    const { data, error: err } = await q;
    if (err) throw new Error(err.message);
    return data ?? [];
  }, []);

  const fetchLignesDetail = useCallback(async (filters?: Filters) => {
    const supabase = createErpClient();
    let q = supabase.from("v_timesheet_facturable").select("*");
    q = applyFilters(q, filters);
    const { data, error: err } = await q;
    if (err) throw new Error(err.message);
    return data ?? [];
  }, []);

  const marquerFacture = useCallback(async (ids: string[], factureId: string) => {
    const supabase = createErpClient();
    const { error: err } = await supabase
      .from("tache_heures")
      .update({ facture_id: factureId, facture_statut: "en_attente" })
      .in("id", ids);
    if (err) throw new Error(err.message);
  }, []);

  const genererFactureDepuisHeures = useCallback(async (ids: string[], clientId: string) => {
    const supabase = createErpClient();
    const { data: lignes, error: lErr } = await supabase
      .from("tache_heures")
      .select("id, montant_facturable")
      .in("id", ids);
    if (lErr) throw lErr;
    const total = (lignes ?? []).reduce((s, r) => s + Number(r.montant_facturable ?? 0), 0);

    const { data: facture, error: fErr } = await supabase
      .from("erp_factures")
      .insert({ client_id: clientId, montant_ht: total, statut: "brouillon" })
      .select("id")
      .single();
    if (fErr) throw fErr;

    const { error: uErr } = await supabase
      .from("tache_heures")
      .update({ facture_id: facture.id, facture_statut: "en_attente" })
      .in("id", ids);
    if (uErr) {
      await supabase.from("erp_factures").delete().eq("id", facture.id);
      throw uErr;
    }
    return facture.id as string;
  }, []);

  return {
    loading,
    error,
    fetchRapportClient,
    fetchRapportCollaborateur,
    fetchRapportMission,
    fetchLignesDetail,
    marquerFacture,
    genererFactureDepuisHeures,
  };
}
