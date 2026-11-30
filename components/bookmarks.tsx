"use client";

import { Bookmark } from "lucide-react";
import { useMemo, useSyncExternalStore } from "react";
import * as Tooltip from "@radix-ui/react-tooltip";
import { copy } from "@/lib/copy";

const KEY = "marlow.bookmarks";

function subscribe(onStoreChange: () => void) {
  window.addEventListener("marlow-bookmarks", onStoreChange);
  window.addEventListener("storage", onStoreChange);
  return () => {
    window.removeEventListener("marlow-bookmarks", onStoreChange);
    window.removeEventListener("storage", onStoreChange);
  };
}

function snapshot() {
  return localStorage.getItem(KEY) ?? "[]";
}

export function useBookmarks() {
  const raw = useSyncExternalStore(subscribe, snapshot, () => "[]");
  const ids = useMemo(() => {
    try {
      const parsed = JSON.parse(raw) as unknown;
      return new Set(Array.isArray(parsed) ? parsed.filter((item) => typeof item === "string") : []);
    } catch {
      return new Set<string>();
    }
  }, [raw]);

  const toggle = (id: string) => {
    const next = new Set(ids);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    localStorage.setItem(KEY, JSON.stringify([...next]));
    window.dispatchEvent(new Event("marlow-bookmarks"));
  };

  return { has: (id: string) => ids.has(id), toggle, ids };
}

export function BookmarkButton({ id }: { id: string }) {
  const bookmarks = useBookmarks();
  const on = bookmarks.has(id);
  return (
    <Tooltip.Root>
      <Tooltip.Trigger asChild>
        <button
          type="button"
          className="btn btn-quiet"
          aria-pressed={on}
          aria-label={on ? copy.bookmarked : copy.bookmark}
          onClick={() => bookmarks.toggle(id)}
        >
          <Bookmark size={16} aria-hidden fill={on ? "currentColor" : "none"} />
        </button>
      </Tooltip.Trigger>
      <Tooltip.Portal>
        <Tooltip.Content className="tooltip" sideOffset={6}>
          {on ? copy.bookmarked : copy.bookmark}
        </Tooltip.Content>
      </Tooltip.Portal>
    </Tooltip.Root>
  );
}
