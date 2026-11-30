import { PROJECTS } from "@/lib/projects";
import { clampText } from "@/lib/format";
import type {
  Categorisation,
  DecisionDraft,
  DecisionStatus,
  DocType,
  LessonDraft,
  LessonOutcome,
  Project,
} from "@/lib/types";

const H1_TYPES: { pattern: RegExp; type: DocType }[] = [
  { pattern: /^decision\b/i, type: "decision" },
  { pattern: /^lesson\b/i, type: "lesson" },
  { pattern: /^risk\b/i, type: "risk" },
  { pattern: /^template\b/i, type: "template" },
  { pattern: /^checklist\b/i, type: "template" },
  { pattern: /^process\b/i, type: "process" },
  { pattern: /^(discovery notes|brief|weekly update|research notes|notes)\b/i, type: "project_doc" },
];

const KEYWORD_TYPES: { type: DocType; pattern: RegExp; weight: number }[] = [
  { type: "decision", pattern: /\b(we decided|the team agreed|decision)\b/gi, weight: 2 },
  { type: "lesson", pattern: /\b(we learned|lesson learned|next time)\b/gi, weight: 2 },
  { type: "risk", pattern: /\b(mitigation|likelihood|risk register)\b/gi, weight: 2 },
  { type: "template", pattern: /\b(checklist|template)\b/gi, weight: 2 },
  { type: "process", pattern: /\b(this process|## steps)\b/gi, weight: 2 },
];

const TAG_RULES: { tag: string; pattern: RegExp }[] = [
  { tag: "security", pattern: /passkey|\bsms\b|sign in/i },
  { tag: "onboarding", pattern: /onboarding/i },
  { tag: "accessibility", pattern: /accessib|screen reader|text alternative/i },
  { tag: "vendors", pattern: /vendor|telematics|northsignal/i },
  { tag: "privacy", pattern: /privacy|\bprivate\b|names stay/i },
  { tag: "content", pattern: /editorial|headline|\bdraft/i },
  { tag: "delivery", pattern: /release|\bpilot\b|rollout/i },
  { tag: "research", pattern: /research|interview|consultation/i },
  { tag: "operations", pattern: /checklist|closeout|\bprocess\b/i },
  { tag: "risk", pattern: /\brisk\b|outage|fallback/i },
  { tag: "service", pattern: /clinic|patient|waiting room/i },
  { tag: "loyalty", pattern: /loyalty|\bpoints\b/i },
  { tag: "checkout", pattern: /checkout|\bbasket/i },
  { tag: "fleet", pattern: /fleet|depot|vehicle|dispatcher/i },
  { tag: "language", pattern: /plain language|plain sentence/i },
  { tag: "wellbeing", pattern: /wellbeing/i },
];

const FIELD_LINE = /^(title|status|date|owner|rationale|outcome|context|recommendation|likelihood|impact|mitigation)\s*:/i;

type Section = { heading: string; body: string };

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function countTerm(text: string, term: string): number {
  const match = text.match(new RegExp(`\\b${escapeRegExp(term)}\\b`, "gi"));
  return match?.length ?? 0;
}

export function splitSections(text: string): { h1: string | null; sections: Section[] } {
  const lines = text.split(/\r?\n/);
  let h1: string | null = null;
  const sections: Section[] = [];
  let current: Section | null = null;
  const buffer: string[] = [];

  const flush = () => {
    if (!current) return;
    current.body = buffer.join("\n").trim();
    sections.push(current);
    buffer.length = 0;
  };

  for (const line of lines) {
    const match = /^(#{1,3})\s+(.*)$/.exec(line.trim());
    if (match) {
      flush();
      const heading = match[2].trim();
      if (!h1 && match[1].length === 1) h1 = heading;
      current = { heading, body: "" };
      continue;
    }
    if (current) buffer.push(line);
  }
  flush();
  return { h1, sections };
}

function field(body: string, name: string): string | null {
  const match = body.match(new RegExp(`^${name}:\\s*(.+)$`, "im"));
  return match ? match[1].trim() : null;
}

function proseWithoutFields(body: string): string {
  return body
    .split(/\n/)
    .filter((line) => !FIELD_LINE.test(line.trim()) && !line.trim().startsWith("* ") && !/^\d+\.\s+/.test(line.trim()))
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();
}

const MONTHS: Record<string, string> = {
  jan: "01",
  feb: "02",
  mar: "03",
  apr: "04",
  may: "05",
  jun: "06",
  jul: "07",
  aug: "08",
  sep: "09",
  oct: "10",
  nov: "11",
  dec: "12",
};

export function parseHumanDate(value: string | null): string | null {
  if (!value) return null;
  const human = value.trim().match(/^(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})$/);
  if (human) {
    const month = MONTHS[human[2].slice(0, 3).toLowerCase()];
    if (!month) return null;
    return `${human[3]}-${month}-${human[1].padStart(2, "0")}`;
  }
  const iso = value.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return iso ? iso[0] : null;
}

function asStatus(value: string | null): DecisionStatus {
  const text = (value ?? "").toLowerCase();
  if (text.includes("supersed")) return "superseded";
  if (text.includes("reject")) return "rejected";
  if (text.includes("accept")) return "accepted";
  return "proposed";
}

function asOutcome(value: string | null): LessonOutcome {
  const text = (value ?? "").toLowerCase();
  if (text.includes("fail")) return "failed";
  if (text.includes("work")) return "worked";
  if (text.includes("mix")) return "mixed";
  return "mixed";
}

export function displayTitle(heading: string): string {
  return heading
    .replace(
      /^(Decision|Lesson|Risk register|Risk|Template|Checklist|Process|Discovery notes|Brief|Weekly update|Research notes|Notes)\s*:\s*/i,
      "",
    )
    .trim();
}

function firstProse(text: string): string {
  const blocks = text.split(/\n\s*\n/);
  for (const block of blocks) {
    const line = block.replace(/^#+\s+/, "").trim();
    if (!line) continue;
    if (line.startsWith("#")) continue;
    if (FIELD_LINE.test(line)) continue;
    if (line.startsWith("* ") || /^\d+\.\s+/.test(line)) continue;
    if (line.length < 40) continue;
    return line.replace(/\s+/g, " ").trim();
  }
  const compact = text.replace(/^#+\s+.+$/m, "").replace(/\s+/g, " ").trim();
  return compact;
}

function matchProject(text: string, projects: Project[]): string | null {
  let best: { slug: string; score: number; longest: number } | null = null;
  for (const project of projects) {
    const terms = [...new Set([project.name, project.client, ...project.aliases])];
    let score = 0;
    let longest = 0;
    for (const term of terms) {
      const count = countTerm(text, term);
      if (count > 0) {
        score += count * term.length;
        longest = Math.max(longest, term.length);
      }
    }
    if (!best || score > best.score || (score === best.score && longest > best.longest)) {
      if (score > 0) best = { slug: project.slug, score, longest };
    }
  }
  return best?.slug ?? null;
}

function tagsFor(text: string): string[] {
  return TAG_RULES.map((rule) => ({
    tag: rule.tag,
    score: text.match(new RegExp(rule.pattern.source, "gi"))?.length ?? 0,
  }))
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score || a.tag.localeCompare(b.tag))
    .slice(0, 6)
    .map((item) => item.tag);
}

function typeFromKeywords(text: string, filename: string): DocType {
  const haystack = `${filename}\n${text}`;
  let best: { type: DocType; score: number } | null = null;
  for (const rule of KEYWORD_TYPES) {
    const score = (haystack.match(rule.pattern) ?? []).length * rule.weight;
    if (score > 0 && (!best || score > best.score)) best = { type: rule.type, score };
  }
  return best?.type ?? "project_doc";
}

function decisionFromSection(section: Section): DecisionDraft | null {
  if (!/^decision\b/i.test(section.heading)) return null;
  const exact = /^decision$/i.test(section.heading);
  const hasFields = /^status:/im.test(section.body) || /^rationale:/im.test(section.body);
  if (!exact && !hasFields) return null;
  const prose = proseWithoutFields(section.body);
  const rationale = field(section.body, "Rationale") || prose || section.heading;
  const title = field(section.body, "Title") || displayTitle(section.heading) || "Untitled decision";
  const passage = clampText([rationale, prose].filter(Boolean).join(" "), 700);
  return {
    title: clampText(title, 160),
    date: parseHumanDate(field(section.body, "Date")),
    owner: field(section.body, "Owner"),
    status: asStatus(field(section.body, "Status")),
    rationale: clampText(rationale, 700),
    passage: passage || clampText(rationale, 700),
  };
}

function lessonFromSection(section: Section): LessonDraft | null {
  if (!/^lesson\b/i.test(section.heading)) return null;
  const exact = /^lesson$/i.test(section.heading);
  const hasFields = /^outcome:/im.test(section.body) || /^recommendation:/im.test(section.body);
  if (!exact && !hasFields) return null;
  const context = field(section.body, "Context") || proseWithoutFields(section.body) || section.heading;
  const recommendation =
    field(section.body, "Recommendation") || "Capture the next step while the lesson is still fresh.";
  const title = field(section.body, "Title") || displayTitle(section.heading) || "Untitled lesson";
  return {
    title: clampText(title, 160),
    date: parseHumanDate(field(section.body, "Date")),
    owner: field(section.body, "Owner"),
    outcome: asOutcome(field(section.body, "Outcome")),
    context: clampText(context, 700),
    recommendation: clampText(recommendation, 700),
    passage: clampText(`${context} ${recommendation}`, 700),
  };
}

function proseDecisions(text: string): DecisionDraft[] {
  const matches = [...text.matchAll(/(?:we|the team) (?:decided|agreed) to ([^.\n]+)\./gi)];
  return matches.slice(0, 3).map((match) => {
    const sentence = match[0].replace(/\s+/g, " ").trim();
    return {
      title: clampText(match[1].trim(), 140),
      date: null,
      owner: null,
      status: "accepted",
      rationale: sentence,
      passage: sentence,
    };
  });
}

function proseLessons(text: string): LessonDraft[] {
  const matches = [...text.matchAll(/(?:we learned that|what we learned is that)\s+([^.\n]+)\./gi)];
  return matches.slice(0, 3).map((match) => {
    const sentence = match[0].replace(/\s+/g, " ").trim();
    return {
      title: clampText(match[1].trim(), 140),
      date: null,
      owner: null,
      outcome: "mixed",
      context: sentence,
      recommendation: "Write the lesson into the library while the context is still clear.",
      passage: sentence,
    };
  });
}

function fallbackTitle(filename: string, h1: string | null, text: string): string {
  if (h1) return clampText(displayTitle(h1) || h1, 160);
  const line = text
    .split(/\n/)
    .map((item) => item.trim())
    .find((item) => item.length > 0);
  if (line) return clampText(line.replace(/^#+\s*/, ""), 120);
  return filename.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ");
}

export function categoriseWithRules(
  input: { filename: string; text: string; projects?: Project[] },
): Categorisation {
  const projects = input.projects ?? PROJECTS;
  const text = input.text.replace(/^\uFEFF/, "").trim();
  const { h1, sections } = splitSections(text);
  const h1Type = h1 ? H1_TYPES.find((item) => item.pattern.test(h1))?.type : undefined;
  const decisions = sections.map(decisionFromSection).filter((item): item is DecisionDraft => Boolean(item));
  const lessons = sections.map(lessonFromSection).filter((item): item is LessonDraft => Boolean(item));
  const extractedDecisions = decisions.length > 0 ? decisions : proseDecisions(text);
  const extractedLessons = lessons.length > 0 ? lessons : proseLessons(text);
  const summarySource = firstProse(text) || extractedDecisions[0]?.rationale || extractedLessons[0]?.context || text;
  return {
    title: fallbackTitle(input.filename, h1, text),
    type: h1Type ?? typeFromKeywords(text, input.filename),
    projectSlug: matchProject(`${input.filename}\n${text}`, projects),
    tags: tagsFor(text),
    summary: clampText(summarySource, 320) || "No summary yet.",
    decisions: extractedDecisions,
    lessons: extractedLessons,
  };
}
