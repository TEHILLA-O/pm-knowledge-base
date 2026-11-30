"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Upload } from "lucide-react";
import { TypePill } from "@/components/type-pill";
import { categorisedWith, copy } from "@/lib/copy";
import type { LibraryItem } from "@/lib/present";
import type { ProviderId } from "@/lib/types";

export function UploadPanel({ canWrite = false }: { canWrite?: boolean }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [result, setResult] = useState<{ document: LibraryItem; provider: ProviderId } | null>(null);

  async function onFile(file: File | null) {
    if (!file || pending) return;
    setPending(true);
    setResult(null);
    try {
      const body = new FormData();
      body.set("file", file);
      const response = await fetch("/api/documents", { method: "POST", body });
      const data = (await response.json()) as { document?: LibraryItem; provider?: ProviderId; error?: string };
      if (!response.ok || !data.document || !data.provider) throw new Error(data.error || "failed");
      setResult({ document: data.document, provider: data.provider });
      toast(copy.filed);
      router.refresh();
    } catch (error) {
      toast(error instanceof Error && error.message ? error.message : "The note could not be filed.");
    } finally {
      setPending(false);
    }
  }

  if (!canWrite) {
    return <p className="card p-4 text-sm leading-6">{copy.readOnlyAction}</p>;
  }

  return (
    <div>
      <label
        className="card block cursor-pointer p-6 text-center"
        onDragOver={(event) => event.preventDefault()}
        onDrop={(event) => {
          event.preventDefault();
          void onFile(event.dataTransfer.files[0] ?? null);
        }}
      >
        <input
          className="sr-only"
          type="file"
          accept=".pdf,.docx,.md,.markdown,.txt,application/pdf,text/plain,text/markdown"
          onChange={(event) => {
            void onFile(event.target.files?.[0] ?? null);
            event.target.value = "";
          }}
        />
        <span className="icon-bubble mx-auto bg-[#f6f1e6]">
          <Upload size={18} aria-hidden />
        </span>
        <span className="mt-3 block font-display text-2xl">{copy.dropTitle}</span>
        <span className="mx-auto mt-2 block max-w-md text-sm text-[var(--ink-soft)]">{copy.dropBody}</span>
        <span className="btn btn-primary mt-4">{pending ? copy.uploading : copy.chooseFile}</span>
      </label>
      <p className="mt-3 text-sm">
        <a className="underline" href="/samples/lumen-visit-notes.md">
          {copy.sampleLink}
        </a>
      </p>
      {result ? (
        <div className="card mt-4 p-4">
          <p className="text-sm text-[var(--ink-soft)]">{categorisedWith(result.provider)}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            <TypePill type={result.document.type} />
            {result.document.projectName ? <span className="pill tint-ink">{result.document.projectName}</span> : null}
            {result.document.tags.map((tag) => (
              <span key={tag} className="pill tint-ink">
                {tag}
              </span>
            ))}
          </div>
          <h3 className="mt-3 font-display text-2xl">{result.document.title}</h3>
          <p className="mt-2 text-sm leading-6 text-[var(--ink-soft)]">{result.document.summary}</p>
          <p className="mt-2 text-sm text-[var(--ink-soft)]">
            {result.document.decisionCount} decisions · {result.document.lessonCount} lessons
          </p>
          <Link className="btn btn-ghost mt-3" href={`/documents/${result.document.id}`}>
            {copy.viewDocument}
          </Link>
        </div>
      ) : null}
    </div>
  );
}

export function SyncButton({ canWrite = false }: { canWrite?: boolean }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [added, setAdded] = useState<string[] | null>(null);

  async function sync() {
    setPending(true);
    try {
      const response = await fetch("/api/sources/sync", { method: "POST" });
      const data = (await response.json()) as { added?: { title: string }[]; error?: string };
      if (!response.ok) throw new Error(data.error || "failed");
      setAdded((data.added ?? []).map((item) => item.title));
      toast(copy.syncDone);
      router.refresh();
    } catch {
      toast("The connectors could not be read.");
    } finally {
      setPending(false);
    }
  }

  if (!canWrite) return null;

  return (
    <div>
      <button className="btn btn-primary" type="button" onClick={() => void sync()} disabled={pending}>
        {pending ? copy.syncing : copy.syncAction}
      </button>
      {added ? (
        <div className="mt-3 text-sm">
          {added.length === 0 ? (
            <p>{copy.alreadyFiled}</p>
          ) : (
            <ul className="list-disc pl-5">
              {added.map((title) => (
                <li key={title}>{title}</li>
              ))}
            </ul>
          )}
        </div>
      ) : null}
    </div>
  );
}
