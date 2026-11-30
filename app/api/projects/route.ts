import { guardPublic } from "@/lib/guard";
import { json } from "@/lib/http";
import { PROJECTS } from "@/lib/projects";
import { listDocuments } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const limited = guardPublic(request);
  if (limited) return limited;
  const documents = await listDocuments();
  return json({
    projects: PROJECTS.map((project) => {
      const notes = documents.filter((doc) => doc.projectSlug === project.slug);
      return {
        ...project,
        documents: notes.length,
        decisions: notes.reduce((sum, doc) => sum + doc.decisions.length, 0),
        lessons: notes.reduce((sum, doc) => sum + doc.lessons.length, 0),
      };
    }),
  });
}
