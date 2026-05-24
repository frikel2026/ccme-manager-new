import { cn } from "@/lib/utils";

export function BillingSkeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "animate-pulse rounded-lg bg-gradient-to-r from-[var(--billing-border)]/50 via-[var(--billing-border)]/30 to-[var(--billing-border)]/50",
        className
      )}
    />
  );
}

export function BillingTableSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="space-y-2 rounded-[var(--billing-radius)] border border-[var(--billing-border)] bg-[var(--billing-card)] p-4">
      <BillingSkeleton className="h-8 w-full" />
      {Array.from({ length: rows }).map((_, i) => (
        <BillingSkeleton key={i} className="h-12 w-full" />
      ))}
    </div>
  );
}

export function BillingKpiSkeleton({ count = 5 }: { count?: number }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
      {Array.from({ length: count }).map((_, i) => (
        <BillingSkeleton key={i} className="h-[120px]" />
      ))}
    </div>
  );
}
