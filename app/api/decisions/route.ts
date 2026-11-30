import { formatDate } from "@/lib/format";
import { guardPublic } from "@/lib/guard";
import { json, readSearch } from "@/lib/http";
import { projectBySlug } from "@/lib/projects";
import { searchQuerySchema } from "@/lib/schemas";
import { listDecisions, listDocuments } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const limited = guardPublic(request);
  if (limited) return limited;
  const query = readSearch(request, searchQuerySchema);
  if (!query.ok) return query.response;
  const project = query.data.project;
  const status = query.data.status;
  const byId = new Map((await listDocuments()).map((doc) => [doc.id, doc]));
  const decisions = (await listDecisions())
    .filter((item) => !project || item.projectSlug === project)
    .filter((item) => !status || status === "all" || item.status === status)
    .map((item) => ({
      ...item,
      dateLabel: formatDate(item.date),
      projectName: projectBySlug(item.projectSlug)?.name ?? null,
      documentTitle: byId.get(item.documentId)?.title ?? "Note",
    }));
  return json({ decisions });
}
