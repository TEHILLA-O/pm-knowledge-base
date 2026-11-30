import { formatDate } from "@/lib/format";
import { guardPublic } from "@/lib/guard";
import { json, readSearch } from "@/lib/http";
import { projectBySlug } from "@/lib/projects";
import { searchQuerySchema } from "@/lib/schemas";
import { listDocuments, listLessons } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const limited = guardPublic(request);
  if (limited) return limited;
  const query = readSearch(request, searchQuerySchema);
  if (!query.ok) return query.response;
  const project = query.data.project;
  const outcome = query.data.outcome;
  const byId = new Map((await listDocuments()).map((doc) => [doc.id, doc]));
  const lessons = (await listLessons())
    .filter((item) => !project || item.projectSlug === project)
    .filter((item) => !outcome || outcome === "all" || item.outcome === outcome)
    .map((item) => ({
      ...item,
      dateLabel: formatDate(item.date),
      projectName: projectBySlug(item.projectSlug)?.name ?? null,
      documentTitle: byId.get(item.documentId)?.title ?? "Note",
    }));
  return json({ lessons });
}
