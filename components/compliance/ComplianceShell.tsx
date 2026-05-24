"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { COMPLIANCE_NAV, CATEGORY_LABELS } from "@/lib/compliance/constants";
import type { ComplianceCategory } from "@/lib/compliance/types";
import { cn } from "@/lib/utils";

export function ComplianceShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const category = searchParams.get("category") as ComplianceCategory | null;

  return (
    <div>
      <nav className="mb-6 flex flex-wrap gap-1.5 border-b border-[var(--ccme-border)] pb-3">
        {COMPLIANCE_NAV.map((item) => {
          const isList = item.href.includes("/liste");
          const active =
            pathname === item.href ||
            (item.href === "/admin/obligations" && pathname === "/admin/obligations") ||
            (isList && pathname.startsWith("/admin/obligations/liste") && item.href.includes(`category=${category}`) && category);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "rounded-[var(--radius-md)] px-3 py-1.5 text-[11px] font-semibold tracking-wide transition-all",
                active || (pathname.startsWith("/admin/obligations") && item.label === "Hub conformité" && pathname === "/admin/obligations")
                  ? "bg-[var(--ccme-primary)] text-white shadow-sm"
                  : "text-[var(--ccme-muted)] hover:bg-white hover:text-[var(--ccme-primary)]"
              )}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>
      {category && CATEGORY_LABELS[category] && (
        <p className="mb-4 text-[12px] text-[var(--ccme-muted)]">
          Filtre actif : <span className="font-semibold text-[var(--ccme-primary)]">{CATEGORY_LABELS[category]}</span>
        </p>
      )}
      {children}
    </div>
  );
}
