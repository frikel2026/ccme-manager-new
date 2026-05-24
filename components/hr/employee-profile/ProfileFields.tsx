"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function ProfileSection({
  title,
  children,
  className,
}: {
  title: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={cn(
        "rounded-xl border border-[var(--ccme-border)] bg-white p-4 shadow-sm sm:p-5",
        className
      )}
    >
      <h3 className="text-sm font-semibold uppercase tracking-wide text-[var(--ccme-muted)]">{title}</h3>
      <div className="mt-4">{children}</div>
    </section>
  );
}

export function FieldGrid({ children }: { children: ReactNode }) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {children}
    </div>
  );
}

type FieldProps = {
  label: string;
  name: string;
  value: string;
  onChange: (name: string, value: string) => void;
  type?: "text" | "email" | "tel" | "date" | "number" | "textarea" | "select" | "password";
  options?: { value: string; label: string }[];
  disabled?: boolean;
  dir?: "rtl" | "ltr";
  hint?: string;
};

export function ProfileField({
  label,
  name,
  value,
  onChange,
  type = "text",
  options,
  disabled,
  dir,
  hint,
}: FieldProps) {
  const base =
    "w-full rounded-lg border border-[var(--ccme-border)] bg-[var(--ccme-surface)] px-3 py-2 text-sm text-[var(--ccme-primary)] focus:border-[var(--ccme-accent)] focus:outline-none focus:ring-1 focus:ring-[var(--ccme-accent)] disabled:opacity-60";

  return (
    <label className="block text-sm">
      <span className="mb-1 block font-medium text-[var(--ccme-primary)]">{label}</span>
      {type === "textarea" ? (
        <textarea
          name={name}
          value={value}
          onChange={(e) => onChange(name, e.target.value)}
          disabled={disabled}
          dir={dir}
          rows={3}
          className={base}
        />
      ) : type === "select" && options ? (
        <select
          name={name}
          value={value}
          onChange={(e) => onChange(name, e.target.value)}
          disabled={disabled}
          className={base}
        >
          <option value="">—</option>
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      ) : (
        <input
          type={
            type === "number"
              ? "number"
              : type === "date"
                ? "date"
                : type === "email"
                  ? "email"
                  : type === "password"
                    ? "password"
                    : "text"
          }
          name={name}
          value={value}
          onChange={(e) => onChange(name, e.target.value)}
          disabled={disabled}
          dir={dir}
          className={base}
        />
      )}
      {hint && <span className="mt-1 block text-xs text-[var(--ccme-muted)]">{hint}</span>}
    </label>
  );
}

export function ProfileCheckbox({
  label,
  name,
  checked,
  onChange,
  disabled,
}: {
  label: string;
  name: string;
  checked: boolean;
  onChange: (name: string, checked: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <label className="flex items-center gap-2 text-sm">
      <input
        type="checkbox"
        name={name}
        checked={checked}
        onChange={(e) => onChange(name, e.target.checked)}
        disabled={disabled}
        className="h-4 w-4 rounded border-[var(--ccme-border)]"
      />
      <span className="text-[var(--ccme-primary)]">{label}</span>
    </label>
  );
}
