import { clampText } from "@/lib/format";
import { plainLanguage } from "@/lib/plain";
import type { Answer, Citation, ProviderId } from "@/lib/types";
import type { RankedPassage } from "@/lib/retrieve";

export function excerpt(text: string, query: string, radius = 180): string {
  const clean = text.replace(/\s+/g, " ").trim();
  const tokens = query
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((token) => token.length > 3);
  const lower = clean.toLowerCase();
  let index = -1;
  for (const token of tokens) {
    index = lower.indexOf(token);
    if (index >= 0) break;
  }
  if (index < 0) return clampText(clean, radius * 2);
  const start = Math.max(0, index - radius);
  const end = Math.min(clean.length, index + radius);
  const slice = clean.slice(start, end).trim();
  return `${start > 0 ? "... " : ""}${slice}${end < clean.length ? " ..." : ""}`;
}

export function toCitation(passage: RankedPassage, query: string): Citation {
  return {
    passageId: passage.passageId,
    documentId: passage.documentId,
    documentTitle: passage.title,
    projectName: passage.projectName,
    projectSlug: passage.projectSlug,
    heading: passage.heading,
    excerpt: excerpt(passage.text, query),
  };
}

function sentences(text: string, count: number): string {
  const parts = text
    .replace(/\s+/g, " ")
    .split(/(?<=\.)\s+/)
    .map((part) => part.trim())
    .filter(Boolean);
  return parts.slice(0, count).join(" ");
}

function lead(question: string, passage: RankedPassage): string {
  const q = question.toLowerCase();
  if (/\b(decide|decision|chosen|choose)\b/.test(q)) {
    return `The library records this decision in ${passage.title}.`;
  }
  if (/\b(learn|lesson|teach)\b/.test(q)) {
    return `The library records this lesson in ${passage.title}.`;
  }
  if (/\brisk/.test(q)) {
    return `The closest risk note is ${passage.title}.`;
  }
  return `The closest note is ${passage.title}.`;
}

export function composeAnswer(
  question: string,
  passages: RankedPassage[],
  provider: ProviderId = "rules",
  note: string | null = null,
  retrieval: Answer["retrieval"] = { lexical: "bm25", vectors: "local", store: "memory" },
): Answer {
  if (passages.length === 0) {
    return {
      answer: "Nothing in the library matches that yet. Try a project name, a decision, or a lesson.",
      citations: [],
      provider,
      note,
      retrieval,
    };
  }
  const top = passages.slice(0, 3);
  const body = sentences(top[0].text, 2);
  const extra =
    top[1] && top[1].documentId !== top[0].documentId ? ` Also see ${top[1].title}.` : "";
  return {
    answer: plainLanguage(`${lead(question, top[0])} ${body}${extra}`.trim()),
    citations: top.map((passage) => toCitation(passage, question)),
    provider,
    note,
    retrieval,
  };
}
