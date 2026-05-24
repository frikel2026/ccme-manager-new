"use client";

import { EMPLOYEE_TABS, type EmployeeTabId } from "@/lib/hr/employee-tabs-config";
import { cn } from "@/lib/utils";

type Props = {
  activeTab: EmployeeTabId;
  onChange: (tab: EmployeeTabId) => void;
  canViewSensitive: boolean;
  /** Dans le modal : onglets compacts, sans marge basse excessive */
  variant?: "page" | "modal";
};

export function EmployeeTabs({
  activeTab,
  onChange,
  canViewSensitive,
  variant = "page",
}: Props) {
  const tabs = EMPLOYEE_TABS.filter((t) => !t.sensitive || canViewSensitive);

  return (
    <div
      className={cn(
        "overflow-x-auto",
        variant === "page" ? "mb-6 -mx-1" : "-mx-1 py-1"
      )}
    >
      <div
        className={cn(
          "flex min-w-max gap-0.5 px-1",
          variant === "page" && "border-b border-[var(--ccme-border)]"
        )}
      >
        {tabs.map((t) => {
          const isActive = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => onChange(t.id)}
              className={cn(
                "relative whitespace-nowrap px-3 py-2.5 text-[12px] font-medium transition-colors sm:px-4 sm:text-[13px]",
                isActive
                  ? "text-[var(--ccme-primary)]"
                  : "text-[var(--ccme-muted)] hover:text-[var(--ccme-primary)]"
              )}
            >
              {t.label}
              {isActive && (
                <span className="absolute inset-x-2 bottom-0 h-[2px] rounded-t bg-[var(--ccme-primary)] sm:inset-x-3" />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
