"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { RH_TABS } from "@/lib/hr/constants";

export function HrModuleNav() {
  const pathname = usePathname();

  return (
    <nav className="mb-6 flex gap-2 overflow-x-auto border-b border-[var(--ccme-border)] pb-4">
      {RH_TABS.map((tab) => {
        const active =
          pathname === tab.href ||
          (tab.href !== "/admin/paie" && pathname.startsWith(`${tab.href}/`));
        return (
          <Link
            key={tab.href}
            href={tab.href}
            className={`whitespace-nowrap rounded-full px-4 py-2 text-sm font-medium transition-colors ${
              active
                ? "bg-[var(--ccme-primary)] text-white"
                : "text-[var(--ccme-muted)] hover:bg-[var(--ccme-surface)] hover:text-[var(--ccme-primary)]"
            }`}
          >
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}
