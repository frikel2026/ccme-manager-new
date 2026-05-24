"use client";

import { motion, type HTMLMotionProps } from "framer-motion";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type Props = {
  children: ReactNode;
  className?: string;
  interactive?: boolean;
  padding?: "none" | "sm" | "md" | "lg";
  accent?: boolean;
  animate?: boolean;
} & Omit<HTMLMotionProps<"div">, "children">;

const paddingMap = {
  none: "",
  sm: "p-4",
  md: "p-5",
  lg: "p-6",
};

export function BillingCard({
  children,
  className,
  interactive = false,
  padding = "md",
  accent = false,
  animate = false,
  ...motionProps
}: Props) {
  const body = (
    <>
      {accent && <div className="billing-accent-line mb-4 w-12" />}
      {children}
    </>
  );

  const classes = cn(
    "billing-card-elevated relative overflow-hidden",
    interactive && "billing-card-interactive cursor-default",
    paddingMap[padding],
    className
  );

  if (animate) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: [0.4, 0, 0.2, 1] }}
        className={classes}
        {...motionProps}
      >
        <div className="pointer-events-none absolute inset-0 bg-[var(--billing-gradient-accent)] opacity-40" />
        <div className="relative">{body}</div>
      </motion.div>
    );
  }

  return (
    <div className={classes}>
      <div className="pointer-events-none absolute inset-0 bg-[var(--billing-gradient-accent)] opacity-30" />
      <div className="relative">{body}</div>
    </div>
  );
}
