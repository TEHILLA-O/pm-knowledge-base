import { bm25Scores, coverage } from "@/lib/bm25";
import { cosine, embedLocal } from "@/lib/embeddings";
import { projectBySlug } from "@/lib/projects";
import type { DocType, DocumentRecord } from "@/lib/types";

export type RankedPassage = {
  passageId: string;
  documentId: string;
  title: string;
  filename: string;
  projectSlug: string | null;
  projectName: string | null;
  type: DocType;
  heading: string | null;
  text: string;
  score: number;
  embedding: number[];
};

export function collectPassages(
  documents: DocumentRecord[],
  filter?: { projectSlug?: string | null; types?: DocType[] | null },
): RankedPassage[] {
  return documents
    .filter((doc) => !filter?.projectSlug || doc.projectSlug === filter.projectSlug)
    .filter((doc) => !filter?.types || filter.types.includes(doc.type))
    .flatMap((doc) =>
      doc.passages.map((passage) => ({
        passageId: passage.id,
        documentId: doc.id,
        title: doc.title,
        filename: doc.filename,
        projectSlug: doc.projectSlug,
        projectName: projectBySlug(doc.projectSlug)?.name ?? null,
        type: doc.type,
        heading: passage.heading,
        text: passage.text,
        score: 0,
        embedding: passage.embedding,
      })),
    );
}

export function hybridRank(passages: RankedPassage[], query: string, limit = 6): RankedPassage[] {
  if (!query.trim() || passages.length === 0) return [];
  const lexical = bm25Scores(
    passages.map((passage) => ({
      id: passage.passageId,
      text: `${passage.title}\n${passage.heading ?? ""}\n${passage.text}`,
    })),
    query,
  );
  const queryVector = embedLocal(query);
  const lexicalMax = Math.max(...lexical.values(), 0.0001);
  const ranked = passages
    .map((passage) => {
      const lexicalScore = (lexical.get(passage.passageId) ?? 0) / lexicalMax;
      const vectorScore = Math.max(0, cosine(queryVector, passage.embedding));
      const overlap = coverage(query, `${passage.title}\n${passage.heading ?? ""}\n${passage.text}`);
      const score = 0.62 * lexicalScore + 0.38 * vectorScore;
      return { ...passage, score, overlap };
    })
    .filter((passage) => passage.overlap >= 0.5);
  ranked.sort((a, b) => b.score - a.score);
  const top = ranked[0];
  if (!top || top.score < 0.05) return [];
  return ranked.filter((passage) => passage.score >= top.score * 0.45).slice(0, limit);
}

export function blendVectorScores(passages: RankedPassage[], vectors: Map<string, number> | null): RankedPassage[] {
  if (!vectors || vectors.size === 0) return passages;
  const blended = passages.map((passage) => {
    const extra = vectors.get(passage.passageId);
    if (extra == null) return passage;
    return { ...passage, score: 0.4 * passage.score + 0.6 * Math.max(0, extra) };
  });
  blended.sort((a, b) => b.score - a.score);
  return blended;
}
