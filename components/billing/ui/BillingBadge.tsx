import { cn } from "@/lib/utils";

type Tone = "neutral" | "success" | "warning" | "danger" | "info" | "gold";

type Props = {
  children: React.ReactNode;
  tone?: Tone;
  className?: string;
};

const tones: Record<Tone, string> = {
  neutral: "bg-slate-100 text-slate-700 ring-slate-200/60",
  success: "bg-emerald-50 text-emerald-800 ring-emerald-200/60",
  warning: "bg-amber-50 text-amber-800 ring-amber-200/60",
  danger: "bg-red-50 text-red-800 ring-red-200/60",
  info: "bg-sky-50 text-sky-800 ring-sky-200/60",
  gold: "bg-[var(--billing-gold-muted)] text-[var(--billing-navy)] ring-[var(--billing-gold)]/25",
};

export function BillingBadge({ children, tone = "neutral", className }: Props) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-semibold tracking-wide ring-1 ring-inset shadow-sm transition-shadow hover:shadow",
        tones[tone],
        className
      )}
    >
      {children}
    </span>
  );
}
