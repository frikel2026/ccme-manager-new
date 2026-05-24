"use client";

import { usePathname } from "next/navigation";
import { useMemo } from "react";
import { AdminBreadcrumb, type BreadcrumbItemDef } from "./AdminBreadcrumb";
import { allSidebarItems } from "@/lib/navigation/navigation.config";

export function AdminBreadcrumbTrail() {
  const pathname = usePathname();

  const items = useMemo(() => {
    const crumbs: BreadcrumbItemDef[] = [{ label: "Admin", href: "/admin/dashboard" }];

    const sorted = [...allSidebarItems].sort((a, b) => b.href.length - a.href.length);
    const match = sorted.find(
      (item) =>
        pathname === item.href ||
        (item.href !== "/admin/dashboard" && pathname.startsWith(`${item.href}/`))
    );

    if (match) {
      crumbs.push({ label: match.label, href: match.href });
    }

    const segments = pathname.replace("/admin/", "").split("/").filter(Boolean);
    if (segments.length > 1 && match && pathname !== match.href) {
      const tail = segments[segments.length - 1];
      if (tail !== "dashboard" && !match.href.endsWith(tail)) {
        crumbs.push({
          label: tail.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()),
        });
      }
    }

    return crumbs;
  }, [pathname]);

  if (pathname === "/admin/login") return null;

  return (
    <div className="border-b border-[var(--ccme-border)] bg-white/80 px-6 py-2.5 backdrop-blur-sm">
      <AdminBreadcrumb items={items} />
    </div>
  );
}
