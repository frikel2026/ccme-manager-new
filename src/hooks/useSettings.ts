"use client";

import { useCallback, useState } from "react";
import { createErpClient } from "@/src/lib/supabase";

const LEGACY_EXTRA_KEY = "ccme_erp_config_extra";

export type ErpConfigExtra = {
  facturation?: {
    prefixe?: string;
    tva_defaut?: number | string;
    delai_paiement?: number | string;
    penalites?: string;
  };
  integrations?: {
    simpl?: string;
    cnss?: string;
    cmi?: string;
    smtp_host?: string;
    smtp_user?: string;
    smtp_pass?: string;
  };
  juridique?: {
    types_actifs?: string[];
    tribunaux?: string;
    prefixe_acte?: string;
  };
};

function parseConfigExtra(raw: unknown): ErpConfigExtra {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  return raw as ErpConfigExtra;
}

function readLegacyExtra(): ErpConfigExtra {
  if (typeof window === "undefined") return {};
  try {
    return JSON.parse(localStorage.getItem(LEGACY_EXTRA_KEY) ?? "{}") as ErpConfigExtra;
  } catch {
    return {};
  }
}

export function useSettings() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchCabinetSettings = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const supabase = createErpClient();
      const { data, error: err } = await supabase.from("cabinet_settings").select("*").limit(1).maybeSingle();
      if (err) throw err;
      return data;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erreur cabinet");
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  const updateCabinetSettings = useCallback(async (id: string, payload: Record<string, unknown>) => {
    const supabase = createErpClient();
    const { error: err } = await supabase
      .from("cabinet_settings")
      .update({ ...payload, updated_at: new Date().toISOString() })
      .eq("id", id);
    if (err) throw new Error(err.message);
  }, []);

  const fetchPortalSettings = useCallback(async () => {
    const supabase = createErpClient();
    const { data, error: err } = await supabase.from("portal_settings").select("*").limit(1).maybeSingle();
    if (err) throw new Error(err.message);
    return data;
  }, []);

  const updatePortalSettings = useCallback(async (id: string, payload: Record<string, unknown>) => {
    const supabase = createErpClient();
    const { error: err } = await supabase
      .from("portal_settings")
      .update({ ...payload, updated_at: new Date().toISOString() })
      .eq("id", id);
    if (err) throw new Error(err.message);
  }, []);

  const fetchConfigExtra = useCallback(async (): Promise<ErpConfigExtra> => {
    const supabase = createErpClient();
    const { data, error: err } = await supabase.from("portal_settings").select("id, config_extra").limit(1).maybeSingle();
    if (err) throw new Error(err.message);

    const fromDb = parseConfigExtra(data?.config_extra);
    const hasDbData = Object.keys(fromDb).length > 0;
    if (hasDbData) return fromDb;

    const legacy = readLegacyExtra();
    if (Object.keys(legacy).length > 0 && data?.id) {
      await supabase
        .from("portal_settings")
        .update({ config_extra: legacy, updated_at: new Date().toISOString() })
        .eq("id", data.id);
      localStorage.removeItem(LEGACY_EXTRA_KEY);
      return legacy;
    }

    return fromDb;
  }, []);

  const saveConfigExtra = useCallback(async (extra: ErpConfigExtra) => {
    const supabase = createErpClient();
    const { data, error: err } = await supabase.from("portal_settings").select("id").limit(1).maybeSingle();
    if (err) throw err;
    if (!data?.id) throw new Error("Aucune ligne portal_settings — exécutez db:erp-seed");

    const { error: uErr } = await supabase
      .from("portal_settings")
      .update({ config_extra: extra, updated_at: new Date().toISOString() })
      .eq("id", data.id);
    if (uErr) throw new Error(uErr.message);

    localStorage.removeItem(LEGACY_EXTRA_KEY);
  }, []);

  return {
    loading,
    error,
    fetchCabinetSettings,
    updateCabinetSettings,
    fetchPortalSettings,
    updatePortalSettings,
    fetchConfigExtra,
    saveConfigExtra,
  };
}
