import type { ReactNode } from "react";
import { ErpEmptyState, type ErpEmptyAction } from "@/components/erp/ErpEmptyState";

type EmptyStateProps = {
  title: string;
  description?: string;
  action?: ReactNode;
};

/** @deprecated Prefer ErpEmptyState — kept for backward compatibility */
export function EmptyState({ title, description, action }: EmptyStateProps) {
  const actions: ErpEmptyAction[] = [];
  if (action) {
    return (
      <ErpEmptyState title={title} description={description ?? ""}>
        <div className="relative mt-6">{action}</div>
      </ErpEmptyState>
    );
  }
  return <ErpEmptyState title={title} description={description ?? ""} actions={actions} />;
}
