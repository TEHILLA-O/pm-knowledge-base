import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DocumentList } from "@/components/library-list";
import { OutcomePill, StatusPill } from "@/components/type-pill";
import { copy, countPhrase } from "@/lib/copy";
import { formatDate } from "@/lib/format";
import { projectBySlug } from "@/lib/projects";
import { toLibraryItem } from "@/lib/present";
import { listDocuments } from "@/lib/store";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const project = projectBySlug(slug);
  return { title: project?.name ?? copy.nav.projects };
}

export default async function ProjectPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const project = projectBySlug(slug);
  if (!project) notFound();
  const notes = (await listDocuments()).filter((doc) => doc.projectSlug === slug);
  const decisions = notes.flatMap((doc) => doc.decisions.map((decision) => ({ ...decision, documentTitle: doc.title })));
  const lessons = notes.flatMap((doc) => doc.lessons.map((lesson) => ({ ...lesson, documentTitle: doc.title })));

  return (
    <div className="page space-y-8">
      <div>
        <Link href="/projects" className="text-sm no-underline">
          {copy.backProjects}
        </Link>
        <p className="mt-3 text-sm font-medium text-[var(--gold)]">{project.industry}</p>
        <h1 className="mt-1 font-display text-4xl">{project.name}</h1>
        <p className="text-[var(--ink-soft)]">{project.client}</p>
        <p className="mt-3 max-w-2xl">{project.summary}</p>
      </div>
      <section>
        <h2 className="font-display text-2xl">{copy.documents}</h2>
        <div className="mt-3">
          <DocumentList items={notes.map(toLibraryItem)} tab="library" />
        </div>
      </section>
      <section>
        <h2 className="font-display text-2xl">{copy.nav.decisions}</h2>
        {decisions.length === 0 ? (
          <p className="mt-2 text-[var(--ink-soft)]">{copy.noDecisions}</p>
        ) : (
          <ul className="mt-3 space-y-2">
            {decisions.map((decision) => (
              <li key={decision.id} className="card p-4">
                <StatusPill status={decision.status} />
                <h3 className="mt-2 font-display text-xl">
                  <Link href={`/documents/${decision.documentId}`} className="no-underline">
                    {decision.title}
                  </Link>
                </h3>
                <p className="mt-1 text-sm text-[var(--ink-soft)]">
                  {formatDate(decision.date)}
                  {decision.owner ? ` · ${decision.owner}` : ""}
                </p>
                <p className="mt-2 text-sm leading-6">{decision.rationale}</p>
              </li>
            ))}
          </ul>
        )}
      </section>
      <section>
        <h2 className="font-display text-2xl">{copy.nav.lessons}</h2>
        {lessons.length === 0 ? (
          <p className="mt-2 text-[var(--ink-soft)]">{copy.noLessons}</p>
        ) : (
          <ul className="mt-3 space-y-2">
            {lessons.map((lesson) => (
              <li key={lesson.id} className="card p-4">
                <OutcomePill outcome={lesson.outcome} />
                <h3 className="mt-2 font-display text-xl">
                  <Link href={`/documents/${lesson.documentId}`} className="no-underline">
                    {lesson.title}
                  </Link>
                </h3>
                <p className="mt-2 text-sm leading-6">{lesson.recommendation}</p>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-3 text-sm text-[var(--ink-soft)]">{countPhrase(notes.length, "note in this project", "notes in this project")}</p>
      </section>
    </div>
  );
}
