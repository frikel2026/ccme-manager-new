"use client";

import { BillingNav } from "@/components/billing/ui/BillingNav";
import { BillingPageContainer } from "@/components/billing/ui/BillingPageContainer";

export function BillingShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="billing-surface -mx-2 rounded-[var(--billing-radius-lg)] px-2 py-1 sm:mx-0 sm:px-0">
      <BillingPageContainer>
        <BillingNav />
        {children}
      </BillingPageContainer>
    </div>
  );
}
