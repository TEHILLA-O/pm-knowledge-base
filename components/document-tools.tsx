"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import * as Dialog from "@radix-ui/react-dialog";
import { toast } from "sonner";
import { BookmarkButton } from "@/components/bookmarks";
import { copy } from "@/lib/copy";
import type { SourceKind } from "@/lib/types";

export function ShareDialog({
  documentId,
  title,
  summary,
}: {
  documentId: string;
  title: string;
  summary: string;
}) {
  const [channel, setChannel] = useState<"slack" | "email">("slack");
  const [recipient, setRecipient] = useState("#studio");
  const [subject, setSubject] = useState(title);
  const [body, setBody] = useState(`${summary}\n\nFrom the Marlow Studio library.`);
  const [pending, setPending] = useState(false);

  async function save() {
    setPending(true);
    try {
      const response = await fetch("/api/drafts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ channel, recipient, subject, body, documentId }),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(data.error || "failed");
      toast(copy.draftSaved);
    } catch (error) {
      toast(error instanceof Error ? error.message : "The draft could not be saved.");
    } finally {
      setPending(false);
    }
  }

  return (
    <Dialog.Root>
      <Dialog.Trigger className="btn btn-ghost">{copy.share}</Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="dialog-overlay" />
        <Dialog.Content className="dialog-content" aria-describedby={undefined}>
          <Dialog.Title className="font-display text-3xl">{copy.draftTitle}</Dialog.Title>
          <p className="mt-2 text-sm text-[var(--ink-soft)]">{copy.draftHelp}</p>
          <form
            className="mt-4 space-y-3"
            onSubmit={(event) => {
              event.preventDefault();
              void save();
            }}
          >
            <fieldset>
              <legend className="text-sm">{copy.channel}</legend>
              <div className="mt-2 flex gap-2">
                <label className="chip">
                  <input type="radio" name="channel" className="mr-2" checked={channel === "slack"} onChange={() => setChannel("slack")} />
                  {copy.slack}
                </label>
                <label className="chip">
                  <input type="radio" name="channel" className="mr-2" checked={channel === "email"} onChange={() => setChannel("email")} />
                  {copy.email}
                </label>
              </div>
            </fieldset>
            <label className="block text-sm">
              {copy.recipient}
              <input className="field mt-1" value={recipient} onChange={(event) => setRecipient(event.target.value)} placeholder={channel === "email" ? copy.emailHint : copy.slackHint} />
            </label>
            <label className="block text-sm">
              {copy.subject}
              <input className="field mt-1" value={subject} onChange={(event) => setSubject(event.target.value)} />
            </label>
            <label className="block text-sm">
              {copy.message}
              <textarea className="textarea mt-1" value={body} onChange={(event) => setBody(event.target.value)} />
            </label>
            <div className="flex justify-end gap-2">
              <Dialog.Close className="btn btn-quiet">{copy.close}</Dialog.Close>
              <button className="btn btn-primary" type="submit" disabled={pending}>
                {copy.saveDraft}
              </button>
            </div>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export function RemoveDialog({ id, source }: { id: string; source: SourceKind }) {
  const router = useRouter();
  if (source === "seed") return null;
  return (
    <Dialog.Root>
      <Dialog.Trigger className="btn btn-danger">{copy.remove}</Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="dialog-overlay" />
        <Dialog.Content className="dialog-content" aria-describedby={undefined}>
          <Dialog.Title className="font-display text-3xl">{copy.removeConfirm}</Dialog.Title>
          <p className="mt-2 text-sm text-[var(--ink-soft)]">{copy.removeSeed}</p>
          <div className="mt-4 flex justify-end gap-2">
            <Dialog.Close className="btn btn-quiet">{copy.cancel}</Dialog.Close>
            <button
              className="btn btn-danger"
              type="button"
              onClick={async () => {
                const response = await fetch(`/api/documents/${id}`, { method: "DELETE" });
                const data = (await response.json()) as { error?: string };
                if (!response.ok) {
                  toast(data.error || "The note could not be removed.");
                  return;
                }
                router.push("/knowledge");
                router.refresh();
              }}
            >
              {copy.remove}
            </button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export function DocumentTools({
  id,
  title,
  summary,
  source,
  canWrite = false,
}: {
  id: string;
  title: string;
  summary: string;
  source: SourceKind;
  canWrite?: boolean;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <BookmarkButton id={id} />
      {canWrite ? <ShareDialog documentId={id} title={title} summary={summary} /> : <span className="text-sm text-[var(--ink-soft)]">{copy.readOnlyAction}</span>}
      {canWrite ? <RemoveDialog id={id} source={source} /> : null}
    </div>
  );
}

export function ScrollPassage({ id }: { id?: string }) {
  useEffect(() => {
    if (!id) return;
    document.getElementById(id)?.scrollIntoView({ block: "center" });
  }, [id]);
  return null;
}
