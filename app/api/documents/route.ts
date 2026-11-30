import { ParseError, parseUpload } from "@/lib/parsers";
import { json, readBody } from "@/lib/http";
import { ingestSchema } from "@/lib/schemas";
import { filterLibrary, typesForFilter } from "@/lib/query";
import { toLibraryItem } from "@/lib/present";
import { searchPassages } from "@/lib/search";
import { ingestDocument, listDocuments } from "@/lib/store";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const q = url.searchParams.get("q")?.trim() ?? "";
  const type = url.searchParams.get("type");
  const project = url.searchParams.get("project");
  const tag = url.searchParams.get("tag");
  const tab = url.searchParams.get("tab");
  if (q) {
    const found = await searchPassages(q, { projectSlug: project, types: typesForFilter(type) });
    const hits = found.hits
      .filter((hit) => !tag || listDocuments().find((doc) => doc.id === hit.documentId)?.tags.includes(tag))
      .map((hit) => ({
        passageId: hit.passageId,
        documentId: hit.documentId,
        title: hit.title,
        projectName: hit.projectName,
        projectSlug: hit.projectSlug,
        type: hit.type,
        heading: hit.heading,
        excerpt: hit.text.replace(/\s+/g, " ").trim().slice(0, 320),
        score: Number(hit.score.toFixed(3)),
      }));
    return json({ mode: "passages", hits, retrieval: found.retrieval });
  }
  const items = listDocuments().map(toLibraryItem);
  const filtered = filterLibrary(items, { type: type ?? undefined, project: project ?? undefined, tag: tag ?? undefined, tab: tab ?? undefined });
  return json({ mode: "documents", ...filtered });
}

export async function POST(request: Request) {
  const contentType = request.headers.get("content-type") ?? "";
  try {
    if (contentType.includes("multipart/form-data")) {
      const form = await request.formData();
      const file = form.get("file");
      if (!(file instanceof File)) return json({ error: "Choose a file to upload." }, 400);
      if (file.size > 5_000_000) return json({ error: "That file is larger than 5 MB." }, 400);
      const text = await parseUpload(file.name, Buffer.from(await file.arrayBuffer()));
      const result = await ingestDocument({ filename: file.name, text, source: "upload", model: true });
      return json({ created: result.created, provider: result.provider, note: result.note, document: toLibraryItem(result.document) }, 201);
    }
    const body = await readBody(request, ingestSchema);
    if (!body.ok) return body.response;
    const result = await ingestDocument({
      filename: body.data.filename || "note.md",
      text: body.data.text,
      title: body.data.title,
      source: body.data.source ?? "upload",
      sourceId: body.data.sourceId,
      model: true,
    });
    return json(
      { created: result.created, provider: result.provider, note: result.note, document: toLibraryItem(result.document) },
      result.created ? 201 : 200,
    );
  } catch (error) {
    if (error instanceof ParseError) return json({ error: error.message }, 400);
    console.error("Ingest failed:", error instanceof Error ? error.message : "unknown");
    return json({ error: "The note could not be filed." }, 500);
  }
}
