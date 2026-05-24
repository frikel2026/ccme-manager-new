import type { ReactNode } from "react";

type KpiCardProps = {
  label: string;
  value: string | number;
  sub?: string;
  accent?: string;
  icon?: ReactNode;
  trend?: { value: number; label: string };
};

export function KpiCard({ label, value, sub, accent = "bg-slate-100 text-slate-800", icon, trend }: KpiCardProps) {
  return (
    <div className="group relative overflow-hidden rounded-xl border border-[var(--ccme-border)] bg-white p-5 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-[var(--ccme-muted)]">{label}</p>
          <p className="mt-2 text-2xl font-bold tabular-nums text-[var(--ccme-primary)]">{value}</p>
          {sub && <p className="mt-1 text-xs text-[var(--ccme-muted)]">{sub}</p>}
          {trend && (
            <p className={`mt-2 text-xs font-medium ${trend.value >= 0 ? "text-emerald-600" : "text-red-600"}`}>
              {trend.value >= 0 ? "+" : ""}
              {trend.value}% {trend.label}
            </p>
          )}
        </div>
        {icon && (
          <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-sm font-semibold ${accent}`}>
            {icon}
          </span>
        )}
      </div>
      <div className="absolute inset-x-0 bottom-0 h-0.5 scale-x-0 bg-[var(--ccme-accent)] transition-transform duration-300 group-hover:scale-x-100" />
    </div>
  );
}
