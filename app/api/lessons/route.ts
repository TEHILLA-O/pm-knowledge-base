import { formatDate } from "@/lib/format";
import { json } from "@/lib/http";
import { projectBySlug } from "@/lib/projects";
import { getDocument, listLessons } from "@/lib/store";

export const dynamic = "force-dynamic";

export function GET(request: Request) {
  const url = new URL(request.url);
  const project = url.searchParams.get("project");
  const outcome = url.searchParams.get("outcome");
  const lessons = listLessons()
    .filter((item) => !project || item.projectSlug === project)
    .filter((item) => !outcome || outcome === "all" || item.outcome === outcome)
    .map((item) => ({
      ...item,
      dateLabel: formatDate(item.date),
      projectName: projectBySlug(item.projectSlug)?.name ?? null,
      documentTitle: getDocument(item.documentId)?.title ?? "Note",
    }));
  return json({ lessons });
}
