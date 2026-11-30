"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { copy, draftStatusLabel } from "@/lib/copy";
import type { DraftMessage } from "@/lib/types";

export function DraftCard({ draft }: { draft: DraftMessage }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  async function approve() {
    setPending(true);
    try {
      const response = await fetch(`/api/drafts/${draft.id}/approve`, { method: "POST" });
      const data = (await response.json()) as { draft?: DraftMessage; error?: string };
      if (!response.ok || !data.draft) throw new Error(data.error || "failed");
      toast(data.draft.detail || copy.approve);
      router.refresh();
    } catch (error) {
      toast(error instanceof Error ? error.message : "The draft is still waiting.");
    } finally {
      setPending(false);
    }
  }

  return (
    <article className="card p-4">
      <div className="flex flex-wrap items-center gap-2 text-sm text-[var(--ink-soft)]">
        <span className="pill tint-ink">{draft.channel === "email" ? copy.email : copy.slack}</span>
        <span>{draft.recipient}</span>
        <span>{draftStatusLabel(draft.status)}</span>
      </div>
      <h2 className="mt-2 font-display text-2xl">{draft.subject}</h2>
      <p className="mt-2 whitespace-pre-wrap text-sm leading-6">{draft.body}</p>
      <p className="mt-2 text-sm text-[var(--ink-soft)]">{copy.readDraft}</p>
      {draft.detail ? <p className="mt-2 text-sm">{draft.detail}</p> : null}
      {draft.status === "draft" ? (
        <button className="btn btn-primary mt-3" type="button" disabled={pending} onClick={() => void approve()}>
          {copy.approve}
        </button>
      ) : null}
    </article>
  );
}
