import { json } from "@/lib/http";
import { projectBySlug } from "@/lib/projects";
import { formatDate } from "@/lib/format";
import { getDocument, listDecisions } from "@/lib/store";

export const dynamic = "force-dynamic";

export function GET(request: Request) {
  const url = new URL(request.url);
  const project = url.searchParams.get("project");
  const status = url.searchParams.get("status");
  const decisions = listDecisions()
    .filter((item) => !project || item.projectSlug === project)
    .filter((item) => !status || status === "all" || item.status === status)
    .map((item) => ({
      ...item,
      dateLabel: formatDate(item.date),
      projectName: projectBySlug(item.projectSlug)?.name ?? null,
      documentTitle: getDocument(item.documentId)?.title ?? "Note",
    }));
  return json({ decisions });
}
