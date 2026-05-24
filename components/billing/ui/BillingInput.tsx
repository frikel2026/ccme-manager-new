"use client";

import { forwardRef, type InputHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

type Props = InputHTMLAttributes<HTMLInputElement> & {
  label?: string;
  hint?: string;
  error?: string;
};

export const BillingInput = forwardRef<HTMLInputElement, Props>(function BillingInput(
  { label, hint, error, className, id, ...props },
  ref
) {
  const inputId = id ?? label?.replace(/\s/g, "-").toLowerCase();
  return (
    <label className="block">
      {label && (
        <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--billing-text-muted)]">
          {label}
        </span>
      )}
      <input
        ref={ref}
        id={inputId}
        className={cn(
          "mt-1.5 h-10 w-full rounded-[var(--billing-radius)] border bg-[var(--billing-card)] px-3 text-[13px] text-[var(--billing-text)] shadow-sm transition-all duration-200",
          "placeholder:text-[var(--billing-text-muted)]/55",
          "focus:border-[var(--billing-navy)]/35 focus:outline-none focus:ring-2 focus:ring-[var(--billing-navy)]/10 focus:shadow-[var(--billing-shadow-sm)]",
          error ? "border-red-300" : "border-[var(--billing-border)]",
          className
        )}
        {...props}
      />
      {error && <p className="mt-1 text-[11px] text-red-600">{error}</p>}
      {hint && !error && <p className="mt-1 text-[11px] text-[var(--billing-text-muted)]">{hint}</p>}
    </label>
  );
});
