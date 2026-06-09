"use client";

import { useCallback, useEffect, useState } from "react";
import { Loader2, Sparkles } from "lucide-react";

type AiProviderOption = {
  id: string;
  label: string;
  configured: boolean;
};

type Props = {
  context: string;
  question: string;
  payload?: Record<string, unknown>;
  /** POST /api/admin/fiscal-tools/assist si défini (sinon /api/admin/ai/assist) */
  assistEndpoint?: string;
  extraBody?: Record<string, unknown>;
  className?: string;
};

export function AiAssistPanel({
  context,
  question,
  payload,
  assistEndpoint = "/api/admin/ai/assist",
  extraBody,
  className = "",
}: Props) {
  const [loading, setLoading] = useState(false);
  const [answer, setAnswer] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [configured, setConfigured] = useState<boolean | null>(null);

  useEffect(() => {
    fetch("/api/admin/ai/status")
      .then((r) => r.json())
      .then((d: { configured?: boolean }) => setConfigured(Boolean(d.configured)))
      .catch(() => setConfigured(false));
  }, []);

  const run = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(assistEndpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          context,
          question,
          payload,
          ...extraBody,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Erreur IA");
        setAnswer(null);
        return;
      }
      setAnswer(data.answer ?? null);
      if (!data.answer && data.error) setError(data.error);
    } catch {
      setError("Impossible de joindre l'assistant IA.");
    } finally {
      setLoading(false);
    }
  }, [assistEndpoint, context, question, payload, extraBody]);

  if (configured === false) {
    return (
      <p className={`text-xs text-[var(--ccme-muted)] ${className}`}>
        Assistant IA : configurez OPENAI_API_KEY ou CHATGPT_API_KEY (.env.local).
      </p>
    );
  }

  return (
    <div className={`rounded-xl border border-[var(--ccme-border)] bg-[var(--ccme-accent-muted)]/40 p-4 ${className}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="flex items-center gap-1.5 text-sm font-semibold text-[var(--ccme-primary)]">
          <Sparkles className="h-4 w-4 text-[var(--ccme-accent)]" />
          Assistant IA (OpenAI / ChatGPT)
        </span>
        <button
          type="button"
          disabled={loading}
          onClick={() => void run()}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--ccme-primary)] px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-60"
        >
          {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
          Analyser avec l&apos;IA
        </button>
      </div>
      {error ? <p className="mt-2 text-xs text-[var(--ccme-danger)]">{error}</p> : null}
      {answer ? (
        <div className="mt-3 whitespace-pre-wrap text-[13px] leading-relaxed text-[var(--ccme-primary)]">
          {answer}
        </div>
      ) : null}
    </div>
  );
}
