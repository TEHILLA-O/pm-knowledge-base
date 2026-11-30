import type { ReactNode } from "react";
import { StatusPill, OutcomePill } from "@/components/type-pill";
import { copy } from "@/lib/copy";

const LABELS = ["Title", "Status", "Date", "Owner", "Rationale", "Outcome", "Context", "Recommendation", "Likelihood", "Impact", "Mitigation"] as const;

function Field({ label, value }: { label: string; value: string }) {
  const name = label.toLowerCase();
  const display = (copy.fields as Record<string, string>)[name] ?? label;
  if (name === "status" && value in copy.statuses) {
    return (
      <div className="mt-2 flex items-center gap-2 text-sm">
        <span className="w-28 text-[var(--ink-soft)]">{display}</span>
        <StatusPill status={value as keyof typeof copy.statuses} />
      </div>
    );
  }
  if (name === "outcome" && (value === "worked" || value === "failed" || value === "mixed")) {
    return (
      <div className="mt-2 flex items-center gap-2 text-sm">
        <span className="w-28 text-[var(--ink-soft)]">{display}</span>
        <OutcomePill outcome={value} />
      </div>
    );
  }
  return (
    <p className="mt-2 grid gap-1 text-sm sm:grid-cols-[7rem_minmax(0,1fr)]">
      <span className="text-[var(--ink-soft)]">{display}</span>
      <span>{value}</span>
    </p>
  );
}

export function Markdown({ text }: { text: string }) {
  const lines = text.split(/\r?\n/);
  const blocks: ReactNode[] = [];
  let list: string[] = [];
  let ordered = false;
  let paragraph: string[] = [];

  const flushParagraph = () => {
    if (paragraph.length === 0) return;
    blocks.push(
      <p key={`p-${blocks.length}`} className="mt-3 leading-7">
        {paragraph.join(" ")}
      </p>,
    );
    paragraph = [];
  };
  const flushList = () => {
    if (list.length === 0) return;
    const items = list;
    blocks.push(
      ordered ? (
        <ol key={`ol-${blocks.length}`} className="mt-3 list-decimal space-y-1 pl-5">
          {items.map((item, index) => (
            <li key={`${index}-${item}`}>{item}</li>
          ))}
        </ol>
      ) : (
        <ul key={`ul-${blocks.length}`} className="mt-3 list-disc space-y-1 pl-5">
          {items.map((item, index) => (
            <li key={`${index}-${item}`}>{item}</li>
          ))}
        </ul>
      ),
    );
    list = [];
  };

  lines.forEach((raw) => {
    const line = raw.trim();
    if (!line) {
      flushParagraph();
      flushList();
      return;
    }
    const heading = /^(#{1,3})\s+(.*)$/.exec(line);
    if (heading) {
      flushParagraph();
      flushList();
      const Tag = heading[1].length === 1 ? "h2" : heading[1].length === 2 ? "h3" : "h4";
      blocks.push(
        <Tag key={`h-${blocks.length}`} className="font-display text-2xl">
          {heading[2]}
        </Tag>,
      );
      return;
    }
    const field = /^([A-Za-z]+):\s+(.+)$/.exec(line);
    if (field && LABELS.includes(field[1] as (typeof LABELS)[number])) {
      flushParagraph();
      flushList();
      blocks.push(<Field key={`f-${blocks.length}`} label={field[1]} value={field[2]} />);
      return;
    }
    if (line.startsWith("* ")) {
      flushParagraph();
      if (ordered && list.length) flushList();
      ordered = false;
      list.push(line.slice(2));
      return;
    }
    const numbered = /^(\d+)\.\s+(.*)$/.exec(line);
    if (numbered) {
      flushParagraph();
      if (!ordered && list.length) flushList();
      ordered = true;
      list.push(numbered[2]);
      return;
    }
    flushList();
    paragraph.push(line);
  });
  flushParagraph();
  flushList();

  return <div className="prose">{blocks}</div>;
}
