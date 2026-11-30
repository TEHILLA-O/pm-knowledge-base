import Link from "next/link";
import { AlertTriangle, FileText, Lightbulb, ListChecks, Scale } from "lucide-react";
import { AskPanel } from "@/components/ask-panel";
import { DocumentList } from "@/components/library-list";
import { Glance } from "@/components/glance";
import { acceptedLabel, copy, industryLabel, team, weekLabel } from "@/lib/copy";
import { toLibraryItem } from "@/lib/present";
import { buildStats, glanceBuckets } from "@/lib/stats";
import { listDocuments } from "@/lib/store";

const ICONS = {
  project_doc: FileText,
  decision: Scale,
  lesson: Lightbulb,
  risk: AlertTriangle,
  practice: ListChecks,
};

export default async function HomePage() {
  const documents = await listDocuments();
  const stats = buildStats(documents);
  const glance = glanceBuckets(documents);
  const recent = documents.slice(0, 5).map(toLibraryItem);
  const cards = [
    { key: "documents", label: copy.stats.documents, value: stats.documents, sub: weekLabel(stats.addedThisWeek), tint: "tint-violet" },
    { key: "decisions", label: copy.stats.decisions, value: stats.decisions, sub: acceptedLabel(stats.accepted), tint: "tint-green" },
    { key: "lessons", label: copy.stats.lessons, value: stats.lessons, sub: copy.lessonsSub, tint: "tint-amber" },
    { key: "projects", label: copy.stats.projects, value: stats.projects, sub: industryLabel(stats.industries), tint: "tint-blue" },
  ] as const;

  return (
    <div className="page dash-wrap">
      <div className="dash">
        <header className="dash-intro flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-[var(--gold)]">{copy.studio}</p>
            <h1 className="mt-1 max-w-3xl font-display text-4xl leading-tight sm:text-5xl">{copy.product}</h1>
            <p className="mt-3 max-w-2xl text-[var(--ink-soft)]">{copy.lede}</p>
            <ol className="mt-4 flex flex-wrap items-center gap-2 text-sm text-[var(--ink-soft)]">
              {copy.steps.map((step, index) => (
                <li key={step} className="flex items-center gap-2">
                  <span className="grid h-6 w-6 place-items-center rounded-full bg-white text-xs">{index + 1}</span>
                  {step}
                  {index < copy.steps.length - 1 ? <span aria-hidden>·</span> : null}
                </li>
              ))}
            </ol>
          </div>
          <div className="flex items-center" aria-label={`${copy.teamLabel}: ${team.map((person) => person.name).join(", ")}`}>
            {team.slice(0, 4).map((person, index) => (
              <span
                key={person.name}
                className="avatar"
                style={{ background: ["#f0d7a2", "#d9e7fb", "#f7d6cf", "#d9f0e3"][index], marginLeft: index === 0 ? 0 : -8 }}
                title={person.name}
              >
                {person.initials}
              </span>
            ))}
            <span className="avatar bg-[#efe7d4]" style={{ marginLeft: -8 }} aria-hidden>
              +2
            </span>
          </div>
        </header>

        <section className="dash-stats stats-grid" aria-label={copy.stats.documents}>
          {cards.map((card) => (
            <article key={card.key} className={`stat ${card.tint}`}>
              <p className="text-sm">{card.label}</p>
              <b>{card.value}</b>
              <p className="mt-2 text-sm">{card.sub}</p>
            </article>
          ))}
        </section>

        <section className="dash-browse">
          <div className="mb-3 flex items-end justify-between gap-3">
            <h2 className="font-display text-2xl">{copy.browse}</h2>
            <Link href="/knowledge" className="text-sm no-underline">
              {copy.viewAll}
            </Link>
          </div>
          <div className="cat-grid">
            {glance.map((bucket) => {
              const Icon = ICONS[bucket.id as keyof typeof ICONS];
              return (
                <Link key={bucket.id} href={`/knowledge?type=${bucket.id}`} className="card lift p-3 no-underline">
                  <span className="icon-bubble" style={{ color: bucket.color }}>
                    <Icon size={18} aria-hidden />
                  </span>
                  <span className="mt-3 block font-display text-3xl nums">{bucket.count}</span>
                  <span className="mt-1 block text-sm text-[var(--ink-soft)]">{bucket.label}</span>
                </Link>
              );
            })}
          </div>
          <div className="mt-6">
            <div className="mb-3 flex items-end justify-between">
              <h2 className="font-display text-2xl">{copy.recent}</h2>
              <Link href="/knowledge?tab=recent" className="text-sm no-underline">
                {copy.viewAll}
              </Link>
            </div>
            <DocumentList items={recent} tab="library" />
          </div>
        </section>

        <div className="dash-ask">
          <AskPanel compact />
        </div>
        <div className="dash-glance">
          <Glance buckets={glance} total={documents.length} />
        </div>
      </div>
    </div>
  );
}
