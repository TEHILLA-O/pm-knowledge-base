import { json } from "@/lib/http";
import { typesForFilter } from "@/lib/query";
import { searchPassages } from "@/lib/search";
import { excerpt } from "@/lib/answer";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const q = url.searchParams.get("q")?.trim() ?? "";
  if (q.length < 2) return json({ hits: [], retrieval: null });
  const found = await searchPassages(q, {
    projectSlug: url.searchParams.get("project"),
    types: typesForFilter(url.searchParams.get("type")),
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
