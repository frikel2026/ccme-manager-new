"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { LayoutGrid } from "lucide-react";
import { useMissions } from "@/src/hooks/useMissions";
import { Skeleton } from "@/src/components/ui/skeleton";
import { MISSION_STATUT_LABELS } from "@/src/lib/missions/constants";
import { createErpClient } from "@/src/lib/supabase";
import type { Database } from "@/src/types/database";

type Mission = Database["public"]["Tables"]["missions"]["Row"];

export function MissionDetailClient({ missionId }: { missionId: string }) {
  const { fetchMission, updateMission } = useMissions();
  const [mission, setMission] = useState<Mission | null>(null);
  const [clientName, setClientName] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const m = await fetchMission(missionId);
      setMission(m);
      if (m?.client_id) {
        const { data } = await createErpClient()
          .from("erp_clients")
          .select("raison_sociale")
          .eq("id", m.client_id)
          .maybeSingle();
        setClientName(data?.raison_sociale ?? "");
      }
      setLoading(false);
    })();
  }, [fetchMission, missionId]);

  if (loading) return <Skeleton className="h-64 w-full" />;
  if (!mission) return <p className="text-muted-foreground">Mission introuvable.</p>;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="font-mono text-xs text-muted-foreground">{mission.reference}</p>
          <h1 className="text-2xl font-semibold text-accent">{mission.titre}</h1>
          <p className="text-sm text-muted-foreground">{clientName || "Sans client"}</p>
        </div>
        <Link
          href={`/missions/${missionId}/kanban`}
          className="inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2 text-sm font-medium text-primary"
        >
          <LayoutGrid className="h-4 w-4" />
          Ouvrir le Kanban
        </Link>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "Statut", value: MISSION_STATUT_LABELS[mission.statut ?? ""] ?? mission.statut },
          { label: "Avancement", value: `${mission.avancement ?? 0}%` },
          { label: "Heures", value: `${mission.heures_reelles ?? 0} / ${mission.heures_prevues ?? 0}h` },
          { label: "Budget", value: `${Number(mission.budget_prevu ?? 0).toLocaleString("fr-MA")} MAD` },
        ].map((k) => (
          <div key={k.label} className="rounded-xl border border-border bg-[#111b2e] p-4">
            <p className="text-xs uppercase text-muted-foreground">{k.label}</p>
            <p className="mt-2 text-lg font-semibold">{k.value}</p>
          </div>
        ))}
      </div>

      <div className="rounded-xl border border-border bg-[#111b2e] p-4">
        <h2 className="font-medium text-accent">Modifier le statut</h2>
        <select
          value={mission.statut ?? "en_attente"}
          onChange={async (e) => {
            await updateMission(missionId, { statut: e.target.value });
            setMission({ ...mission, statut: e.target.value });
          }}
          className="mt-3 rounded-lg border border-border bg-muted dark:bg-[#0d1520] px-3 py-2 text-sm"
        >
          {Object.entries(MISSION_STATUT_LABELS).map(([v, l]) => (
            <option key={v} value={v}>
              {l}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
