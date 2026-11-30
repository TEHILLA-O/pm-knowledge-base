import { categorisationSchema } from "@/lib/schemas";
import { categoriseWithRules } from "@/lib/categorise";
import { chunkText } from "@/lib/chunk";
import { embedLocal } from "@/lib/embeddings";
import { stableId } from "@/lib/ids";
import { plainLanguage } from "@/lib/plain";
import { PROJECTS } from "@/lib/projects";
import { generateObject } from "@/lib/ai/provider";
import type { Categorisation, DocumentRecord, Project, ProviderId, SourceKind } from "@/lib/types";

const CATEGORISE_SYSTEM = [
  "You categorise project notes for a studio library.",
  "Return JSON with title, type, projectSlug, tags, summary, decisions, and lessons.",
  "type is one of project_doc, decision, lesson, risk, process, template.",
  "projectSlug must be one of the supplied slugs or null.",
  "status is proposed, accepted, superseded, or rejected.",
  "outcome is worked, failed, or mixed.",
  "Use null for unknown dates and owners.",
  "Dates use YYYY-MM-DD when known.",
  "Write titles and summaries as plain sentences. Do not use hyphens or dashes.",
  "Only extract decisions and lessons that the note actually states.",
].join(" ");

function coerce(raw: Categorisation, projects: Project[]): Categorisation {
  const known = projects.some((project) => project.slug === raw.projectSlug) ? raw.projectSlug : null;
  const byName =
    known ??
    projects.find((project) =>
      [project.name, project.client, ...project.aliases].some(
        (alias) => alias.toLowerCase() === (raw.projectSlug ?? "").toLowerCase(),
      ),
    )?.slug ??
    null;
  return {
    title: plainLanguage(raw.title).slice(0, 160) || "Untitled note",
    type: raw.type,
    projectSlug: byName,
    tags: [...new Set(raw.tags.map((tag) => plainLanguage(tag).toLowerCase()).filter(Boolean))].slice(0, 6),
    summary: plainLanguage(raw.summary).slice(0, 500) || "No summary yet.",
    decisions: raw.decisions.map((decision) => ({
      ...decision,
      title: plainLanguage(decision.title),
      rationale: plainLanguage(decision.rationale),
      passage: plainLanguage(decision.passage),
      owner: decision.owner ? plainLanguage(decision.owner) : null,
    })),
    lessons: raw.lessons.map((lesson) => ({
      ...lesson,
      title: plainLanguage(lesson.title),
      context: plainLanguage(lesson.context),
      recommendation: plainLanguage(lesson.recommendation),
      passage: plainLanguage(lesson.passage),
      owner: lesson.owner ? plainLanguage(lesson.owner) : null,
    })),
  };
}

export async function categoriseDocument(input: {
  filename: string;
  text: string;
  model?: boolean;
}): Promise<{ categorisation: Categorisation; provider: ProviderId; note: string | null }> {
  const rules = categoriseWithRules(input);
  if (!input.model) return { categorisation: rules, provider: "rules", note: null };
  const projects = PROJECTS.map((project) => `${project.slug}: ${project.name} for ${project.client}`).join("\n");
  const generated = await generateObject({
    schema: categorisationSchema,
    system: CATEGORISE_SYSTEM,
    prompt: `Projects:\n${projects}\n\nFilename: ${input.filename}\n\nNote:\n${input.text.slice(0, 14000)}`,
    fallback: () => rules,
  });
  if (generated.provider === "rules") {
    return { categorisation: rules, provider: "rules", note: generated.note };
  }
  return { categorisation: coerce(generated.data, PROJECTS), provider: generated.provider, note: null };
}

export function buildDocument(input: {
  id: string;
  filename: string;
  source: SourceKind;
  sourceId: string | null;
  createdAt: string;
  text: string;
  categorisation: Categorisation;
  provider: ProviderId;
}): DocumentRecord {
  const chunks = chunkText(input.text);
  return {
    id: input.id,
    filename: input.filename,
    source: input.source,
    sourceId: input.sourceId,
    createdAt: input.createdAt,
    text: input.text,
    title: input.categorisation.title,
    type: input.categorisation.type,
    projectSlug: input.categorisation.projectSlug,
    tags: input.categorisation.tags,
    summary: input.categorisation.summary,
    provider: input.provider,
    decisions: input.categorisation.decisions.map((decision, index) => ({
      ...decision,
      id: stableId("dec", input.id, String(index), decision.title),
      documentId: input.id,
      projectSlug: input.categorisation.projectSlug,
    })),
    lessons: input.categorisation.lessons.map((lesson, index) => ({
      ...lesson,
      id: stableId("les", input.id, String(index), lesson.title),
      documentId: input.id,
      projectSlug: input.categorisation.projectSlug,
    })),
    passages: chunks.map((chunk, index) => ({
      id: stableId("p", input.id, String(index)),
      documentId: input.id,
      index,
      heading: chunk.heading,
      text: chunk.text,
      embedding: embedLocal(`${chunk.heading ?? ""}\n${chunk.text}`),
    })),
  };
}
