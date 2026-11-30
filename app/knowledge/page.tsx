import type { Metadata } from "next";
import Link from "next/link";
import { DocumentList, HitList } from "@/components/library-list";
import { ProjectFilter } from "@/components/project-filter";
import { SearchBox } from "@/components/search-box";
import { excerpt } from "@/lib/answer";
import { copy } from "@/lib/copy";
import { toLibraryItem } from "@/lib/present";
import { filterLibrary, one, typesForFilter, withParams } from "@/lib/query";
import { searchPassages } from "@/lib/search";
import { listDocuments } from "@/lib/store";

export const metadata: Metadata = { title: copy.nav.knowledge };

const TABS = [
  { id: "library", label: copy.tabs.library },
  { id: "recent", label: copy.tabs.recent },
  { id: "bookmarks", label: copy.tabs.bookmarks },
] as const;

export default async function KnowledgePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const q = one(params.q).trim();
  const type = one(params.type);
  const project = one(params.project);
  const tag = one(params.tag);
  const tab = one(params.tab) || "library";
  const preserve = new URLSearchParams();
  if (type) preserve.set("type", type);
  if (project) preserve.set("project", project);
  if (tag) preserve.set("tag", tag);
  if (tab && tab !== "library") preserve.set("tab", tab);

  const documents = await listDocuments();
  const filtered = filterLibrary(documents.map(toLibraryItem), { type, project, tag, tab });
  const found = q
    ? await searchPassages(q, { projectSlug: project || null, types: typesForFilter(type) })
    : null;
  const hits =
    found?.hits
      .filter((hit) => !tag || documents.find((doc) => doc.id === hit.documentId)?.tags.includes(tag))
      .map((hit) => ({
        passageId: hit.passageId,
        documentId: hit.documentId,
        title: hit.title,
        projectName: hit.projectName,
        type: hit.type,
        excerpt: excerpt(hit.text, q, 160),
      })) ?? [];

  return (
    <div className="page space-y-5">
      <header>
        <p className="text-sm font-medium text-[var(--gold)]">{copy.studio}</p>
        <h1 className="mt-1 font-display text-4xl">{copy.nav.knowledge}</h1>
        <p className="mt-2 max-w-2xl text-[var(--ink-soft)]">{copy.lede}</p>
      </header>
      <SearchBox initial={q} preserve={preserve.toString()} />
      <div className="flex flex-wrap items-center gap-2">
        <ProjectFilter
          value={project || "all"}
          base={{ type, tag, tab: tab === "library" ? "" : tab, q }}
        />
        {(["all", "project_doc", "decision", "lesson", "risk", "practice"] as const).map((item) => {
          const label = item === "all" ? copy.allTypes : copy.categories[item];
          const href = withParams("/knowledge", {
            q,
            project,
            tag,
            tab: tab === "library" ? null : tab,
            type: item === "all" ? null : item,
          });
          const on = (item === "all" && !type) || type === item;
          return (
            <Link key={item} href={href} className={on ? "chip is-on" : "chip"} aria-current={on ? "page" : undefined}>
              {label}
            </Link>
          );
        })}
      </div>
      <nav className="tabs-list" aria-label={copy.tabs.library}>
        {TABS.map((item) => {
          const on = tab === item.id || (item.id === "library" && !one(params.tab));
          return (
            <Link
              key={item.id}
              href={withParams("/knowledge", {
                q,
                type,
                project,
                tag,
                tab: item.id === "library" ? null : item.id,
              })}
              className={on ? "tabs-trigger is-on" : "tabs-trigger"}
              aria-current={on ? "page" : undefined}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>
      {q ? (
        <HitList hits={hits} query={q} tab={tab} />
      ) : (
        <DocumentList items={filtered.items} tab={tab} recentFallback={tab === "recent" && filtered.recentFallback} />
      )}
    </div>
  );
}
