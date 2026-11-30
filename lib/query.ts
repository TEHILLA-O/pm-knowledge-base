import type { LibraryItem } from "@/lib/present";
import { DOC_TYPES, type DocType } from "@/lib/types";

export function one(value: string | string[] | undefined): string {
  return Array.isArray(value) ? (value[0] ?? "") : (value ?? "");
}

export function typesForFilter(value: string | null | undefined): DocType[] | null {
  if (!value || value === "all") return null;
  if (value === "practice") return ["process", "template"];
  if ((DOC_TYPES as readonly string[]).includes(value)) return [value as DocType];
  return null;
}

export function filterLibrary(
  items: LibraryItem[],
  params: { type?: string; project?: string; tag?: string; tab?: string },
  now = Date.now(),
): { items: LibraryItem[]; recentFallback: boolean } {
  const types = typesForFilter(params.type);
  let next = items.filter((item) => {
    if (params.project && item.projectSlug !== params.project) return false;
    if (types && !types.includes(item.type)) return false;
    if (params.tag && !item.tags.includes(params.tag)) return false;
    return true;
  });
  let recentFallback = false;
  if (params.tab === "recent") {
    const cutoff = now - 21 * 24 * 60 * 60 * 1000;
    const fresh = next.filter((item) => Date.parse(item.createdAt) >= cutoff);
    if (fresh.length >= 3) next = fresh;
    else {
      next = [...next].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 6);
      recentFallback = true;
    }
  }
  return { items: next, recentFallback };
}

export function withParams(path: string, params: Record<string, string | null | undefined>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value) search.set(key, value);
  }
  const query = search.toString();
  return query ? `${path}?${query}` : path;
}
