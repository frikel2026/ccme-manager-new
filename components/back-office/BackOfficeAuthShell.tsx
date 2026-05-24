import type { ReactNode } from "react";

export const backOfficeInputClassName =
  "mt-1 w-full rounded-lg border border-[var(--ccme-border)] px-3 py-2 text-sm";

type Props = {
  children: ReactNode;
};

export function BackOfficeAuthShell({ children }: Props) {
  return (
    <div className="flex min-h-[80vh] items-center justify-center bg-[var(--ccme-surface)] p-6">
      {children}
    </div>
  );
}
