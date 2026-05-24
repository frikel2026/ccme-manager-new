import type { LegalActWorkflowStep } from "@/lib/legal-acts/types";
import { legalActWorkflowSteps } from "@/lib/legal-acts/types";

type WorkflowStepsProps = {
  currentStep: LegalActWorkflowStep;
  compact?: boolean;
};

export function WorkflowSteps({ currentStep, compact = false }: WorkflowStepsProps) {
  const currentIndex = legalActWorkflowSteps.findIndex((s) => s.id === currentStep);

  return (
    <ol
      className={`flex ${compact ? "gap-1" : "gap-2"} ${compact ? "flex-wrap" : "flex-wrap sm:flex-nowrap"}`}
    >
      {legalActWorkflowSteps.map((step, index) => {
        const isComplete = index < currentIndex;
        const isCurrent = index === currentIndex;
        return (
          <li
            key={step.id}
            className={`flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${
              isCurrent
                ? "bg-[var(--ccme-accent)]/15 text-[var(--ccme-accent)]"
                : isComplete
                  ? "bg-emerald-50 text-emerald-700"
                  : "bg-slate-100 text-[var(--ccme-muted)]"
            }`}
          >
            <span
              className={`flex h-4 w-4 items-center justify-center rounded-full text-[10px] ${
                isCurrent
                  ? "bg-[var(--ccme-accent)] text-white"
                  : isComplete
                    ? "bg-emerald-600 text-white"
                    : "bg-slate-300 text-white"
              }`}
            >
              {isComplete ? "✓" : index + 1}
            </span>
            {!compact && <span>{step.label}</span>}
          </li>
        );
      })}
    </ol>
  );
}
