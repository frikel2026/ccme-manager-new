"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { Bot, ChevronDown, PanelLeftClose, PanelLeft } from "lucide-react";
import { SIDEBAR_WORKSPACES } from "@/lib/navigation/navigation.config";
import { GLOBAL_NAV_ACTIONS } from "@/src/config/navigation";
import { mapStaffRoleToNavRole } from "@/lib/navigation/permissions";
import { isBackOfficeRole } from "@/lib/auth/staff-roles";
import { SidebarSearch } from "./sidebar-search";
import { useSidebarContext } from "./sidebar-context";
import { cn } from "@/lib/utils";

export function SidebarHeader() {
  const { collapsed, toggleCollapsed, role } = useSidebarContext();
  const workspace = SIDEBAR_WORKSPACES[0];
  const assistant = GLOBAL_NAV_ACTIONS.assistantIa;

  const showAssistant =
    assistant.status !== "hidden" &&
    isBackOfficeRole(role) &&
    (!assistant.roles?.length ||
      assistant.roles.includes(mapStaffRoleToNavRole(role)));

  return (
    <div className="shrink-0 border-b border-[var(--sidebar-border)] px-3 pb-3.5 pt-4">
      <div
        className={cn(
          "flex items-center gap-2",
          collapsed ? "flex-col" : "flex-row"
        )}
      >
        <Link
          href="/admin/dashboard"
          className={cn(
            "group flex min-w-0 items-center gap-2.5 rounded-[var(--radius-md)] p-1.5 transition-colors hover:bg-[var(--sidebar-glass)]",
            collapsed && "justify-center p-2"
          )}
        >
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--radius-sm)] bg-[var(--sidebar-primary-light)] text-[10px] font-bold tracking-tight text-[var(--sidebar-accent)] ring-1 ring-[var(--sidebar-border)]">
            {workspace.shortLabel}
          </span>
          {!collapsed && (
            <motion.div
              initial={{ opacity: 0, x: -4 }}
              animate={{ opacity: 1, x: 0 }}
              className="min-w-0"
            >
              <p className="truncate text-[13px] font-semibold tracking-tight text-[var(--sidebar-text)]">
                CCME Manager
              </p>
              <p className="truncate text-[10px] font-medium text-[var(--sidebar-text-dim)]">
                Fiduciary OS
              </p>
            </motion.div>
          )}
        </Link>

        {!collapsed && (
          <button
            type="button"
            onClick={toggleCollapsed}
            className="ml-auto shrink-0 rounded-[var(--radius-sm)] p-1.5 text-[var(--sidebar-text-dim)] transition-colors hover:bg-[var(--sidebar-glass)] hover:text-[var(--sidebar-text)]"
            aria-label="Réduire"
          >
            <PanelLeftClose className="h-4 w-4" strokeWidth={1.5} />
          </button>
        )}
      </div>

      {collapsed && (
        <button
          type="button"
          onClick={toggleCollapsed}
          className="mx-auto mt-2 flex rounded-[var(--radius-sm)] p-1.5 text-[var(--sidebar-text-dim)] hover:bg-[var(--sidebar-glass)]"
          aria-label="Étendre"
        >
          <PanelLeft className="h-4 w-4" strokeWidth={1.5} />
        </button>
      )}

      {!collapsed && (
        <motion.div
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
          className="mt-2.5"
        >
          <button
            type="button"
            className="glass-sidebar-input flex w-full items-center justify-between gap-2 rounded-[var(--radius-md)] px-2.5 py-2 text-left transition-colors hover:border-[var(--sidebar-border-hover)]"
          >
            <span className="truncate text-[11px] font-medium text-[var(--sidebar-text-muted)]">
              {workspace.label}
            </span>
            <ChevronDown className="h-3 w-3 shrink-0 text-[var(--sidebar-text-dim)]" strokeWidth={1.5} />
          </button>
        </motion.div>
      )}

      <div className={cn("mt-2.5", collapsed && "mt-2")}>
        <SidebarSearch />
      </div>

      {showAssistant && (
        <div className={cn("mt-2", collapsed && "flex justify-center")}>
          <Link
            href={assistant.href}
            title={assistant.label}
            className={cn(
              "flex items-center gap-2 rounded-[var(--radius-md)] border border-[var(--sidebar-border)]/60 bg-[var(--sidebar-glass)] transition-colors hover:border-[var(--sidebar-accent)]/40 hover:bg-[var(--sidebar-accent)]/10",
              collapsed ? "h-9 w-9 justify-center p-0" : "px-2.5 py-2"
            )}
          >
            <Bot className="h-3.5 w-3.5 shrink-0 text-[var(--sidebar-accent)]" strokeWidth={1.5} />
            {!collapsed && (
              <span className="truncate text-[11px] font-semibold text-[var(--sidebar-text)]">
                {assistant.label}
              </span>
            )}
          </Link>
        </div>
      )}
    </div>
  );
}
