import type { ReactNode } from "react";
import { Users } from "lucide-react";

type Props = {
  title: string;
  description: string;
  action?: ReactNode;
};

export function HrEmptyState({ title, description, action }: Props) {
  return (
    <div className="rounded-xl border border-dashed border-[var(--ccme-border-strong)] bg-[var(--ccme-surface)]/40 px-8 py-14 text-center">
      <Users className="mx-auto h-10 w-10 text-[var(--ccme-muted-light)]" strokeWidth={1.5} />
      <h3 className="mt-4 text-[15px] font-semibold text-[var(--ccme-primary)]">{title}</h3>
      <p className="mx-auto mt-2 max-w-md text-[13px] text-[var(--ccme-muted)]">{description}</p>
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}
