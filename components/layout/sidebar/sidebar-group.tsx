"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ChevronRight } from "lucide-react";
import type { SidebarNavGroup, SidebarNavItem } from "@/lib/navigation/types";
import { SidebarItem } from "./sidebar-item";
import { cn } from "@/lib/utils";

type SidebarGroupProps = {
  group: SidebarNavGroup;
  collapsed: boolean;
  isOpen: boolean;
  onToggle: () => void;
  pinnedIds: string[];
  onTogglePin: (id: string) => void;
  isActiveItem: (item: SidebarNavItem) => boolean;
};

export function SidebarGroup({
  group,
  collapsed,
  isOpen,
  onToggle,
  pinnedIds,
  onTogglePin,
  isActiveItem,
}: SidebarGroupProps) {
  const visibleItems = group.items.filter((item) => !item.pinnedOnly);

  if (visibleItems.length === 0) return null;

  if (collapsed) {
    return (
      <div className="py-0.5">
        <ul className="space-y-px">
          {visibleItems.map((item) => (
            <SidebarItem
              key={item.id}
              item={item}
              active={isActiveItem(item)}
              collapsed
              pinned={pinnedIds.includes(item.id)}
            />
          ))}
        </ul>
      </div>
    );
  }

  const hasActiveChild = visibleItems.some((item) => isActiveItem(item));

  return (
    <div className="py-1">
      <div className="mx-3 my-2 border-t border-[var(--sidebar-border)]/40" />

      {group.collapsible !== false ? (
        <button
          type="button"
          onClick={onToggle}
          className={cn(
            "mb-1.5 flex w-full items-center gap-2 rounded-[var(--radius-sm)] px-3 pt-3 pb-1.5 transition-colors select-none",
            "hover:bg-[var(--sidebar-glass)]",
            hasActiveChild && "text-[var(--sidebar-text)]"
          )}
        >
          <motion.span
            animate={{ rotate: isOpen ? 90 : 0 }}
            transition={{ duration: 0.18 }}
            className="flex h-3.5 w-3.5 items-center justify-center"
          >
            <ChevronRight className="h-2.5 w-2.5 text-[var(--sidebar-text-dim)]" strokeWidth={2.5} />
          </motion.span>
          <span className="text-executive-label">
            {group.label}
          </span>
        </button>
      ) : (
        <p className="text-executive-label px-3 pt-3 pb-1.5 select-none">{group.label}</p>
      )}

      <AnimatePresence initial={false}>
        {isOpen && (
          <motion.ul
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2, ease: [0.4, 0, 0.2, 1] }}
            className="space-y-px overflow-hidden pl-1"
          >
            {visibleItems.map((item) => (
              <SidebarItem
                key={item.id}
                item={item}
                active={isActiveItem(item)}
                collapsed={false}
                pinned={pinnedIds.includes(item.id)}
                onTogglePin={() => onTogglePin(item.id)}
                showPin
              />
            ))}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
}

export function SidebarSectionLabel({
  label,
  collapsed,
}: {
  label: string;
  collapsed: boolean;
}) {
  if (collapsed) {
    return <div className="mx-auto my-3 h-px w-6 bg-[var(--sidebar-border)]" />;
  }
  return (
    <p className="text-executive-label px-3 pt-3 pb-1.5 select-none">{label}</p>
  );
}
