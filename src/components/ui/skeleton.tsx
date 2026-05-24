"use client";

export function Skeleton({ className = "" }: { className?: string }) {
  return <div className={`animate-pulse rounded-md bg-[#1e2d42] ${className}`} />;
}

export function KpiSkeleton() {
  return (
    <div className="rounded-xl border border-[#1e2d42] bg-[#111b2e] p-4">
      <Skeleton className="h-3 w-24" />
      <Skeleton className="mt-3 h-8 w-16" />
    </div>
  );
}
