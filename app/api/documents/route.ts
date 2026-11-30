import { actorFromRequest } from "@/lib/auth";
import { guardPublic, guardWrite } from "@/lib/guard";
import { ParseError, parseUpload, MAX_UPLOAD_BYTES } from "@/lib/parsers";
import { json, readBody, readSearch } from "@/lib/http";
import { ingestSchema, searchQuerySchema } from "@/lib/schemas";
import { filterLibrary, typesForFilter } from "@/lib/query";
import { toLibraryItem } from "@/lib/present";
import { searchPassages } from "@/lib/search";
import { ingestDocument, listDocuments, recordAudit } from "@/lib/store";
import { captureException } from "@/lib/sentry";
import { log } from "@/lib/log";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: Request) {
  const limited = guardPublic(request);
  if (limited) return limited;
  const query = readSearch(request, searchQuerySchema);
  if (!query.ok) return query.response;
  const q = query.data.q?.trim() ?? "";
  const type = query.data.type;
  const project = query.data.project;
  const tag = query.data.tag;
  const tab = query.data.tab;
  const documents = await listDocuments();
  if (q) {
    const found = await searchPassages(q, { projectSlug: project, types: typesForFilter(type) });
    const hits = found.hits
      .filter((hit) => !tag || documents.find((doc) => doc.id === hit.documentId)?.tags.includes(tag))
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
  const items = documents.map(toLibraryItem);
  const filtered = filterLibrary(items, { type: type ?? undefined, project: project ?? undefined, tag: tag ?? undefined, tab: tab ?? undefined });
  return json({ mode: "documents", ...filtered });
}

export async function POST(request: Request) {
  const denied = guardWrite(request);
  if (denied) return denied;
  const contentType = request.headers.get("content-type") ?? "";
  try {
    if (contentType.includes("multipart/form-data")) {
      const form = await request.formData();
      const file = form.get("file");
      if (!(file instanceof File)) return json({ error: "Choose a file to upload." }, 400);
      if (file.size > MAX_UPLOAD_BYTES) return json({ error: "That file is larger than 5 MB." }, 400);
      const text = await parseUpload(file.name, Buffer.from(await file.arrayBuffer()));
      const result = await ingestDocument({ filename: file.name, text, source: "upload", model: true });
      await recordAudit("ingest", actorFromRequest(request), result.document.title);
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
    await recordAudit("ingest", actorFromRequest(request), result.document.title);
    return json(
      { created: result.created, provider: result.provider, note: result.note, document: toLibraryItem(result.document) },
      result.created ? 201 : 200,
    );
  } catch (error) {
    if (error instanceof ParseError) return json({ error: error.message }, 400);
    log("error", "ingest_failed", { message: error instanceof Error ? error.message : "unknown" });
    await captureException(error);
    return json({ error: "The note could not be filed." }, 500);
  }
}
