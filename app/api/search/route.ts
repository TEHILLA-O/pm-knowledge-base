import { excerpt } from "@/lib/answer";
import { guardPublic } from "@/lib/guard";
import { json, readSearch } from "@/lib/http";
import { typesForFilter } from "@/lib/query";
import { searchQuerySchema } from "@/lib/schemas";
import { searchPassages } from "@/lib/search";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const limited = guardPublic(request);
  if (limited) return limited;
  const query = readSearch(request, searchQuerySchema);
  if (!query.ok) return query.response;
  const q = query.data.q?.trim() ?? "";
  if (q.length < 2) return json({ hits: [], retrieval: null });
  const found = await searchPassages(q, {
    projectSlug: query.data.project,
    types: typesForFilter(query.data.type),
  });
  return json({
    retrieval: found.retrieval,
    hits: found.hits.map((hit) => ({
      passageId: hit.passageId,
      documentId: hit.documentId,
      title: hit.title,
      projectName: hit.projectName,
      projectSlug: hit.projectSlug,
      type: hit.type,
      heading: hit.heading,
      excerpt: excerpt(hit.text, q, 160),
      score: Number(hit.score.toFixed(3)),
    })),
  });
}
