import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type Props = {
  children: ReactNode;
  className?: string;
};

export function BillingPageContainer({ children, className }: Props) {
  return (
    <div className={cn("mx-auto w-full max-w-[var(--content-max-width)] space-y-6", className)}>
      {children}
    </div>
  );
}
