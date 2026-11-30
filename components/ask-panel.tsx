"use client";

import Link from "next/link";
import { useState } from "react";
import { copy, sampleQuestions } from "@/lib/copy";
import type { Citation, ProviderId } from "@/lib/types";

type Turn =
  | { role: "user"; content: string }
  | { role: "assistant"; content: string; citations: Citation[]; provider: ProviderId; note: string | null };

export function AskPanel({ compact = false }: { compact?: boolean }) {
  const [turns, setTurns] = useState<Turn[]>([]);
  const [question, setQuestion] = useState("");
  const [pending, setPending] = useState(false);

  async function ask(text: string) {
    const next = text.trim();
    if (next.length < 2 || pending) return;
    const history = turns.map((turn) => ({ role: turn.role, content: turn.content }));
    setTurns((current) => [...current, { role: "user", content: next }]);
    setQuestion("");
    setPending(true);
    try {
      const response = await fetch("/api/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: next, history: history.slice(-6) }),
      });
      const data = (await response.json()) as {
        answer?: string;
        citations?: Citation[];
        provider?: ProviderId;
        note?: string | null;
        error?: string;
      };
      if (!response.ok || !data.answer) throw new Error(data.error || "unavailable");
      setTurns((current) => [
        ...current,
        {
          role: "assistant",
          content: data.answer || "",
          citations: data.citations ?? [],
          provider: data.provider ?? "rules",
          note: data.note ?? null,
        },
      ]);
    } catch {
      setTurns((current) => [
        ...current,
        {
          role: "assistant",
          content: "The archive could not answer just now. Try again in a moment.",
          citations: [],
          provider: "rules",
          note: null,
        },
      ]);
    } finally {
      setPending(false);
    }
  }

  return (
    <section className="card flex h-full flex-col p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl">{copy.assistantTitle}</h2>
          <p className="mt-1 text-sm text-[var(--ink-soft)]">{copy.assistantBody}</p>
        </div>
        {turns.length > 0 ? (
          <button type="button" className="btn btn-quiet" onClick={() => setTurns([])}>
            {copy.newQuestion}
          </button>
        ) : null}
      </div>
      <div className={compact ? "mt-3 max-h-72 space-y-3 overflow-auto" : "mt-4 flex-1 space-y-3 overflow-auto"} aria-live="polite">
        {turns.length === 0 ? (
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-[var(--ink-soft)]">{copy.suggested}</p>
            <div className="mt-2 flex flex-col gap-2">
              {sampleQuestions.slice(0, compact ? 3 : sampleQuestions.length).map((item) => (
                <button key={item} type="button" className="chip justify-start text-left" onClick={() => ask(item)}>
                  {item}
                </button>
              ))}
            </div>
          </div>
        ) : (
          turns.map((turn, index) =>
            turn.role === "user" ? (
              <p key={index} className="ml-6 rounded-2xl bg-[#f6f1e6] px-3 py-2 text-sm">
                {turn.content}
              </p>
            ) : (
              <div key={index}>
                <p className="text-sm leading-6">{turn.content}</p>
                {turn.note ? <p className="mt-1 text-xs text-[var(--ink-soft)]">{turn.note}</p> : null}
                <p className="mt-1 text-xs text-[var(--ink-soft)]">{copy.answeredWith(turn.provider)}</p>
                {turn.citations.length > 0 ? (
                  <div className="mt-2">
                    <p className="text-xs font-medium text-[var(--ink-soft)]">{copy.citations}</p>
                    <ul className="mt-1 flex flex-col gap-2">
                      {turn.citations.map((citation) => (
                        <li key={citation.passageId} className="rounded-xl bg-[#f7f4ee] p-2">
                          <Link
                            href={`/documents/${citation.documentId}?passage=${citation.passageId}#${citation.passageId}`}
                            className="text-sm font-medium no-underline"
                          >
                            {citation.documentTitle}
                            {citation.projectName ? ` · ${citation.projectName}` : ""}
                          </Link>
                          <p className="mt-1 text-xs leading-5 text-[var(--ink-soft)]">{citation.excerpt}</p>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </div>
            ),
          )
        )}
        {pending ? <p className="text-sm text-[var(--ink-soft)]">{copy.asking}</p> : null}
      </div>
      <form
        className="mt-3 flex gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          void ask(question);
        }}
      >
        <label className="sr-only" htmlFor={compact ? "ask-compact" : "ask-full"}>
          {copy.askPlaceholder}
        </label>
        <textarea
          id={compact ? "ask-compact" : "ask-full"}
          className="textarea"
          style={{ minHeight: compact ? 64 : 84 }}
          placeholder={copy.askPlaceholder}
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              void ask(question);
            }
          }}
        />
        <button className="btn btn-primary self-end" type="submit" disabled={pending}>
          {copy.askSend}
        </button>
      </form>
    </section>
  );
}
