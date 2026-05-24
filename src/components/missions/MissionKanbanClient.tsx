"use client";

import { useCallback, useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  useSensor,
  useSensors,
  closestCorners,
  useDroppable,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { SortableContext, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { ArrowLeft, Plus } from "lucide-react";
import { useMissions } from "@/src/hooks/useMissions";
import { useToast } from "@/src/components/ui/Toast";
import { Skeleton } from "@/src/components/ui/skeleton";
import { TaskSheet } from "@/src/components/missions/TaskSheet";
import {
  TACHE_STATUTS,
  TACHE_STATUT_LABELS,
  TACHE_STATUT_COLORS,
  type TacheStatut,
} from "@/src/lib/missions/constants";
import type { Database } from "@/src/types/database";

type Tache = Database["public"]["Tables"]["taches"]["Row"];
type Mission = Database["public"]["Tables"]["missions"]["Row"];

function DroppableColumn({
  statut,
  children,
  count,
}: {
  statut: TacheStatut;
  children: ReactNode;
  count: number;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: statut });
  return (
    <div
      ref={setNodeRef}
      className={`min-w-[240px] shrink-0 rounded-xl border bg-[#111b2e]/80 ${
        isOver ? "border-accent" : "border-border"
      }`}
    >
      <div className="border-b border-border px-3 py-2">
        <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${TACHE_STATUT_COLORS[statut]}`}>
          {TACHE_STATUT_LABELS[statut]}
        </span>
        <span className="ml-2 text-xs text-muted-foreground">{count}</span>
      </div>
      {children}
    </div>
  );
}

function SortableTask({
  task,
  onClick,
}: {
  task: Tache;
  onClick: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: task.id,
    data: { statut: task.statut },
  });
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      onClick={onClick}
      onKeyDown={(e) => e.key === "Enter" && onClick()}
      role="button"
      tabIndex={0}
      className="cursor-grab rounded-lg border border-border bg-muted dark:bg-[#0d1520] p-3 active:cursor-grabbing hover:border-accent/40"
    >
      <p className="text-sm font-medium">{task.titre}</p>
      {task.date_echeance && (
        <p className="mt-1 text-xs text-muted-foreground">Échéance {task.date_echeance}</p>
      )}
      <p className="mt-2 text-xs text-muted-foreground">{Number(task.heures_reelles ?? 0)}h saisies</p>
    </div>
  );
}

function TaskCardPreview({ task }: { task: Tache }) {
  return (
    <div className="rounded-lg border border-accent bg-[#111b2e] p-3 shadow-xl">
      <p className="text-sm font-medium">{task.titre}</p>
    </div>
  );
}

export function MissionKanbanClient({ missionId }: { missionId: string }) {
  const { fetchMission, fetchTaches, moveTache, upsertTache } = useMissions();
  const showToast = useToast();
  const [mission, setMission] = useState<Mission | null>(null);
  const [tasks, setTasks] = useState<Tache[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTask, setActiveTask] = useState<Tache | null>(null);
  const [selectedTask, setSelectedTask] = useState<Tache | null>(null);
  const [newTitle, setNewTitle] = useState("");

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }));

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [m, t] = await Promise.all([fetchMission(missionId), fetchTaches(missionId)]);
      setMission(m);
      setTasks(t);
    } catch (e) {
      showToast(e instanceof Error ? e.message : "Erreur chargement", "error");
    } finally {
      setLoading(false);
    }
  }, [fetchMission, fetchTaches, missionId, showToast]);

  useEffect(() => {
    load();
  }, [load]);

  function tasksByStatut(statut: TacheStatut) {
    return tasks.filter((t) => (t.statut ?? "todo") === statut).sort((a, b) => (a.ordre ?? 0) - (b.ordre ?? 0));
  }

  async function handleDragEnd(event: DragEndEvent) {
    setActiveTask(null);
    const { active, over } = event;
    if (!over) return;

    const taskId = String(active.id);
    const task = tasks.find((t) => t.id === taskId);
    if (!task) return;

    let newStatut: TacheStatut = task.statut as TacheStatut;
    if (TACHE_STATUTS.includes(over.id as TacheStatut)) {
      newStatut = over.id as TacheStatut;
    } else {
      const overTask = tasks.find((t) => t.id === over.id);
      if (overTask?.statut) newStatut = overTask.statut as TacheStatut;
    }

    if (newStatut === task.statut) return;

    const colTasks = tasksByStatut(newStatut);
    const ordre = colTasks.length;

    setTasks((prev) =>
      prev.map((t) => (t.id === taskId ? { ...t, statut: newStatut, ordre } : t))
    );

    try {
      await moveTache(taskId, newStatut, ordre);
      showToast("Tâche déplacée");
    } catch (e) {
      showToast(e instanceof Error ? e.message : "Erreur déplacement", "error");
      load();
    }
  }

  async function handleAddTask(e: React.FormEvent) {
    e.preventDefault();
    if (!newTitle.trim()) return;
    try {
      const created = await upsertTache({
        mission_id: missionId,
        titre: newTitle.trim(),
        statut: "todo",
        ordre: tasksByStatut("todo").length,
      });
      setTasks((prev) => [...prev, created]);
      setNewTitle("");
      showToast("Tâche ajoutée");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Erreur", "error");
    }
  }

  if (loading) return <Skeleton className="h-96 w-full" />;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link href={`/missions/${missionId}`} className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-accent">
            <ArrowLeft className="h-3.5 w-3.5" />
            Retour mission
          </Link>
          <h1 className="mt-1 text-xl font-semibold text-accent">
            Kanban — {mission?.titre ?? "Mission"}
          </h1>
          <p className="text-sm text-muted-foreground">{mission?.reference}</p>
        </div>
        <form onSubmit={handleAddTask} className="flex gap-2">
          <input
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="Nouvelle tâche…"
            className="rounded-lg border border-border bg-muted dark:bg-[#0d1520] px-3 py-2 text-sm"
          />
          <button type="submit" className="inline-flex items-center gap-1 rounded-lg bg-accent px-3 py-2 text-sm text-primary">
            <Plus className="h-4 w-4" />
            Ajouter
          </button>
        </form>
      </div>

      <DndContext
        sensors={sensors}
        collisionDetection={closestCorners}
        onDragStart={(e: DragStartEvent) => {
          const t = tasks.find((x) => x.id === e.active.id);
          if (t) setActiveTask(t);
        }}
        onDragEnd={handleDragEnd}
      >
        <div className="flex gap-4 overflow-x-auto pb-4">
          {TACHE_STATUTS.map((statut) => {
            const col = tasksByStatut(statut);
            return (
              <DroppableColumn key={statut} statut={statut} count={col.length}>
                <SortableContext items={col.map((t) => t.id)} strategy={verticalListSortingStrategy}>
                  <div className="min-h-[120px] space-y-2 p-2">
                    {col.map((task) => (
                      <SortableTask key={task.id} task={task} onClick={() => setSelectedTask(task)} />
                    ))}
                    {col.length === 0 && (
                      <p className="py-6 text-center text-xs text-muted-foreground">Glisser ici</p>
                    )}
                  </div>
                </SortableContext>
              </DroppableColumn>
            );
          })}
        </div>
        <DragOverlay>{activeTask ? <TaskCardPreview task={activeTask} /> : null}</DragOverlay>
      </DndContext>

      {selectedTask && (
        <TaskSheet
          task={selectedTask}
          missionId={missionId}
          onClose={() => setSelectedTask(null)}
          onUpdated={(updated) => {
            setTasks((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
            setSelectedTask(updated);
          }}
        />
      )}
    </div>
  );
}
