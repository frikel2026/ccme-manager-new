"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useUser } from "@clerk/nextjs";
import { Play, Square } from "lucide-react";
import { useMissions } from "@/src/hooks/useMissions";
import { useToast } from "@/src/components/ui/Toast";
import { Skeleton } from "@/src/components/ui/skeleton";
import { TACHE_STATUT_LABELS } from "@/src/lib/missions/constants";
import { createErpClient } from "@/src/lib/supabase";

const CHRONO_KEY = "ccme_erp_chrono";

type ChronoState = {
  taskId: string;
  taskTitle: string;
  missionId: string;
  startedAt: number;
  pausedMs: number;
};

type MyTask = {
  id: string;
  titre: string;
  statut: string | null;
  date_echeance: string | null;
  missions: { titre: string; reference: string | null } | null;
};

export function MesTachesClient() {
  const { user } = useUser();
  const { fetchMyTaches, logHeures } = useMissions();
  const showToast = useToast();
  const [tasks, setTasks] = useState<MyTask[]>([]);
  const [employeId, setEmployeId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [chrono, setChrono] = useState<ChronoState | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const tickRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    const saved = localStorage.getItem(CHRONO_KEY);
    if (saved) {
      try {
        setChrono(JSON.parse(saved) as ChronoState);
      } catch {
        localStorage.removeItem(CHRONO_KEY);
      }
    }
  }, []);

  useEffect(() => {
    if (!chrono) {
      setElapsed(0);
      return;
    }
    const update = () => setElapsed(Date.now() - chrono.startedAt + chrono.pausedMs);
    update();
    tickRef.current = setInterval(update, 1000);
    return () => {
      if (tickRef.current) clearInterval(tickRef.current);
    };
  }, [chrono]);

  useEffect(() => {
    (async () => {
      if (!user?.id) {
        setLoading(false);
        return;
      }
      const { data: emp } = await createErpClient()
        .from("employes")
        .select("id")
        .eq("clerk_user_id", user.id)
        .maybeSingle();
      if (!emp?.id) {
        setLoading(false);
        return;
      }
      setEmployeId(emp.id);
      const t = await fetchMyTaches(emp.id);
      setTasks(t as MyTask[]);
      setLoading(false);
    })();
  }, [user?.id, fetchMyTaches]);

  function formatElapsed(ms: number) {
    const s = Math.floor(ms / 1000);
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const sec = s % 60;
    return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
  }

  function startChrono(task: MyTask) {
    const state: ChronoState = {
      taskId: task.id,
      taskTitle: task.titre,
      missionId: "",
      startedAt: Date.now(),
      pausedMs: 0,
    };
    setChrono(state);
    localStorage.setItem(CHRONO_KEY, JSON.stringify(state));
  }

  async function stopChrono() {
    if (!chrono || !employeId) return;
    const hours = Math.round((elapsed / 3600000) * 10) / 10;
    if (hours <= 0) {
      showToast("Durée trop courte", "error");
      return;
    }
    try {
      await logHeures({
        tache_id: chrono.taskId,
        employe_id: employeId,
        date: new Date().toISOString().slice(0, 10),
        heures: hours,
        mode: "chrono",
        facturable: true,
      });
      showToast(`${hours}h enregistrées`);
      localStorage.removeItem(CHRONO_KEY);
      setChrono(null);
      if (employeId) setTasks((await fetchMyTaches(employeId)) as MyTask[]);
    } catch (e) {
      showToast(e instanceof Error ? e.message : "Erreur", "error");
    }
  }

  if (loading) return <Skeleton className="h-64 w-full" />;

  if (!employeId) {
    return (
      <div className="rounded-xl border border-border bg-[#111b2e] p-8 text-center">
        <p className="text-muted-foreground">
          Aucun profil employé lié à votre compte Clerk. Associez <code className="text-accent">clerk_user_id</code> dans la table{" "}
          <code className="text-accent">employes</code>.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-accent">Mes tâches</h1>
        <p className="text-sm text-muted-foreground">Tâches assignées et chronomètre</p>
      </div>

      {chrono && (
        <div className="rounded-xl border border-accent/40 bg-[#111b2e] p-4">
          <p className="text-sm text-muted-foreground">Chronomètre actif — {chrono.taskTitle}</p>
          <p className="mt-2 font-mono text-3xl tabular-nums text-accent">{formatElapsed(elapsed)}</p>
          <button
            type="button"
            onClick={stopChrono}
            className="mt-3 inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2 text-sm text-primary"
          >
            <Square className="h-4 w-4" />
            Arrêter et enregistrer
          </button>
        </div>
      )}

      <div className="space-y-3">
        {tasks.map((task) => (
          <div
            key={task.id}
            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-[#111b2e] p-4"
          >
            <div>
              <p className="font-medium">{task.titre}</p>
              <p className="text-xs text-muted-foreground">
                {task.missions?.reference} — {task.missions?.titre}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                {TACHE_STATUT_LABELS[task.statut as keyof typeof TACHE_STATUT_LABELS] ?? task.statut}
                {task.date_echeance ? ` · ${task.date_echeance}` : ""}
              </p>
            </div>
            {!chrono && (
              <button
                type="button"
                onClick={() => startChrono(task)}
                className="inline-flex items-center gap-1 rounded-lg border border-accent px-3 py-1.5 text-xs text-accent"
              >
                <Play className="h-3.5 w-3.5" />
                Chronomètre
              </button>
            )}
          </div>
        ))}
        {tasks.length === 0 && (
          <p className="text-center text-sm text-muted-foreground">Aucune tâche en cours.</p>
        )}
      </div>

      <Link href="/missions" className="text-sm text-accent hover:underline">
        Voir toutes les missions →
      </Link>
    </div>
  );
}
