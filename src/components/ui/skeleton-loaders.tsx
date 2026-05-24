// src/components/ui/skeleton-loaders.tsx
// Skeletons premium pour chaque type de page CCME

import type { CSSProperties } from "react";
import { cn } from "@/lib/utils";

// ─── Skeleton de base ────────────────────────────────────────────────────────
export function Skeleton({
  className,
  style,
}: {
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <div
      className={cn("animate-pulse rounded-md bg-muted", className)}
      style={style}
    />
  );
}

// ─── Skeleton page header ────────────────────────────────────────────────────
export function PageHeaderSkeleton() {
  return (
    <div className="bg-card border border-border rounded-xl p-6 mb-6">
      <div className="flex items-start justify-between">
        <div className="space-y-2">
          <Skeleton className="h-8 w-52" />
          <Skeleton className="h-4 w-80" />
        </div>
        <Skeleton className="h-9 w-9 rounded-full" />
      </div>
    </div>
  );
}

// ─── Skeleton KPI row (4 cartes stat) ────────────────────────────────────────
export function KpiRowSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className={`grid grid-cols-2 lg:grid-cols-${count} gap-3 mb-6`}>
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="bg-card border border-border rounded-xl p-4 space-y-2"
        >
          <Skeleton className="h-3 w-20" />
          <Skeleton className="h-7 w-16" />
          <Skeleton className="h-3 w-24" />
        </div>
      ))}
    </div>
  );
}

// ─── Skeleton tableau ────────────────────────────────────────────────────────
export function TableSkeleton({
  rows = 6,
  columns = 5,
}: {
  rows?: number;
  columns?: number;
}) {
  return (
    <div className="bg-card border border-border rounded-xl overflow-hidden">
      {/* Header */}
      <div className="border-b border-border bg-muted/60 p-3 flex gap-4">
        {Array.from({ length: columns }).map((_, i) => (
          <Skeleton
            key={i}
            className="h-3 flex-1"
            style={{ maxWidth: i === 0 ? 200 : undefined }}
          />
        ))}
      </div>
      {/* Rows */}
      {Array.from({ length: rows }).map((_, rowIdx) => (
        <div
          key={rowIdx}
          className="flex gap-4 p-4 border-b border-border last:border-0"
        >
          {Array.from({ length: columns }).map((_, colIdx) => (
            <Skeleton
              key={colIdx}
              className="h-4 flex-1"
              style={{
                opacity: 1 - rowIdx * 0.1,
                maxWidth: colIdx === 0 ? 200 : undefined,
              }}
            />
          ))}
        </div>
      ))}
    </div>
  );
}

// ─── Skeleton kanban ─────────────────────────────────────────────────────────
export function KanbanSkeleton({ columns = 4 }: { columns?: number }) {
  const cardCounts = [3, 2, 4, 1];
  return (
    <div className="flex gap-4 overflow-x-auto pb-4">
      {Array.from({ length: columns }).map((_, colIdx) => (
        <div key={colIdx} className="flex-shrink-0 w-72 space-y-3">
          {/* Column header */}
          <div className="flex items-center justify-between mb-3">
            <Skeleton className="h-4 w-28" />
            <Skeleton className="h-5 w-5 rounded-full" />
          </div>
          {/* Cards */}
          {Array.from({ length: cardCounts[colIdx] || 2 }).map((_, cardIdx) => (
            <div
              key={cardIdx}
              className="bg-card border border-border rounded-xl p-4 space-y-3"
            >
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-3 w-1/2" />
              <div className="flex gap-2">
                <Skeleton className="h-5 w-16 rounded-full" />
                <Skeleton className="h-5 w-12 rounded-full" />
              </div>
              <div className="flex items-center justify-between">
                <Skeleton className="h-3 w-20" />
                <Skeleton className="h-6 w-6 rounded-full" />
              </div>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

// ─── Skeleton liste clients ───────────────────────────────────────────────────
export function ClientsGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="bg-card border border-border rounded-xl p-4 space-y-3"
        >
          <div className="flex items-center gap-3">
            <Skeleton className="h-10 w-10 rounded-xl flex-shrink-0" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-3 w-1/2" />
            </div>
            <Skeleton className="h-6 w-20 rounded-full" />
          </div>
          <Skeleton className="h-3 w-full" />
          <div className="flex items-center justify-between pt-1">
            <Skeleton className="h-8 w-28 rounded-lg" />
            <div className="flex gap-2">
              {[1, 2, 3].map((j) => (
                <Skeleton key={j} className="h-7 w-7 rounded-lg" />
              ))}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

// ─── Skeleton dashboard (page accueil) ───────────────────────────────────────
export function DashboardSkeleton() {
  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <PageHeaderSkeleton />
      {/* Alert banner */}
      <Skeleton className="h-12 w-full rounded-xl" />
      {/* KPI row */}
      <KpiRowSkeleton count={6} />
      {/* Second row de badges */}
      <div className="flex gap-3 flex-wrap">
        {[1, 2, 3, 4, 5, 6, 7].map((i) => (
          <Skeleton key={i} className="h-7 w-24 rounded-full" />
        ))}
      </div>
      {/* Charts */}
      <div className="grid grid-cols-3 gap-4">
        <Skeleton className="col-span-2 h-72 rounded-xl" />
        <Skeleton className="h-72 rounded-xl" />
      </div>
      {/* Bottom section */}
      <Skeleton className="h-48 rounded-xl" />
    </div>
  );
}

// ─── Skeleton productivity ────────────────────────────────────────────────────
export function ProductivitySkeleton() {
  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <PageHeaderSkeleton />
      {/* Tabs */}
      <div className="flex gap-2">
        {[1, 2, 3, 4, 5].map((i) => (
          <Skeleton key={i} className="h-9 w-36 rounded-lg" />
        ))}
      </div>
      <KpiRowSkeleton count={8} />
      {/* Charts */}
      <div className="grid grid-cols-2 gap-4">
        <Skeleton className="h-64 rounded-xl" />
        <Skeleton className="h-64 rounded-xl" />
      </div>
      <TableSkeleton rows={4} columns={7} />
    </div>
  );
}
