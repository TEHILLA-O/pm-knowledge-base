"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import { copy } from "@/lib/copy";

export function SearchBox({ initial, preserve }: { initial: string; preserve: string }) {
  const router = useRouter();
  const [value, setValue] = useState(initial);
  const [seen, setSeen] = useState(initial);
  const [editing, setEditing] = useState(false);
  if (initial !== seen) {
    setSeen(initial);
    if (!editing) setValue(initial);
  }

  useEffect(() => {
    if (value === initial) return;
    const handle = window.setTimeout(() => {
      const params = new URLSearchParams(preserve);
      const trimmed = value.trim();
      if (trimmed) params.set("q", trimmed);
      else params.delete("q");
      const next = params.toString();
      router.replace(next ? `/knowledge?${next}` : "/knowledge", { scroll: false });
    }, 240);
    return () => window.clearTimeout(handle);
  }, [value, initial, preserve, router]);

  const hidden = [...new URLSearchParams(preserve).entries()];

  return (
    <form action="/knowledge" className="flex flex-col gap-2 sm:flex-row" role="search">
      <label className="sr-only" htmlFor="library-search">
        {copy.searchPlaceholder}
      </label>
      <div className="relative min-w-0 flex-1">
        <Search size={16} aria-hidden className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--ink-soft)]" />
        <input
          id="library-search"
          name="q"
          className="field"
          style={{ paddingLeft: "2.2rem" }}
          placeholder={copy.searchPlaceholder}
          value={value}
          onFocus={() => setEditing(true)}
          onBlur={() => setEditing(false)}
          onChange={(event) => setValue(event.target.value)}
        />
      </div>
      {hidden.map(([key, item]) => (
        <input key={key} type="hidden" name={key} value={item} />
      ))}
      <button className="btn btn-primary" type="submit">
        {copy.searchButton}
      </button>
    </form>
  );
}
