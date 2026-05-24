"use client";

import type { WorkflowStepDefinition } from "@/lib/creation-entreprise/types";

export function FormStepIndicator({
  steps,
  currentStep,
}: {
  steps: WorkflowStepDefinition[];
  currentStep: number;
}) {
  const progress = ((currentStep + 1) / steps.length) * 100;
  const current = steps[currentStep];

  return (
    <div className="w-full min-w-0 rounded-xl border border-[var(--ccme-border)] bg-white p-4 shadow-sm">
      <div className="mb-3 flex items-center justify-between gap-2">
        <p className="text-sm font-medium text-[var(--ccme-primary)]">
          Étape {currentStep + 1} / {steps.length} — {current?.label ?? ""}
        </p>
        <span className="shrink-0 text-sm font-bold text-[var(--ccme-accent)]">
          {Math.round(progress)}%
        </span>
      </div>
      <div className="mb-4 h-2 overflow-hidden rounded-full bg-[var(--ccme-surface)]">
        <div
          className="h-full rounded-full bg-[var(--ccme-accent)] transition-all duration-300"
          style={{ width: `${progress}%` }}
        />
      </div>
      <div className="w-full min-w-0 overflow-x-auto pb-1">
        <ol className="flex w-max min-w-full gap-2 sm:w-full sm:grid sm:grid-cols-4 lg:grid-cols-8">
        {steps.map((step, index) => {
          const isCurrent = index === currentStep;
          const isDone = index < currentStep;
          return (
            <li
              key={step.key}
              className={`min-w-[4.75rem] shrink-0 rounded-lg px-2 py-2 text-center text-xs leading-tight sm:min-w-0 ${
                isCurrent
                  ? "bg-[var(--ccme-primary)] font-semibold text-white ring-2 ring-[var(--ccme-accent)]"
                  : isDone
                    ? "bg-emerald-50 font-medium text-emerald-800"
                    : "bg-[var(--ccme-surface)] text-[var(--ccme-muted)]"
              }`}
            >
              <span className="block font-bold">{index + 1}</span>
              <span className="mt-0.5 block">{step.label}</span>
            </li>
          );
        })}
        </ol>
      </div>
      {current?.hint && (
        <p className="mt-3 text-xs text-[var(--ccme-muted)]">{current.hint}</p>
      )}
    </div>
  );
}
