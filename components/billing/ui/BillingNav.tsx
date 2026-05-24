"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { BILLING_NAV } from "@/lib/billing/constants";
import { cn } from "@/lib/utils";

export function BillingNav() {
  const pathname = usePathname();

  return (
    <div className="sticky top-[var(--topbar-height)] z-20 -mx-1 mb-6 border-b border-[var(--billing-border)] bg-[var(--billing-bg)]/92 px-1 pb-0 shadow-[var(--billing-shadow-sm)] backdrop-blur-xl">
      <nav className="flex gap-1 overflow-x-auto executive-scroll py-2">
        {BILLING_NAV.map((item) => {
          const active =
            pathname === item.href ||
            (item.href !== "/admin/facturation" && pathname.startsWith(item.href));
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "relative flex shrink-0 items-center gap-2 rounded-full px-3.5 py-2 text-[12px] font-medium transition-colors duration-200",
                active
                  ? "text-white"
                  : "text-[var(--billing-text-muted)] hover:bg-[var(--billing-card)] hover:text-[var(--billing-text)]"
              )}
            >
              {active && (
                <motion.span
                  layoutId="billing-nav-pill"
                  className="absolute inset-0 rounded-full bg-[var(--billing-navy)] shadow-[var(--billing-shadow-md)]"
                  transition={{ type: "spring", stiffness: 420, damping: 34 }}
                />
              )}
              <Icon className="relative z-10 h-3.5 w-3.5" strokeWidth={active ? 2 : 1.5} />
              <span className="relative z-10 hidden sm:inline">{item.label}</span>
              <span className="relative z-10 sm:hidden">{item.shortLabel ?? item.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
