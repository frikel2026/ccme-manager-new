"use client";

import { motion } from "framer-motion";
import type { ReactNode } from "react";
import Link from "next/link";
import { FileSearch, Sparkles, type LucideIcon } from "lucide-react";
import { BillingButton } from "./BillingButton";

export type EmptyAction = {
  label: string;
  onClick?: () => void;
  href?: string;
  variant?: "primary" | "secondary" | "ghost";
};

type Props = {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  secondaryActions?: EmptyAction[];
  tips?: string[];
  icon?: LucideIcon;
  customIcon?: ReactNode;
};

export function BillingEmptyState({
  title,
  description,
  actionLabel,
  onAction,
  secondaryActions = [],
  tips = [],
  icon: Icon = FileSearch,
  customIcon,
}: Props) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.4 }}
      className="relative overflow-hidden rounded-[var(--billing-radius-lg)] border border-dashed border-[var(--billing-border)] bg-[var(--billing-gradient-card)] px-8 py-14 text-center shadow-[var(--billing-shadow-sm)]"
    >
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(184,149,108,0.12),transparent_55%)]" />
      <div className="pointer-events-none absolute -left-8 top-1/2 h-32 w-32 rounded-full bg-[var(--billing-navy)]/5 blur-2xl" />
      <div className="pointer-events-none absolute -right-8 top-1/4 h-28 w-28 rounded-full bg-[var(--billing-gold)]/10 blur-2xl" />

      <div className="relative mx-auto flex h-[72px] w-[72px] items-center justify-center">
        <span className="absolute inset-0 animate-ping rounded-2xl bg-[var(--billing-gold-muted)] opacity-30" style={{ animationDuration: "3s" }} />
        <div className="relative flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-[var(--billing-gold-muted)] to-white shadow-[var(--billing-shadow-md)] ring-1 ring-[var(--billing-gold)]/25">
          {customIcon ?? <Icon className="h-8 w-8 text-[var(--billing-gold)]" strokeWidth={1.25} />}
        </div>
        <Sparkles className="absolute -right-1 -top-1 h-4 w-4 text-[var(--billing-gold)] opacity-80" />
      </div>

      <h3 className="relative mt-6 text-[17px] font-semibold tracking-tight text-[var(--billing-text)]">{title}</h3>
      <p className="relative mx-auto mt-2 max-w-md text-[13px] leading-relaxed text-[var(--billing-text-muted)]">
        {description}
      </p>

      {tips.length > 0 && (
        <ul className="relative mx-auto mt-6 max-w-sm space-y-2 text-left text-[12px] text-[var(--billing-text-muted)]">
          {tips.map((tip) => (
            <li key={tip} className="flex items-start gap-2 rounded-lg bg-[var(--billing-hover)] px-3 py-2">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--billing-gold)]" />
              {tip}
            </li>
          ))}
        </ul>
      )}

      <div className="relative mt-8 flex flex-wrap items-center justify-center gap-2">
        {actionLabel && onAction && <BillingButton onClick={onAction}>{actionLabel}</BillingButton>}
        {secondaryActions.map((a) =>
          a.href ? (
            <Link key={a.label} href={a.href}>
              <BillingButton variant={a.variant ?? "secondary"}>{a.label}</BillingButton>
            </Link>
          ) : (
            <BillingButton key={a.label} variant={a.variant ?? "secondary"} onClick={a.onClick}>
              {a.label}
            </BillingButton>
          )
        )}
      </div>
    </motion.div>
  );
}
