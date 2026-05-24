"use client";

import { useEffect, useState } from "react";
import type { AiInsight } from "@/lib/hr/types";

export function AiAssistantPanel() {
  const [insights, setInsights] = useState<AiInsight[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/admin/hr/ai-insights")
      .then((r) => r.json())
      .then((j) => setInsights(j.insights ?? []))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="animate-pulse space-y-3">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-20 rounded-xl bg-[var(--ccme-surface)]" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-violet-200 bg-gradient-to-r from-violet-50 to-white p-5">
        <p className="text-sm font-semibold text-violet-900">Assistant Productivité IA</p>
        <p className="mt-1 text-sm text-violet-700/80">
          Analyse en temps réel de la charge, des retards et des recommandations staffing pour votre cabinet.
        </p>
      </div>
      {insights.map((insight) => (
        <article
          key={insight.id}
          className="rounded-xl border border-[var(--ccme-border)] bg-white p-5 shadow-sm"
        >
          <div className="flex items-start justify-between gap-3">
            <span className="rounded-full bg-violet-100 px-2 py-0.5 text-xs font-medium text-violet-800">
              {insight.type}
            </span>
            <span
              className={`text-xs font-medium ${
                insight.severity === "high" ? "text-red-600" : "text-[var(--ccme-muted)]"
              }`}
            >
              {insight.severity}
            </span>
          </div>
          <h4 className="mt-3 font-semibold text-[var(--ccme-primary)]">{insight.title}</h4>
          <p className="mt-2 text-sm text-[var(--ccme-muted)]">{insight.description}</p>
          {insight.actionLabel && (
            <button
              type="button"
              className="mt-3 text-sm font-medium text-[var(--ccme-accent)] hover:underline"
            >
              {insight.actionLabel} →
            </button>
          )}
        </article>
      ))}
    </div>
  );
}
