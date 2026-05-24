"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronRight, Pin, PinOff } from "lucide-react";
import type { SidebarNavItem } from "@/lib/navigation/types";
import { isHrefActive } from "@/lib/navigation/route-match";
import { cn } from "@/lib/utils";

type SidebarItemProps = {
  item: SidebarNavItem;
  active: boolean;
  collapsed: boolean;
  pinned?: boolean;
  onTogglePin?: () => void;
  showPin?: boolean;
};

export function SidebarItem({
  item,
  active,
  collapsed,
  pinned,
  onTogglePin,
  showPin,
}: SidebarItemProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const Icon = item.icon;
  const hasChildren = item.children && item.children.length > 0;

  const isChildActive = hasChildren
    ? item.children!.some((child) =>
        isHrefActive(pathname, searchParams, child.href)
      )
    : false;

  const [childrenOpen, setChildrenOpen] = useState(isChildActive || active);

  useEffect(() => {
    if (isChildActive || active) setChildrenOpen(true);
  }, [isChildActive, active]);

  // ─── ACCORDION PARENT (has children, expanded sidebar) ───
  if (hasChildren && !collapsed) {
    return (
      <li>
        <button
          type="button"
          onClick={() => setChildrenOpen(!childrenOpen)}
          className={cn(
            "group relative flex w-full items-center justify-between gap-2.5 rounded-[var(--radius-md)] px-3 py-2.5 transition-all duration-150",
            active || isChildActive
              ? "bg-[var(--sidebar-accent)]/12 text-[var(--sidebar-text)]"
              : "text-[var(--sidebar-text)]/80 hover:bg-[var(--sidebar-glass)] hover:text-[var(--sidebar-text)]"
          )}
        >
          <span className="flex items-center gap-2.5">
            {(active || isChildActive) && (
              <span className="absolute left-0 top-1/2 h-5 w-[2.5px] -translate-y-1/2 rounded-full bg-[var(--sidebar-accent)]" />
            )}
            <Icon
              className={cn(
                "shrink-0 h-4 w-4 transition-colors",
                active || isChildActive
                  ? "text-[var(--sidebar-accent)]"
                  : "text-[var(--sidebar-text-dim)] group-hover:text-[var(--sidebar-text-muted)]"
              )}
              strokeWidth={active || isChildActive ? 2 : 1.5}
            />
            <span className="min-w-0 truncate text-left text-[13px] font-medium leading-tight">
              {item.label}
            </span>
          </span>

          <motion.span
            animate={{ rotate: childrenOpen ? 90 : 0 }}
            transition={{ duration: 0.15 }}
            className="flex h-4 w-4 shrink-0 items-center justify-center"
          >
            <ChevronRight
              className="h-3.5 w-3.5 text-[var(--sidebar-text-dim)]"
              strokeWidth={1.5}
            />
          </motion.span>
        </button>

        <AnimatePresence initial={false}>
          {childrenOpen && (
            <motion.ul
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.2, ease: [0.4, 0, 0.2, 1] }}
              className="overflow-hidden"
            >
              <div className="ml-5 mt-1.5 flex flex-col gap-0.5 border-l border-[var(--sidebar-border)]/50 pl-3">
                {item.children!.map((child) => {
                  const childActive = isHrefActive(
                    pathname,
                    searchParams,
                    child.href
                  );
                  return (
                    <Link
                      key={child.id}
                      href={child.href}
                      className={cn(
                        "flex items-center justify-between gap-2 rounded-[var(--radius-sm)] px-3 py-[7px] text-[12.5px] font-medium transition-all duration-150",
                        childActive
                          ? "text-[var(--sidebar-accent)] bg-[var(--sidebar-accent)]/10 border-l-2 border-[var(--sidebar-accent)] -ml-[1px] pl-[11px]"
                          : "text-[var(--sidebar-text-muted)] hover:text-[var(--sidebar-text)] hover:bg-[var(--sidebar-glass)]"
                      )}
                    >
                      <span className="truncate">{child.label}</span>
                      {child.badge && (
                        <span className="shrink-0 rounded px-1 py-0.5 text-[8px] font-bold leading-none bg-[var(--sidebar-accent)]/15 text-[var(--sidebar-accent)]">
                          {child.badge}
                        </span>
                      )}
                    </Link>
                  );
                })}
              </div>
            </motion.ul>
          )}
        </AnimatePresence>
      </li>
    );
  }

  // ─── SIMPLE LINK (no children or collapsed) ───
  const linkContent = (
    <Link
      href={item.href}
      title={collapsed ? item.label : undefined}
      className={cn(
        "group relative flex items-center transition-all duration-150",
        collapsed
          ? "mx-auto h-9 w-9 justify-center rounded-[var(--radius-md)]"
          : "gap-2.5 rounded-[var(--radius-md)] px-3 py-2.5",
        active
          ? collapsed
            ? "bg-[var(--sidebar-accent)]/12 text-[var(--sidebar-accent)] ring-1 ring-[var(--sidebar-accent)]/20"
            : "bg-[var(--sidebar-accent)]/12 text-[var(--sidebar-text)]"
          : "text-[var(--sidebar-text)]/80 hover:bg-[var(--sidebar-glass)] hover:text-[var(--sidebar-text)]"
      )}
    >
      {active && !collapsed && (
        <motion.span
          layoutId="sidebar-active-bar"
          className="absolute left-0 top-1/2 h-5 w-[2.5px] -translate-y-1/2 rounded-full bg-[var(--sidebar-accent)]"
          transition={{ type: "spring", stiffness: 400, damping: 32 }}
        />
      )}

      <Icon
        className={cn(
          "shrink-0 transition-colors",
          collapsed ? "h-[17px] w-[17px]" : "h-4 w-4",
          active ? "text-[var(--sidebar-accent)]" : "text-[var(--sidebar-text-dim)] group-hover:text-[var(--sidebar-text-muted)]"
        )}
        strokeWidth={active ? 2 : 1.5}
      />

      {!collapsed && (
        <>
          <span
            className={cn(
              "min-w-0 flex-1 truncate text-[13px] font-medium leading-tight",
              active && "text-[var(--sidebar-text)]"
            )}
          >
            {item.label}
          </span>
          {item.badge !== undefined && (
            <span
              className={cn(
                "shrink-0 rounded px-1.5 py-0.5 text-[9px] font-bold leading-none",
                typeof item.badge === "number"
                  ? "bg-[var(--sidebar-accent)]/90 text-[var(--sidebar-bg)]"
                  : "bg-[var(--sidebar-accent)]/15 text-[var(--sidebar-accent)]"
              )}
            >
              {item.badge}
            </span>
          )}
          {showPin && onTogglePin && (
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onTogglePin();
              }}
              className="shrink-0 rounded p-0.5 opacity-0 transition-opacity group-hover:opacity-100"
              aria-label={pinned ? "Retirer" : "Épingler"}
            >
              {pinned ? (
                <PinOff className="h-3 w-3 text-[var(--sidebar-text-dim)]" strokeWidth={1.5} />
              ) : (
                <Pin className="h-3 w-3 text-[var(--sidebar-text-dim)]" strokeWidth={1.5} />
              )}
            </button>
          )}
        </>
      )}

      {collapsed && item.badge !== undefined && (
        <span className="absolute right-1 top-1 h-1.5 w-1.5 rounded-full bg-[var(--sidebar-accent)]" />
      )}
    </Link>
  );

  return <li>{linkContent}</li>;
}
