import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type Props = {
  title: string;
  description?: string;
  actions?: ReactNode;
  badge?: { label: string; tone?: "live" | "beta" | "soon" };
  className?: string;
};

const badgeStyles = {
  live: "bg-emerald-50 text-emerald-800 ring-emerald-200/80",
  beta: "bg-sky-50 text-sky-800 ring-sky-200/80",
  soon: "bg-amber-50 text-amber-800 ring-amber-200/80",
};

// Server Component — the previous version imported framer-motion just for a
// 0.35s entry animation. Replaced by a CSS keyframe (`ccme-fade-in-up-sm`).
export function ErpPageHeader({ title, description, actions, badge, className }: Props) {
  return (
    <div
      className={cn(
        "ccme-fade-in-up-sm mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between",
        className
      )}
    >
      <div className="min-w-0">
        <div className="mb-3 h-[3px] w-12 rounded-full bg-gradient-to-r from-[var(--ccme-primary)] to-[var(--ccme-accent)]" />
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-[22px] font-semibold tracking-tight text-[var(--ccme-primary)]">{title}</h2>
          {badge && (
            <span
              className={cn(
                "rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide ring-1 ring-inset",
                badgeStyles[badge.tone ?? "live"]
              )}
            >
              {badge.label}
            </span>
          )}
        </div>
        {description && (
          <p className="mt-1.5 max-w-2xl text-[13px] leading-relaxed text-[var(--ccme-muted)]">{description}</p>
        )}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap gap-2">{actions}</div>}
    </div>
  );
}
