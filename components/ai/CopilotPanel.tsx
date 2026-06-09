"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  Bot,
  ExternalLink,
  Loader2,
  MessageSquarePlus,
  Send,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
  X,
} from "lucide-react";
import type { AiDocumentDomain, CopilotCitation } from "@/lib/ai/types";
import { cn } from "@/lib/utils";

const SUGGESTIONS = [
  "Quel taux de TVA sur les prestations de services ?",
  "Quelles sont les étapes de constitution d'une SARL ?",
  "Délais de déclaration de la TVA mensuelle ?",
  "Obligations CNSS pour un nouvel employé ?",
] as const;

const AI_DOCUMENT_DOMAINS: readonly AiDocumentDomain[] = [
  "general",
  "comptabilite",
  "fiscal",
  "paie",
  "juridique",
  "constitution",
  "administration",
  "missions",
  "obligations",
] as const;

const DOMAIN_LABELS: Record<AiDocumentDomain, string> = {
  general: "Général",
  comptabilite: "Comptabilité",
  fiscal: "Fiscal",
  paie: "Paie",
  juridique: "Juridique",
  constitution: "Constitution",
  administration: "Administration",
  missions: "Missions",
  obligations: "Obligations",
};

type ConversationSummary = {
  id: string;
  title: string;
  updatedAt: string;
  status: string;
};

type UiMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
  sources?: CopilotCitation[];
  warnings?: string[];
};

type CopilotPanelProps = {
  layout?: "page" | "compact";
  onClose?: () => void;
};

export function CopilotPanel({ layout = "page", onClose }: CopilotPanelProps) {
  const compact = layout === "compact";
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [messages, setMessages] = useState<UiMessage[]>([]);
  const [input, setInput] = useState("");
  const [domain, setDomain] = useState<AiDocumentDomain | "">("");
  const [loadingList, setLoadingList] = useState(true);
  const [loadingThread, setLoadingThread] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [aiConfigured, setAiConfigured] = useState<boolean | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  const refreshConversations = useCallback(async () => {
    try {
      const res = await fetch("/api/ai/conversations?limit=30");
      const data = (await res.json()) as {
        ok?: boolean;
        conversations?: Array<{
          id: string;
          title: string;
          updatedAt: string;
          status: string;
        }>;
      };
      if (data.ok && data.conversations) {
        setConversations(
          data.conversations.map((c) => ({
            id: c.id,
            title: c.title,
            updatedAt: c.updatedAt,
            status: c.status,
          }))
        );
      }
    } catch {
      /* liste optionnelle */
    } finally {
      setLoadingList(false);
    }
  }, []);

  useEffect(() => {
    void refreshConversations();
    fetch("/api/admin/ai/status")
      .then((r) => r.json())
      .then((d: { configured?: boolean }) => setAiConfigured(Boolean(d.configured)))
      .catch(() => setAiConfigured(false));
  }, [refreshConversations]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, sending]);

  const loadThread = useCallback(async (conversationId: string) => {
    setLoadingThread(true);
    setError(null);
    try {
      const res = await fetch(`/api/ai/conversations/${conversationId}`);
      const data = (await res.json()) as {
        ok?: boolean;
        messages?: Array<{
          id: string;
          role: string;
          content: string;
          sources?: CopilotCitation[];
        }>;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        throw new Error(data.error ?? "Impossible de charger la conversation");
      }
      setMessages(
        (data.messages ?? [])
          .filter((m) => m.role === "user" || m.role === "assistant")
          .map((m) => ({
            id: m.id,
            role: m.role as "user" | "assistant",
            content: m.content,
            sources: m.sources,
          }))
      );
      setActiveId(conversationId);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erreur de chargement");
    } finally {
      setLoadingThread(false);
    }
  }, []);

  function startNewConversation() {
    setActiveId(null);
    setMessages([]);
    setError(null);
    setInput("");
  }

  async function sendMessage(textOverride?: string) {
    const text = (textOverride ?? input).trim();
    if (!text || sending) return;

    setSending(true);
    setError(null);
    setInput("");

    const tempUserId = `temp-user-${Date.now()}`;
    setMessages((prev) => [...prev, { id: tempUserId, role: "user", content: text }]);

    try {
      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          conversationId: activeId ?? undefined,
          message: text,
          domain: domain || undefined,
        }),
      });

      const data = (await res.json()) as {
        ok?: boolean;
        conversationId?: string;
        messageId?: string;
        answer?: string;
        sources?: CopilotCitation[];
        warnings?: string[];
        error?: string;
      };

      if (!res.ok || !data.ok) {
        throw new Error(data.error ?? "Réponse Copilot indisponible");
      }

      if (data.conversationId) {
        setActiveId(data.conversationId);
        void refreshConversations();
      }

      setMessages((prev) => [
        ...prev,
        {
          id: data.messageId ?? `assistant-${Date.now()}`,
          role: "assistant",
          content: data.answer ?? "",
          sources: data.sources,
          warnings: data.warnings,
        },
      ]);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erreur inattendue");
      setMessages((prev) => prev.filter((m) => m.id !== tempUserId));
      setInput(text);
    } finally {
      setSending(false);
    }
  }

  async function sendFeedback(messageId: string, rating: number) {
    if (messageId.startsWith("temp-") || messageId.startsWith("assistant-")) return;
    try {
      await fetch("/api/ai/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messageId,
          conversationId: activeId,
          rating,
        }),
      });
    } catch {
      /* silencieux */
    }
  }

  const conversationList = (
    <aside
      className={cn(
        "flex flex-col border-[var(--ccme-border)] bg-[var(--ccme-surface)]",
        compact ? "hidden" : "rounded-xl border lg:max-h-[calc(100vh-12rem)]"
      )}
    >
      <div className="flex items-center justify-between border-b border-[var(--ccme-border)] px-3 py-2.5">
        <span className="text-xs font-semibold uppercase tracking-wide text-[var(--ccme-muted)]">
          Conversations
        </span>
        <button
          type="button"
          onClick={startNewConversation}
          className="rounded-md p-1.5 text-[var(--ccme-muted)] hover:bg-white hover:text-[var(--ccme-primary)]"
          title="Nouvelle conversation"
        >
          <MessageSquarePlus className="h-4 w-4" />
        </button>
      </div>
      <div className="flex-1 overflow-y-auto p-2">
        {loadingList ? (
          <div className="flex justify-center py-6">
            <Loader2 className="h-5 w-5 animate-spin text-[var(--ccme-muted)]" />
          </div>
        ) : conversations.length === 0 ? (
          <p className="px-2 py-4 text-xs text-[var(--ccme-muted)]">Aucune conversation.</p>
        ) : (
          <ul className="space-y-1">
            {conversations.map((c) => (
              <li key={c.id}>
                <button
                  type="button"
                  onClick={() => void loadThread(c.id)}
                  className={cn(
                    "w-full rounded-lg px-2.5 py-2 text-left text-xs transition-colors",
                    activeId === c.id
                      ? "bg-white font-medium text-[var(--ccme-primary)] shadow-sm"
                      : "text-[var(--ccme-muted)] hover:bg-white/80"
                  )}
                >
                  <span className="line-clamp-2">{c.title}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </aside>
  );

  return (
    <div
      className={cn(
        "flex flex-col",
        compact ? "h-full" : "gap-4 lg:grid lg:grid-cols-[260px_1fr] lg:items-start"
      )}
    >
      {!compact && conversationList}

      <div
        className={cn(
          "flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-[var(--ccme-border)] bg-white shadow-[var(--shadow-card)]",
          compact ? "h-full rounded-none border-0 shadow-none" : "min-h-[520px] lg:min-h-[calc(100vh-12rem)]"
        )}
      >
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[var(--ccme-border)] bg-gradient-to-r from-[#0a1628] to-[#12243d] px-4 py-3 text-white">
          <div className="flex min-w-0 items-center gap-2">
            <Sparkles className="h-4 w-4 shrink-0 text-[var(--ccme-accent-light)]" />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">CCME Copilot</p>
              <p className="truncate text-[10px] text-slate-300">
                Documents validés · {aiConfigured === false ? "IA non configurée" : "Interne cabinet"}
              </p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            {compact && (
              <Link
                href="/admin/assistant"
                className="rounded-md p-1.5 text-slate-300 hover:bg-white/10 hover:text-white"
                title="Ouvrir en pleine page"
              >
                <ExternalLink className="h-4 w-4" />
              </Link>
            )}
            {compact && onClose && (
              <button
                type="button"
                onClick={onClose}
                className="rounded-md p-1.5 text-slate-300 hover:bg-white/10 hover:text-white"
                aria-label="Fermer"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        {/* Messages */}
        <div ref={scrollRef} className="flex-1 space-y-4 overflow-y-auto p-4">
          {loadingThread && (
            <div className="flex justify-center py-8">
              <Loader2 className="h-6 w-6 animate-spin text-[var(--ccme-muted)]" />
            </div>
          )}

          {!loadingThread && messages.length === 0 && (
            <div className="space-y-4 py-4">
              <div className="rounded-xl border border-dashed border-[var(--ccme-border)] bg-[var(--ccme-surface)] p-4 text-center">
                <Bot className="mx-auto h-8 w-8 text-[var(--ccme-teal)]" />
                <p className="mt-2 text-sm font-medium text-[var(--ccme-primary)]">
                  Posez une question métier
                </p>
                <p className="mt-1 text-xs text-[var(--ccme-muted)]">
                  Réponses basées sur la documentation interne validée (fiscal, juridique, paie…).
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {SUGGESTIONS.map((s) => (
                  <button
                    key={s}
                    type="button"
                    disabled={sending}
                    onClick={() => void sendMessage(s)}
                    className="rounded-full border border-[var(--ccme-border)] bg-[var(--ccme-surface)] px-3 py-1.5 text-left text-xs text-[var(--ccme-primary)] hover:border-[var(--ccme-accent)] disabled:opacity-50"
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((msg) => (
            <div
              key={msg.id}
              className={cn("flex", msg.role === "user" ? "justify-end" : "justify-start")}
            >
              <div
                className={cn(
                  "max-w-[92%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed",
                  msg.role === "user"
                    ? "bg-[var(--ccme-primary)] text-white"
                    : "border border-[var(--ccme-border)] bg-[var(--ccme-surface)] text-[var(--ccme-primary)]"
                )}
              >
                <p className="whitespace-pre-wrap">{msg.content}</p>
                {msg.role === "assistant" && msg.sources && msg.sources.length > 0 && (
                  <ul className="mt-3 space-y-1 border-t border-[var(--ccme-border)]/60 pt-2">
                    {msg.sources.map((src) => (
                      <li
                        key={`${src.documentId}-${src.chunkId ?? "x"}`}
                        className="text-[10px] text-[var(--ccme-muted)]"
                      >
                        <span className="font-medium text-[var(--ccme-teal)]">
                          {src.citationLabel}
                        </span>
                        <span className="ml-1">
                          ({(src.similarity * 100).toFixed(0)} %)
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
                {msg.role === "assistant" && !msg.id.startsWith("temp-") && (
                  <div className="mt-2 flex gap-1">
                    <button
                      type="button"
                      onClick={() => void sendFeedback(msg.id, 5)}
                      className="rounded p-1 text-[var(--ccme-muted)] hover:bg-white hover:text-green-600"
                      title="Utile"
                    >
                      <ThumbsUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void sendFeedback(msg.id, -1)}
                      className="rounded p-1 text-[var(--ccme-muted)] hover:bg-white hover:text-red-600"
                      title="Pas utile"
                    >
                      <ThumbsDown className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}

          {sending && (
            <div className="flex justify-start">
              <div className="flex items-center gap-2 rounded-2xl border border-[var(--ccme-border)] bg-[var(--ccme-surface)] px-3 py-2 text-xs text-[var(--ccme-muted)]">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Analyse en cours…
              </div>
            </div>
          )}
        </div>

        {/* Composer */}
        <div className="shrink-0 border-t border-[var(--ccme-border)] bg-white p-3">
          {error && (
            <p className="mb-2 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs text-red-800">
              {error}
            </p>
          )}
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <label className="text-[10px] font-medium text-[var(--ccme-muted)]">Domaine</label>
            <select
              value={domain}
              onChange={(e) => setDomain(e.target.value as AiDocumentDomain | "")}
              className="rounded-md border border-[var(--ccme-border)] bg-[var(--ccme-surface)] px-2 py-1 text-xs text-[var(--ccme-primary)]"
            >
              <option value="">Tous</option>
              {AI_DOCUMENT_DOMAINS.map((d) => (
                <option key={d} value={d}>
                  {DOMAIN_LABELS[d]}
                </option>
              ))}
            </select>
            {compact && (
              <button
                type="button"
                onClick={startNewConversation}
                className="ml-auto text-[10px] font-medium text-[var(--ccme-teal)] hover:underline"
              >
                Nouveau fil
              </button>
            )}
          </div>
          <div className="flex gap-2">
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  void sendMessage();
                }
              }}
              rows={2}
              placeholder="Votre question (Shift+Entrée pour nouvelle ligne)…"
              disabled={sending || aiConfigured === false}
              className="min-h-[44px] flex-1 resize-none rounded-lg border border-[var(--ccme-border)] bg-white px-3 py-2 text-sm text-[var(--ccme-primary)] placeholder:text-[var(--ccme-muted-light)] focus:border-[var(--ccme-accent)] focus:outline-none focus:ring-1 focus:ring-[var(--ccme-accent)]/30"
            />
            <button
              type="button"
              onClick={() => void sendMessage()}
              disabled={sending || !input.trim() || aiConfigured === false}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[var(--ccme-primary)] text-white transition-colors hover:bg-[var(--ccme-primary-light)] disabled:opacity-40"
              aria-label="Envoyer"
            >
              {sending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
            </button>
          </div>
          <p className="mt-2 text-[10px] text-[var(--ccme-muted-light)]">
            Réponse indicative — à valider par un expert-comptable ou juriste.
          </p>
        </div>
      </div>
    </div>
  );
}
