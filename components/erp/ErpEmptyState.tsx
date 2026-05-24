"use client";

import { motion } from "framer-motion";
import type { ReactNode } from "react";
import Link from "next/link";
import { Inbox, Sparkles, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export type ErpEmptyAction = {
  label: string;
  href?: string;
  onClick?: () => void;
  variant?: "primary" | "secondary";
};

type Props = {
  title: string;
  description: string;
  icon?: LucideIcon;
  tips?: string[];
  actions?: ErpEmptyAction[];
  className?: string;
  children?: ReactNode;
};

export function ErpEmptyState({
  title,
  description,
  icon: Icon = Inbox,
  tips = [],
  actions = [],
  className,
  children,
}: Props) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.99 }}
      animate={{ opacity: 1, scale: 1 }}
      className={cn(
        "relative overflow-hidden rounded-[var(--radius-lg)] border border-dashed border-[var(--ccme-border-strong)]",
        "bg-gradient-to-br from-[var(--ccme-surface-elevated)] to-[var(--ccme-surface)] px-8 py-16 text-center",
        className
      )}
    >
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(184,149,108,0.06),transparent_60%)]" />
      <div className="relative mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[var(--ccme-accent-muted)] ring-1 ring-[var(--ccme-accent)]/15">
        <Icon className="h-7 w-7 text-[var(--ccme-accent)]" strokeWidth={1.25} />
        <Sparkles className="absolute -right-1 -top-1 h-3.5 w-3.5 text-[var(--ccme-accent)]/60" />
      </div>
      <h3 className="relative mt-6 text-[17px] font-semibold text-[var(--ccme-primary)]">{title}</h3>
      <p className="relative mx-auto mt-2.5 max-w-md text-[13px] leading-relaxed text-[var(--ccme-muted)]">
        {description}
      </p>
      {tips.length > 0 && (
        <ul className="relative mx-auto mt-6 max-w-sm space-y-2 text-left text-[12px] text-[var(--ccme-muted)]">
          {tips.map((tip) => (
            <li key={tip} className="flex gap-2 rounded-lg bg-[var(--ccme-surface)] px-3 py-2">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--ccme-accent)]" />
              {tip}
            </li>
          ))}
        </ul>
      )}
      {children}
      {actions.length > 0 && (
        <div className="relative mt-8 flex flex-wrap justify-center gap-2">
          {actions.map((a) =>
            a.href ? (
              <Link
                key={a.label}
                href={a.href}
                className={cn(
                  "inline-flex h-9 items-center rounded-[var(--radius-md)] px-4 text-[12px] font-semibold transition",
                  a.variant === "secondary"
                    ? "border border-[var(--ccme-border)] bg-white text-[var(--ccme-primary)] hover:shadow-sm"
                    : "bg-[var(--ccme-primary)] text-white shadow-sm hover:bg-[var(--ccme-primary-light)]"
                )}
              >
                {a.label}
              </Link>
            ) : (
              <button
                key={a.label}
                type="button"
                onClick={a.onClick}
                className="inline-flex h-9 items-center rounded-[var(--radius-md)] bg-[var(--ccme-primary)] px-4 text-[12px] font-semibold text-white"
              >
                {a.label}
              </button>
            )
          )}
        </div>
      )}
    </motion.div>
  );
}
