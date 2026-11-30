import { guardPublic } from "@/lib/guard";
import { json } from "@/lib/http";
import { projectBySlug } from "@/lib/projects";
import { toLibraryItem } from "@/lib/present";
import { listDocuments } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET(request: Request, context: { params: Promise<{ slug: string }> }) {
  const limited = guardPublic(request);
  if (limited) return limited;
  const { slug } = await context.params;
  const project = projectBySlug(slug);
  if (!project) return json({ error: "That project is not in the library." }, 404);
  const notes = (await listDocuments()).filter((doc) => doc.projectSlug === slug);
  return json({
    project,
    documents: notes.map(toLibraryItem),
    decisions: notes.flatMap((doc) => doc.decisions.map((decision) => ({ ...decision, documentTitle: doc.title }))),
    lessons: notes.flatMap((doc) => doc.lessons.map((lesson) => ({ ...lesson, documentTitle: doc.title }))),
  });
}
