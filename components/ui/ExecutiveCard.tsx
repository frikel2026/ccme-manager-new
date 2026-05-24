import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type ExecutiveCardProps = {
  label: string;
  value: string | number;
  sub?: string;
  trend?: { value: number; label: string };
  icon?: ReactNode;
  className?: string;
};

export function ExecutiveCard({ label, value, sub, trend, icon, className }: ExecutiveCardProps) {
  return (
    <div
      className={cn(
        "group relative overflow-hidden rounded-[var(--radius-lg)] bg-[var(--ccme-surface-elevated)] p-6 transition-all duration-300",
        "border border-[var(--ccme-border)] shadow-[var(--shadow-card)] hover:shadow-[var(--shadow-executive)] hover:border-[var(--ccme-border-strong)]",
        className
      )}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--ccme-muted-light)]">
            {label}
          </p>
          <p className="mt-2.5 text-[26px] font-semibold tracking-tight text-[var(--ccme-primary)] tabular-nums leading-none">
            {value}
          </p>
          {sub && <p className="mt-2 text-[12px] text-[var(--ccme-muted)]">{sub}</p>}
          {trend && (
            <div className="mt-3 flex items-center gap-1.5">
              <span
                className={cn(
                  "inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold",
                  trend.value >= 0 ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700"
                )}
              >
                {trend.value >= 0 ? "↑" : "↓"} {Math.abs(trend.value)}%
              </span>
              <span className="text-[10px] text-[var(--ccme-muted-light)]">{trend.label}</span>
            </div>
          )}
        </div>
        {icon && (
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--ccme-accent-muted)] text-[var(--ccme-accent)] ring-1 ring-[var(--ccme-accent)]/10">
            {icon}
          </div>
        )}
      </div>
      <div className="absolute inset-x-0 bottom-0 h-[2px] bg-gradient-to-r from-transparent via-[var(--ccme-accent)]/30 to-transparent opacity-0 transition-opacity group-hover:opacity-100" />
    </div>
  );
}
