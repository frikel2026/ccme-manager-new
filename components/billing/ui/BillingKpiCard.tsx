"use client";

import { motion } from "framer-motion";
import type { LucideIcon } from "lucide-react";
import { Area, AreaChart, Line, LineChart, ResponsiveContainer } from "recharts";
import { TrendingDown, TrendingUp } from "lucide-react";
import { cn } from "@/lib/utils";
import { AnimatedNumber } from "./AnimatedNumber";

export type KpiVariant = "default" | "revenue" | "success" | "warning" | "danger" | "info";

type Props = {
  label: string;
  value: number;
  format?: (n: number) => string;
  prefix?: string;
  suffix?: string;
  trend?: number;
  trendLabel?: string;
  icon: LucideIcon;
  sparkline?: { v: number }[];
  variant?: KpiVariant;
  className?: string;
  index?: number;
};

const variantStyles: Record<
  KpiVariant,
  { iconBg: string; iconText: string; indicator: string; spark: string }
> = {
  default: {
    iconBg: "bg-gradient-to-br from-[var(--billing-gold-muted)] to-white ring-1 ring-[var(--billing-gold)]/20",
    iconText: "text-[var(--billing-gold)]",
    indicator: "bg-[var(--billing-gold)]",
    spark: "var(--billing-gold)",
  },
  revenue: {
    iconBg: "bg-gradient-to-br from-[#0c1a2e]/12 to-[#152a45]/5 ring-1 ring-[var(--billing-navy)]/15",
    iconText: "text-[var(--billing-navy)]",
    indicator: "bg-[var(--billing-navy)]",
    spark: "var(--billing-navy)",
  },
  success: {
    iconBg: "bg-gradient-to-br from-emerald-50 to-white ring-1 ring-emerald-200/80",
    iconText: "text-emerald-700",
    indicator: "bg-emerald-500",
    spark: "#059669",
  },
  warning: {
    iconBg: "bg-gradient-to-br from-amber-50 to-white ring-1 ring-amber-200/80",
    iconText: "text-amber-700",
    indicator: "bg-amber-500",
    spark: "#d97706",
  },
  danger: {
    iconBg: "bg-gradient-to-br from-red-50 to-white ring-1 ring-red-200/80",
    iconText: "text-red-700",
    indicator: "bg-red-500",
    spark: "#dc2626",
  },
  info: {
    iconBg: "bg-gradient-to-br from-sky-50 to-white ring-1 ring-sky-200/80",
    iconText: "text-sky-700",
    indicator: "bg-sky-500",
    spark: "#0284c7",
  },
};

export function BillingKpiCard({
  label,
  value,
  format,
  prefix = "",
  suffix = "",
  trend,
  trendLabel = "vs mois préc.",
  icon: Icon,
  sparkline,
  variant = "default",
  className,
  index = 0,
}: Props) {
  const up = trend != null && trend >= 0;
  const styles = variantStyles[variant];
  const gradId = `kpi-spark-${variant}-${label.replace(/\s/g, "")}`;

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: index * 0.05, ease: [0.4, 0, 0.2, 1] }}
      className={cn(
        "group relative overflow-hidden rounded-[var(--billing-radius-lg)] border border-[var(--billing-border)]",
        "bg-[var(--billing-gradient-card)] p-4 shadow-[var(--billing-shadow-sm)]",
        "transition-all duration-300 hover:-translate-y-1 hover:border-[var(--billing-navy)]/14 hover:shadow-[var(--billing-shadow-hover)]",
        className
      )}
    >
      <div className={cn("absolute left-0 top-0 h-full w-1 rounded-r-full opacity-80", styles.indicator)} />
      <div className="pointer-events-none absolute -right-6 -top-6 h-24 w-24 rounded-full bg-[var(--billing-gradient-accent)] opacity-60 blur-2xl transition group-hover:opacity-90" />

      <div className="relative flex items-start justify-between gap-3 pl-2">
        <div className="min-w-0 flex-1">
          <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--billing-text-muted)]">
            {label}
          </p>
          <p className="mt-2.5 text-[24px] font-semibold leading-none tracking-tight text-[var(--billing-text)] tabular-nums">
            {prefix}
            <AnimatedNumber value={value} format={format} duration={720} />
            {suffix}
          </p>
          {trend != null && (
            <div
              className={cn(
                "mt-2.5 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold",
                up ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700"
              )}
            >
              {up ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
              {up ? "+" : ""}
              {trend}% <span className="font-normal opacity-80">{trendLabel}</span>
            </div>
          )}
        </div>
        <div
          className={cn(
            "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl shadow-sm transition duration-300 group-hover:scale-105 group-hover:shadow-md",
            styles.iconBg
          )}
        >
          <Icon className={cn("h-[19px] w-[19px]", styles.iconText)} strokeWidth={1.75} />
        </div>
      </div>

      {sparkline && sparkline.length > 1 && (
        <div className="relative mt-4 h-11 w-full pl-2 opacity-75 transition duration-300 group-hover:opacity-100">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={sparkline}>
              <defs>
                <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={styles.spark} stopOpacity={0.25} />
                  <stop offset="100%" stopColor={styles.spark} stopOpacity={0} />
                </linearGradient>
              </defs>
              <Area
                type="monotone"
                dataKey="v"
                stroke={styles.spark}
                fill={`url(#${gradId})`}
                strokeWidth={1.75}
                dot={false}
                isAnimationActive
                animationDuration={800}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
    </motion.div>
  );
}
