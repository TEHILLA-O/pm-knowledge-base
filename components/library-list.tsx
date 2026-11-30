"use client";

import Link from "next/link";
import { BookmarkButton, useBookmarks } from "@/components/bookmarks";
import { TypePill } from "@/components/type-pill";
import { copy, sourceLabel } from "@/lib/copy";
import type { LibraryItem } from "@/lib/present";

export function DocumentList({
  items,
  tab,
  recentFallback,
}: {
  items: LibraryItem[];
  tab: string;
  recentFallback?: boolean;
}) {
  const bookmarks = useBookmarks();
  const shown = tab === "bookmarks" ? items.filter((item) => bookmarks.has(item.id)) : items;
  if (shown.length === 0) {
    return <p className="text-[var(--ink-soft)]">{tab === "bookmarks" ? copy.emptyBookmarks : copy.noDocuments}</p>;
  }
  return (
    <div>
      {recentFallback ? <p className="mb-3 text-sm text-[var(--ink-soft)]">{copy.emptyRecent}</p> : null}
      <ul className="flex flex-col gap-2">
        {shown.map((item) => (
          <li key={item.id} className="card lift flex items-start gap-3 p-3 sm:p-4">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <TypePill type={item.type} />
                {item.projectName ? <span className="text-sm text-[var(--ink-soft)]">{item.projectName}</span> : null}
                <span className="text-sm text-[var(--ink-soft)]">{item.dateLabel}</span>
              </div>
              <Link href={`/documents/${item.id}`} className="mt-1 block font-display text-xl text-[var(--ink)] no-underline">
                {item.title}
              </Link>
              <p className="mt-1 line-clamp-2 text-sm leading-6 text-[var(--ink-soft)]">{item.summary}</p>
              <p className="mt-2 text-xs text-[var(--ink-soft)]">{sourceLabel(item.source)}</p>
            </div>
            <BookmarkButton id={item.id} />
          </li>
        ))}
      </ul>
    </div>
  );
}

export type HitItem = {
  passageId: string;
  documentId: string;
  title: string;
  projectName: string | null;
  type: LibraryItem["type"];
  excerpt: string;
};

function Highlight({ text, query }: { text: string; query: string }) {
  const tokens = query
    .toLowerCase()
    .split(/\s+/)
    .filter((token) => token.length > 2);
  if (tokens.length === 0) return <>{text}</>;
  const parts = text.split(new RegExp(`(${tokens.map((token) => token.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})`, "ig"));
  return (
    <>
      {parts.map((part, index) =>
        tokens.some((token) => token.toLowerCase() === part.toLowerCase()) ? (
          <mark key={`${part}-${index}`} className="mark">
            {part}
          </mark>
        ) : (
          <span key={`${part}-${index}`}>{part}</span>
        ),
      )}
    </>
  );
}

export function HitList({ hits, query, tab }: { hits: HitItem[]; query: string; tab: string }) {
  const bookmarks = useBookmarks();
  const shown = tab === "bookmarks" ? hits.filter((hit) => bookmarks.has(hit.documentId)) : hits;
  if (shown.length === 0) {
    return <p className="text-[var(--ink-soft)]">{tab === "bookmarks" ? copy.emptyBookmarks : copy.emptySearch}</p>;
  }
  return (
    <ul className="flex flex-col gap-2">
      {shown.map((hit) => (
        <li key={hit.passageId} className="card p-4">
          <div className="flex flex-wrap items-center gap-2">
            <TypePill type={hit.type} />
            {hit.projectName ? <span className="text-sm text-[var(--ink-soft)]">{hit.projectName}</span> : null}
          </div>
          <Link href={`/documents/${hit.documentId}?passage=${hit.passageId}#${hit.passageId}`} className="mt-1 block font-display text-xl no-underline">
            {hit.title}
          </Link>
          <p className="mt-2 text-sm leading-6 text-[var(--ink-soft)]">
            <Highlight text={hit.excerpt} query={query} />
          </p>
        </li>
      ))}
    </ul>
  );
}
