"use client";

import { useCallback, useState } from "react";
import { createErpClient } from "@/src/lib/supabase";
import type { Database } from "@/src/types/database";

type TimesheetRow = Database["public"]["Tables"]["employe_timesheets"]["Row"];
type TacheHeuresInsert = Database["public"]["Tables"]["tache_heures"]["Insert"];

export function useTimesheet() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchTimesheets = useCallback(async (semaine: number, annee: number) => {
    setLoading(true);
    setError(null);
    try {
      const supabase = createErpClient();
      const { data, error: err } = await supabase
        .from("employe_timesheets")
        .select("*, employes(nom, prenom, poste)")
        .eq("semaine", semaine)
        .eq("annee", annee);
      if (err) throw err;
      return data ?? [];
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erreur timesheets");
      return [];
    } finally {
      setLoading(false);
    }
  }, []);

  /** Grille hebdomadaire → employe_timesheets */
  const upsertTimesheet = useCallback(
    async (payload: Database["public"]["Tables"]["employe_timesheets"]["Insert"]) => {
      const supabase = createErpClient();
      const { data, error: err } = await supabase
        .from("employe_timesheets")
        .upsert(payload, { onConflict: "employe_id,semaine,annee" })
        .select("*")
        .single();
      if (err) throw new Error(err.message);
      return data as TimesheetRow;
    },
    []
  );

  /** Saisie détaillée chronomètre / manuel → tache_heures */
  const logHeures = useCallback(async (payload: TacheHeuresInsert) => {
    setLoading(true);
    setError(null);
    try {
      const supabase = createErpClient();
      const { data, error: err } = await supabase
        .from("tache_heures")
        .insert(payload)
        .select("*")
        .single();
      if (err) throw new Error(err.message);
      return data;
    } catch (e) {
      const message = e instanceof Error ? e.message : "Erreur saisie heures";
      setError(message);
      throw e;
    } finally {
      setLoading(false);
    }
  }, []);

  const validateWeek = useCallback(async (semaine: number, annee: number) => {
    const supabase = createErpClient();
    const { error: err } = await supabase
      .from("employe_timesheets")
      .update({ statut: "valide" })
      .eq("semaine", semaine)
      .eq("annee", annee);
    if (err) throw new Error(err.message);
  }, []);

  const fetchPointages = useCallback(async (employeId: string, date: string) => {
    const supabase = createErpClient();
    const { data, error: err } = await supabase
      .from("pointages")
      .select("*")
      .eq("employe_id", employeId)
      .eq("date", date)
      .maybeSingle();
    if (err) throw new Error(err.message);
    return data;
  }, []);

  const upsertPointage = useCallback(async (payload: Record<string, unknown>) => {
    const supabase = createErpClient();
    const { data, error: err } = await supabase.from("pointages").upsert(payload).select("*").single();
    if (err) throw new Error(err.message);
    return data;
  }, []);

  return {
    loading,
    error,
    fetchTimesheets,
    upsertTimesheet,
    logHeures,
    validateWeek,
    fetchPointages,
    upsertPointage,
  };
}
