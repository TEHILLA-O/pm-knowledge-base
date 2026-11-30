import type { Metadata } from "next";
import Link from "next/link";
import { copy, countPhrase } from "@/lib/copy";
import { PROJECTS } from "@/lib/projects";
import { listDocuments } from "@/lib/store";

export const metadata: Metadata = { title: copy.nav.projects };

export default async function ProjectsPage() {
  const documents = await listDocuments();
  return (
    <div className="page">
      <p className="text-sm font-medium text-[var(--gold)]">{copy.studio}</p>
      <h1 className="mt-1 font-display text-4xl">{copy.projectsTitle}</h1>
      <p className="mt-2 max-w-2xl text-[var(--ink-soft)]">{copy.projectsLede}</p>
      <div className="project-grid mt-6">
        {PROJECTS.map((project) => {
          const notes = documents.filter((doc) => doc.projectSlug === project.slug);
          const decisions = notes.reduce((sum, doc) => sum + doc.decisions.length, 0);
          const lessons = notes.reduce((sum, doc) => sum + doc.lessons.length, 0);
          return (
            <Link key={project.slug} href={`/projects/${project.slug}`} className="card lift p-4 no-underline">
              <span className="pill tint-ink">{project.industry}</span>
              <h2 className="mt-3 font-display text-3xl">{project.name}</h2>
              <p className="text-sm text-[var(--ink-soft)]">{project.client}</p>
              <p className="mt-3 text-sm leading-6">{project.summary}</p>
              <p className="mt-3 text-sm text-[var(--ink-soft)]">
                {countPhrase(notes.length, "note", "notes")} · {countPhrase(decisions, "decision", "decisions")} · {countPhrase(lessons, "lesson", "lessons")}
              </p>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
