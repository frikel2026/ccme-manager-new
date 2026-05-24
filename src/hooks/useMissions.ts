"use client";

import { useCallback, useState } from "react";
import { createErpClient } from "@/src/lib/supabase";
import type { Database } from "@/src/types/database";

type Mission = Database["public"]["Tables"]["missions"]["Row"];
type Tache = Database["public"]["Tables"]["taches"]["Row"];

export function useMissions() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchMissions = useCallback(async (filters?: { statut?: string; client_id?: string }) => {
    setLoading(true);
    setError(null);
    try {
      const supabase = createErpClient();
      let q = supabase.from("missions").select("*").order("updated_at", { ascending: false });
      if (filters?.statut) q = q.eq("statut", filters.statut);
      if (filters?.client_id) q = q.eq("client_id", filters.client_id);
      const { data, error: err } = await q;
      if (err) throw err;
      return (data ?? []) as Mission[];
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erreur missions");
      return [];
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchMission = useCallback(async (id: string) => {
    const supabase = createErpClient();
    const { data, error: err } = await supabase.from("missions").select("*").eq("id", id).maybeSingle();
    if (err) throw new Error(err.message);
    return data as Mission | null;
  }, []);

  const createMission = useCallback(
    async (payload: Database["public"]["Tables"]["missions"]["Insert"]) => {
      const supabase = createErpClient();
      const { data, error: err } = await supabase.from("missions").insert(payload).select("*").single();
      if (err) throw new Error(err.message);
      return data as Mission;
    },
    []
  );

  const updateMission = useCallback(
    async (id: string, payload: Database["public"]["Tables"]["missions"]["Update"]) => {
      const supabase = createErpClient();
      const { error: err } = await supabase.from("missions").update(payload).eq("id", id);
      if (err) throw new Error(err.message);
    },
    []
  );

  const fetchTaches = useCallback(async (missionId: string) => {
    const supabase = createErpClient();
    const { data, error: err } = await supabase
      .from("taches")
      .select("*")
      .eq("mission_id", missionId)
      .order("ordre", { ascending: true });
    if (err) throw new Error(err.message);
    return (data ?? []) as Tache[];
  }, []);

  const upsertTache = useCallback(
    async (payload: Database["public"]["Tables"]["taches"]["Insert"] & { id?: string }) => {
      const supabase = createErpClient();
      const { data, error: err } = await supabase.from("taches").upsert(payload).select("*").single();
      if (err) throw new Error(err.message);
      return data as Tache;
    },
    []
  );

  const moveTache = useCallback(async (id: string, statut: string, ordre: number) => {
    const supabase = createErpClient();
    const { error: err } = await supabase.from("taches").update({ statut, ordre }).eq("id", id);
    if (err) throw new Error(err.message);
  }, []);

  const logHeures = useCallback(
    async (payload: Database["public"]["Tables"]["tache_heures"]["Insert"]) => {
      const supabase = createErpClient();
      const { data, error: err } = await supabase.from("tache_heures").insert(payload).select("*").single();
      if (err) throw new Error(err.message);
      return data;
    },
    []
  );

  const fetchMyTaches = useCallback(async (employeId: string) => {
    const supabase = createErpClient();
    const { data, error: err } = await supabase
      .from("taches")
      .select("*, missions(titre, reference)")
      .eq("assigne_a", employeId)
      .neq("statut", "termine")
      .order("date_echeance", { ascending: true });
    if (err) throw new Error(err.message);
    return data ?? [];
  }, []);

  return {
    loading,
    error,
    fetchMissions,
    fetchMission,
    createMission,
    updateMission,
    fetchTaches,
    upsertTache,
    moveTache,
    logHeures,
    fetchMyTaches,
  };
}
