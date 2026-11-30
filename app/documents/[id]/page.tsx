import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DocumentTools, ScrollPassage } from "@/components/document-tools";
import { Markdown } from "@/components/markdown";
import { OutcomePill, StatusPill, TypePill } from "@/components/type-pill";
import { currentAccess } from "@/lib/access";
import { copy, sourceLabel } from "@/lib/copy";
import { formatDate } from "@/lib/format";
import { projectBySlug } from "@/lib/projects";
import { one } from "@/lib/query";
import { getDocument } from "@/lib/store";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  return { title: (await getDocument(id))?.title ?? copy.nav.knowledge };
}

export default async function DocumentPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { id } = await params;
  const passage = one((await searchParams).passage);
  const document = await getDocument(id);
  if (!document) notFound();
  const canWrite = (await currentAccess()) === "admin";
  const project = projectBySlug(document.projectSlug);

  return (
    <article className="page">
      <ScrollPassage id={passage} />
      <Link href="/knowledge" className="text-sm no-underline">
        {copy.backKnowledge}
      </Link>
      <header className="mt-4">
        <div className="flex flex-wrap items-center gap-2">
          <TypePill type={document.type} />
          {project ? (
            <Link href={`/projects/${project.slug}`} className="text-sm no-underline">
              {project.name}
            </Link>
          ) : null}
          <span className="text-sm text-[var(--ink-soft)]">{formatDate(document.createdAt)}</span>
          <span className="text-sm text-[var(--ink-soft)]">{sourceLabel(document.source)}</span>
        </div>
        <h1 className="mt-3 font-display text-4xl">{document.title}</h1>
        <p className="mt-3 max-w-3xl text-lg leading-7">{document.summary}</p>
        <div className="mt-4">
          <DocumentTools id={document.id} title={document.title} summary={document.summary} source={document.source} canWrite={canWrite} />
        </div>
        {document.tags.length > 0 ? (
          <ul className="mt-4 flex flex-wrap gap-2" aria-label={copy.tags}>
            {document.tags.map((tag) => (
              <li key={tag}>
                <Link href={`/knowledge?tag=${tag}`} className="pill tint-ink no-underline">
                  {tag}
                </Link>
              </li>
            ))}
          </ul>
        ) : null}
      </header>

      {document.decisions.length > 0 ? (
        <section className="mt-8">
          <h2 className="font-display text-2xl">{copy.extractedDecisions}</h2>
          <ul className="mt-3 space-y-2">
            {document.decisions.map((decision) => (
              <li key={decision.id} className="card p-4">
                <StatusPill status={decision.status} />
                <h3 className="mt-2 font-display text-xl">{decision.title}</h3>
                <p className="mt-1 text-sm text-[var(--ink-soft)]">
                  {formatDate(decision.date)}
                  {decision.owner ? ` · ${decision.owner}` : ""}
                </p>
                <p className="mt-2 text-sm leading-6">{decision.rationale}</p>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {document.lessons.length > 0 ? (
        <section className="mt-8">
          <h2 className="font-display text-2xl">{copy.extractedLessons}</h2>
          <ul className="mt-3 space-y-2">
            {document.lessons.map((lesson) => (
              <li key={lesson.id} className="card p-4">
                <OutcomePill outcome={lesson.outcome} />
                <h3 className="mt-2 font-display text-xl">{lesson.title}</h3>
                <p className="mt-2 text-sm leading-6">{lesson.recommendation}</p>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className="card mt-8 p-4 sm:p-6">
        <Markdown text={document.text} />
      </section>

      <section className="mt-8">
        <h2 className="font-display text-2xl">{copy.passages}</h2>
        <div className="mt-3 space-y-2">
          {document.passages.map((item) => (
            <article key={item.id} id={item.id} className={item.id === passage ? "passage is-current card p-4" : "passage card p-4"}>
              {item.heading ? <h3 className="font-display text-lg">{item.heading}</h3> : null}
              <p className="mt-1 whitespace-pre-wrap text-sm leading-6">{item.text}</p>
            </article>
          ))}
        </div>
      </section>
    </article>
  );
}
