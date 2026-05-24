import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type PortalPageProps = {
  title: string;
  description?: string;
  children?: ReactNode;
  actions?: ReactNode;
  /** Hide page header when topbar already shows title */
  hideHeader?: boolean;
  className?: string;
};

export function PortalPage({
  title,
  description,
  children,
  actions,
  hideHeader = true,
  className,
}: PortalPageProps) {
  return (
    <div className={cn("ccme-fade-in-up px-5 py-6 lg:px-8 lg:py-8", className)}>
      {!hideHeader && (
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div className="mb-3 h-[3px] w-10 rounded-full bg-gradient-to-r from-[var(--ccme-primary)] to-[var(--ccme-accent)]" />
            <h2 className="text-[22px] font-semibold tracking-tight text-[var(--ccme-primary)]">{title}</h2>
            {description && (
              <p className="mt-2 max-w-2xl text-[13px] leading-relaxed text-[var(--ccme-muted)]">
                {description}
              </p>
            )}
          </div>
          {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
        </div>
      )}

      {hideHeader && description && (
        <p className="mb-6 max-w-3xl text-[13px] leading-relaxed text-[var(--ccme-muted)]">
          {description}
        </p>
      )}

      {children}
    </div>
  );
}
