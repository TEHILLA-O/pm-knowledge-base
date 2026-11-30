import { composeAnswer } from "@/lib/answer";
import { embedWithOpenAI, generateObject } from "@/lib/ai/provider";
import { outbound } from "@/lib/net";
import { cosine, embedLocal } from "@/lib/embeddings";
import { pgConfigured, searchPg, upsertPassages } from "@/lib/pgvector";
import { plainLanguage } from "@/lib/plain";
import { PROJECTS } from "@/lib/projects";
import { blendVectorScores, collectPassages, hybridRank, type RankedPassage } from "@/lib/retrieve";
import { answerSchema } from "@/lib/schemas";
import { readyLibrary } from "@/lib/store";
import type { Answer, DocType } from "@/lib/types";

const openaiVectors = new Map<string, number[]>();
let mirrored = false;

const ANSWER_SYSTEM = [
  "You answer questions about a studio knowledge library.",
  "Use only the passages provided. If they do not contain the answer, say the library does not record it.",
  "Return JSON with answer and passageIds.",
  "passageIds must be chosen from the passages.",
  "Write plain sentences. Do not use hyphens or dashes.",
  "Mention the project when it is known.",
].join(" ");

export type SearchFilter = {
  projectSlug?: string | null;
  types?: DocType[] | null;
};

async function maybeOpenAI(query: string, hits: RankedPassage[], env: Record<string, string | undefined>, fetchImpl: typeof fetch) {
  if (!env.OPENAI_API_KEY || hits.length === 0) return { hits, vectors: "local" as const };
  try {
    const missing = hits.filter((hit) => !openaiVectors.has(hit.passageId));
    if (missing.length > 0) {
      const embedded = await embedWithOpenAI(
        missing.map((hit) => hit.text),
        fetchImpl,
        env,
      );
      missing.forEach((hit, index) => openaiVectors.set(hit.passageId, embedded[index]));
    }
    const [queryVector] = await embedWithOpenAI([query], fetchImpl, env);
    const scores = new Map<string, number>();
    for (const hit of hits) {
      const vector = openaiVectors.get(hit.passageId);
      if (vector) scores.set(hit.passageId, cosine(queryVector, vector));
    }
    return { hits: blendVectorScores(hits, scores), vectors: "openai" as const };
  } catch (error) {
    console.error("OpenAI embeddings were skipped:", error instanceof Error ? error.message : "unknown");
    return { hits, vectors: "local" as const };
  }
}

async function maybePg(query: string, hits: RankedPassage[], passages: RankedPassage[]) {
  if (!pgConfigured()) return { hits, store: "memory" as const };
  const vector = embedLocal(query);
  if (!mirrored) {
    const saved = await upsertPassages(
      passages.map((passage) => ({
        id: passage.passageId,
        documentId: passage.documentId,
        project: passage.projectSlug,
        heading: passage.heading,
        content: passage.text,
        embedding: passage.embedding,
      })),
    );
    if (saved) mirrored = true;
  }
  const found = await searchPg(vector, 8);
  if (!found) return { hits, store: "memory" as const };
  const scores = new Map(found.map((row) => [row.id, Math.max(0, row.score)]));
  if (hits.length === 0) {
    const byId = new Map(passages.map((passage) => [passage.passageId, passage]));
    const fromPg = found
      .map((row) => {
        const passage = byId.get(row.id);
        return passage && row.score > 0.2 ? { ...passage, score: row.score } : null;
      })
      .filter((passage): passage is RankedPassage => Boolean(passage));
    if (fromPg.length > 0) return { hits: fromPg, store: "pgvector" as const };
  }
  return { hits: blendVectorScores(hits, scores), store: "pgvector" as const };
}

export async function searchPassages(
  query: string,
  filter?: SearchFilter,
  deps?: { env?: Record<string, string | undefined>; fetchImpl?: typeof fetch },
): Promise<{ hits: RankedPassage[]; retrieval: Answer["retrieval"] }> {
  const env = deps?.env ?? process.env;
  const fetchImpl = deps?.fetchImpl ?? outbound;
  const passages = collectPassages((await readyLibrary()).documents, filter);
  let hits = hybridRank(passages, query, 8);
  const openai = await maybeOpenAI(query, hits, env, fetchImpl);
  hits = openai.hits;
  const pg = await maybePg(query, hits, passages);
  hits = pg.hits.filter((hit) => hit.score >= 0.08).slice(0, 6);
  return {
    hits,
    retrieval: { lexical: "bm25", vectors: openai.vectors, store: pg.store },
  };
}

export async function askQuestion(
  input: { question: string; projectSlug?: string | null; history?: { role: "user" | "assistant"; content: string }[] },
  deps?: { env?: Record<string, string | undefined>; fetchImpl?: typeof fetch },
): Promise<Answer> {
  const env = deps?.env ?? process.env;
  const found = await searchPassages(input.question, { projectSlug: input.projectSlug }, deps);
  const fallback = () => composeAnswer(input.question, found.hits, "rules", null, found.retrieval);
  const history = (input.history ?? [])
    .slice(-6)
    .map((turn) => `${turn.role}: ${turn.content}`)
    .join("\n");
  const passages = found.hits
    .map(
      (hit) =>
        `[${hit.passageId}] ${hit.title} | ${hit.projectName ?? "No project"}\n${hit.text.slice(0, 900)}`,
    )
    .join("\n\n");
  const generated = await generateObject({
    schema: answerSchema,
    system: ANSWER_SYSTEM,
    prompt: `Projects: ${PROJECTS.map((project) => project.name).join(", ")}\n\nHistory:\n${history || "None"}\n\nQuestion: ${input.question}\n\nPassages:\n${passages || "None"}`,
    fallback: () => ({
      answer: fallback().answer,
      passageIds: found.hits.slice(0, 3).map((hit) => hit.passageId),
    }),
    env,
    fetchImpl: deps?.fetchImpl,
  });
  if (generated.provider === "rules") {
    return composeAnswer(input.question, found.hits, "rules", generated.note, found.retrieval);
  }
  const chosen = found.hits.filter((hit) => generated.data.passageIds.includes(hit.passageId));
  const citations = (chosen.length > 0 ? chosen : found.hits.slice(0, 3)).map((hit) => ({
    passageId: hit.passageId,
    documentId: hit.documentId,
    documentTitle: hit.title,
    projectName: hit.projectName,
    projectSlug: hit.projectSlug,
    heading: hit.heading,
    excerpt: hit.text.replace(/\s+/g, " ").trim().slice(0, 280),
  }));
  return {
    answer: plainLanguage(generated.data.answer),
    citations,
    provider: generated.provider,
    note: null,
    retrieval: found.retrieval,
  };
}
