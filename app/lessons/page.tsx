import type { Metadata } from "next";
import Link from "next/link";
import { OutcomePill } from "@/components/type-pill";
import { copy } from "@/lib/copy";
import { formatDate } from "@/lib/format";
import { PROJECTS, projectBySlug } from "@/lib/projects";
import { one, withParams } from "@/lib/query";
import { listLessons } from "@/lib/store";
import type { LessonOutcome } from "@/lib/types";

export const metadata: Metadata = { title: copy.nav.lessons };

const OUTCOMES: Array<LessonOutcome | "all"> = ["all", "worked", "failed", "mixed"];

export default async function LessonsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const project = one(params.project);
  const outcome = one(params.outcome) || "all";
  const lessons = (await listLessons()).filter((item) => {
    if (project && item.projectSlug !== project) return false;
    if (outcome !== "all" && item.outcome !== outcome) return false;
    return true;
  });

  return (
    <div className="page">
      <p className="text-sm font-medium text-[var(--gold)]">{copy.studio}</p>
      <h1 className="mt-1 font-display text-4xl">{copy.lessonsTitle}</h1>
      <p className="mt-2 max-w-2xl text-[var(--ink-soft)]">{copy.lessonsLede}</p>
      <div className="mt-4 flex flex-wrap gap-2">
        {OUTCOMES.map((item) => (
          <Link
            key={item}
            href={withParams("/lessons", { project, outcome: item === "all" ? null : item })}
            className={outcome === item ? "chip is-on" : "chip"}
          >
            {item === "all" ? copy.outcomes.all : copy.outcomes[item]}
          </Link>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <Link href={withParams("/lessons", { outcome: outcome === "all" ? null : outcome })} className={!project ? "chip is-on" : "chip"}>
          {copy.allProjects}
        </Link>
        {PROJECTS.map((item) => (
          <Link
            key={item.slug}
            href={withParams("/lessons", { project: item.slug, outcome: outcome === "all" ? null : outcome })}
            className={project === item.slug ? "chip is-on" : "chip"}
          >
            {item.name}
          </Link>
        ))}
      </div>
      {lessons.length === 0 ? (
        <p className="mt-6 text-[var(--ink-soft)]">{copy.noLessons}</p>
      ) : (
        <div className="lesson-grid mt-6">
          {lessons.map((lesson) => (
            <article key={lesson.id} className="card p-4">
              <div className="flex flex-wrap items-center gap-2">
                <OutcomePill outcome={lesson.outcome} />
                <span className="text-sm text-[var(--ink-soft)]">{projectBySlug(lesson.projectSlug)?.name}</span>
                <span className="text-sm text-[var(--ink-soft)]">{formatDate(lesson.date)}</span>
              </div>
              <h2 className="mt-2 font-display text-2xl">
                <Link href={`/documents/${lesson.documentId}`} className="no-underline">
                  {lesson.title}
                </Link>
              </h2>
              <p className="mt-2 text-sm leading-6">{lesson.context}</p>
              <p className="mt-3 rounded-xl bg-[#f7f4ee] p-3 text-sm leading-6">{lesson.recommendation}</p>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
