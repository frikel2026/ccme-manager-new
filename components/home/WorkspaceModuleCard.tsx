import Link from "next/link";
import type { WorkspaceModule } from "@/lib/home/workspace-modules";

const accentRing: Record<NonNullable<WorkspaceModule["accent"]>, string> = {
  gold: "bg-[var(--ccme-accent-muted)] text-[var(--ccme-accent)]",
  teal: "bg-teal-500/10 text-[var(--ccme-teal)]",
  navy: "bg-[var(--ccme-primary)]/8 text-[var(--ccme-primary)]",
};

export function WorkspaceModuleCard({ module }: { module: WorkspaceModule }) {
  const Icon = module.icon;
  const ring = accentRing[module.accent ?? "navy"];

  return (
    <Link
      href={module.href}
      className="group relative flex flex-col rounded-[var(--radius-lg)] border border-[var(--ccme-border)] bg-white p-5 shadow-[var(--shadow-card)] transition-all duration-200 hover:border-[var(--ccme-accent)]/25 hover:shadow-[var(--shadow-card-hover)] hover:-translate-y-0.5"
    >
      <div className={`mb-4 inline-flex h-10 w-10 items-center justify-center rounded-[var(--radius-md)] ${ring}`}>
        <Icon className="h-5 w-5" strokeWidth={1.75} />
      </div>
      <h3 className="text-[14px] font-semibold tracking-tight text-[var(--ccme-primary)] group-hover:text-[var(--ccme-accent)]">
        {module.title}
      </h3>
      <p className="mt-2 flex-1 text-[12.5px] leading-relaxed text-[var(--ccme-muted)]">
        {module.description}
      </p>
      <span className="mt-4 text-[11px] font-semibold uppercase tracking-wide text-[var(--ccme-accent)] opacity-0 transition-opacity group-hover:opacity-100">
        Ouvrir le module →
      </span>
    </Link>
  );
}
