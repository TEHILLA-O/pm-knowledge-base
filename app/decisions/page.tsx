import type { Metadata } from "next";
import Link from "next/link";
import { StatusPill } from "@/components/type-pill";
import { copy } from "@/lib/copy";
import { formatDate, formatMonth } from "@/lib/format";
import { PROJECTS, projectBySlug } from "@/lib/projects";
import { one, withParams } from "@/lib/query";
import { listDecisions, listDocuments } from "@/lib/store";
import type { DecisionStatus } from "@/lib/types";

export const metadata: Metadata = { title: copy.nav.decisions };

const STATUSES: Array<DecisionStatus | "all"> = ["all", "accepted", "proposed", "superseded", "rejected"];

export default async function DecisionsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const project = one(params.project);
  const status = one(params.status) || "all";
  const byId = new Map((await listDocuments()).map((doc) => [doc.id, doc]));
  const decisions = (await listDecisions()).filter((item) => {
    if (project && item.projectSlug !== project) return false;
    if (status !== "all" && item.status !== status) return false;
    return true;
  });
  const groups: { label: string; items: typeof decisions }[] = [];
  for (const decision of decisions) {
    const label = decision.date ? formatMonth(decision.date) : copy.undated;
    const last = groups[groups.length - 1];
    if (!last || last.label !== label) groups.push({ label, items: [decision] });
    else last.items.push(decision);
  }

  return (
    <div className="page">
      <p className="text-sm font-medium text-[var(--gold)]">{copy.studio}</p>
      <h1 className="mt-1 font-display text-4xl">{copy.decisionsTitle}</h1>
      <p className="mt-2 max-w-2xl text-[var(--ink-soft)]">{copy.decisionsLede}</p>
      <div className="mt-4 flex flex-wrap gap-2">
        <Link href={withParams("/decisions", { status: status === "all" ? null : status })} className={!project ? "chip is-on" : "chip"}>
          {copy.allProjects}
        </Link>
        {PROJECTS.map((item) => (
          <Link
            key={item.slug}
            href={withParams("/decisions", { project: item.slug, status: status === "all" ? null : status })}
            className={project === item.slug ? "chip is-on" : "chip"}
          >
            {item.name}
          </Link>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {STATUSES.map((item) => (
          <Link
            key={item}
            href={withParams("/decisions", { project, status: item === "all" ? null : item })}
            className={status === item ? "chip is-on" : "chip"}
          >
            {copy.statuses[item]}
          </Link>
        ))}
      </div>
      {groups.length === 0 ? (
        <p className="mt-6 text-[var(--ink-soft)]">{copy.noDecisions}</p>
      ) : (
        <div className="mt-6 space-y-6">
          {groups.map((group) => (
            <section key={group.label}>
              <h2 className="font-display text-2xl">{group.label}</h2>
              <div className="timeline mt-3">
                {group.items.map((decision) => {
                  const doc = byId.get(decision.documentId);
                  return (
                    <article key={decision.id} className="card p-4" data-status={decision.status}>
                      <div className="flex flex-wrap items-center gap-2">
                        <StatusPill status={decision.status} />
                        <span className="text-sm text-[var(--ink-soft)]">{formatDate(decision.date)}</span>
                        {decision.owner ? <span className="text-sm text-[var(--ink-soft)]">{decision.owner}</span> : null}
                        <span className="text-sm text-[var(--ink-soft)]">{projectBySlug(decision.projectSlug)?.name}</span>
                      </div>
                      <h3 className="mt-2 font-display text-2xl">
                        <Link href={`/documents/${decision.documentId}`} className="no-underline">
                          {decision.title}
                        </Link>
                      </h3>
                      <p className="mt-2 text-sm leading-6">{decision.rationale}</p>
                      {doc ? <p className="mt-2 text-xs text-[var(--ink-soft)]">{doc.title}</p> : null}
                    </article>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
