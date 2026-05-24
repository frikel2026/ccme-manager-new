"use client";

import { useState } from "react";
import { HR_REFERENTIAL_TABS } from "@/lib/hr/referentials/config";
import { ReferentialTabPanel } from "./ReferentialTabPanel";
import { cn } from "@/lib/utils";

type Props = {
  canManage: boolean;
  lookup: Record<string, { value: string; label: string }[]>;
};

export function HrReferentialSettingsClient({ canManage, lookup }: Props) {
  const [activeTab, setActiveTab] = useState(HR_REFERENTIAL_TABS[0].id);

  const config = HR_REFERENTIAL_TABS.find((t) => t.id === activeTab) ?? HR_REFERENTIAL_TABS[0];

  return (
    <div>
      <div className="mb-6 overflow-x-auto border-b border-[var(--ccme-border)]">
        <div className="flex min-w-max gap-1 pb-px">
          {HR_REFERENTIAL_TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={cn(
                "whitespace-nowrap rounded-t-lg px-3 py-2 text-[12px] font-medium transition-colors sm:px-4 sm:text-[13px]",
                activeTab === t.id
                  ? "bg-white text-[var(--ccme-primary)] shadow-sm ring-1 ring-[var(--ccme-border)]"
                  : "text-[var(--ccme-muted)] hover:bg-[var(--ccme-surface)] hover:text-[var(--ccme-primary)]"
              )}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <ReferentialTabPanel config={config} canManage={canManage} lookup={lookup} />
    </div>
  );
}
