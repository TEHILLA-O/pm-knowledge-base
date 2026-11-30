import type { Metadata } from "next";
import { DraftCard } from "@/components/draft-card";
import { copy } from "@/lib/copy";
import { listDrafts } from "@/lib/store";

export const metadata: Metadata = { title: copy.outboxTitle };

export default async function DraftsPage() {
  const drafts = await listDrafts();
  return (
    <div className="page space-y-4">
      <header>
        <h1 className="font-display text-4xl">{copy.outboxTitle}</h1>
        <p className="mt-2 max-w-2xl text-[var(--ink-soft)]">{copy.outboxLede}</p>
      </header>
      {drafts.length === 0 ? <p className="text-[var(--ink-soft)]">{copy.outboxEmpty}</p> : drafts.map((draft) => <DraftCard key={draft.id} draft={draft} />)}
    </div>
  );
}
