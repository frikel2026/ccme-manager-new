import type { LucideIcon } from "lucide-react";
import { Rocket } from "lucide-react";
import { ErpEmptyState, type ErpEmptyAction } from "./ErpEmptyState";

type Props = {
  title: string;
  description: string;
  features?: string[];
  actions?: ErpEmptyAction[];
  icon?: LucideIcon;
};

export function ErpComingSoon({
  title,
  description,
  features = [],
  actions = [],
  icon = Rocket,
}: Props) {
  return (
    <ErpEmptyState
      title={title}
      description={description}
      icon={icon}
      tips={features}
      actions={actions}
    />
  );
}
