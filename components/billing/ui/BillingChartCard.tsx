"use client";

import { motion } from "framer-motion";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type Props = {
  title: string;
  subtitle?: string;
  children: ReactNode;
  action?: ReactNode;
  className?: string;
  height?: string;
  delay?: number;
};

export function BillingChartCard({
  title,
  subtitle,
  children,
  action,
  className,
  height = "h-[280px]",
  delay = 0,
}: Props) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, delay, ease: [0.4, 0, 0.2, 1] }}
      className={cn(
        "group relative overflow-hidden rounded-[var(--billing-radius-lg)] border border-[var(--billing-border)]",
        "bg-[var(--billing-gradient-card)] p-5 shadow-[var(--billing-shadow-sm)]",
        "transition-all duration-300 hover:shadow-[var(--billing-shadow-md)]",
        className
      )}
    >
      <div className="billing-accent-line absolute left-5 top-0 w-16 opacity-90" />
      <div className="pointer-events-none absolute inset-0 bg-[var(--billing-gradient-accent)] opacity-25" />
      <div className="relative">
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <h3 className="text-[15px] font-semibold tracking-tight text-[var(--billing-text)]">{title}</h3>
            {subtitle && (
              <p className="mt-1 text-[12px] leading-snug text-[var(--billing-text-muted)]">{subtitle}</p>
            )}
          </div>
          {action}
        </div>
        <div className={cn("w-full transition-opacity duration-300 group-hover:opacity-100", height)}>
          {children}
        </div>
      </div>
    </motion.div>
  );
}
