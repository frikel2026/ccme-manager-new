"use client";

import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/utils";

type Variant = "primary" | "secondary" | "ghost" | "danger" | "gold";

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  size?: "sm" | "md" | "lg";
  loading?: boolean;
  children: ReactNode;
};

const variants: Record<Variant, string> = {
  primary:
    "bg-[var(--billing-navy)] text-white shadow-[var(--billing-shadow-sm)] hover:bg-[var(--billing-navy-soft)] hover:shadow-[var(--billing-shadow-md)] active:scale-[0.98]",
  secondary:
    "border border-[var(--billing-border)] bg-[var(--billing-card)] text-[var(--billing-text)] shadow-sm hover:border-[var(--billing-navy)]/18 hover:bg-[var(--billing-hover)] hover:shadow-md active:scale-[0.98]",
  ghost:
    "text-[var(--billing-text-muted)] hover:bg-[var(--billing-hover)] hover:text-[var(--billing-text)] active:scale-[0.98]",
  danger: "bg-red-50 text-red-700 border border-red-100 hover:bg-red-100 hover:shadow-sm active:scale-[0.98]",
  gold:
    "bg-[var(--billing-gold-muted)] text-[var(--billing-navy)] border border-[var(--billing-gold)]/30 hover:shadow-[var(--billing-shadow-sm)] active:scale-[0.98]",
};

const sizes = {
  sm: "h-8 px-3 text-[11px]",
  md: "h-9 px-4 text-[12px]",
  lg: "h-10 px-5 text-[13px]",
};

export function BillingButton({
  variant = "primary",
  size = "md",
  loading,
  className,
  children,
  disabled,
  ...props
}: Props) {
  return (
    <button
      type="button"
      disabled={disabled || loading}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-[var(--billing-radius)] font-semibold transition-all duration-200",
        "disabled:pointer-events-none disabled:opacity-50",
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    >
      {loading && (
        <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" />
      )}
      {children}
    </button>
  );
}
