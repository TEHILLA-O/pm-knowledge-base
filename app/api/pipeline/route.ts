import { json } from "@/lib/http";
import { syncSources } from "@/lib/pipeline";
import { pipelineSchema } from "@/lib/schemas";
import { toLibraryItem } from "@/lib/present";
import { ingestDocument } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const text = await request.text();
  if (!text.trim()) {
    const result = await syncSources();
    return json({ mode: "sync", ...result });
  }
  let payload: unknown;
  try {
    payload = JSON.parse(text);
  } catch {
    return json({ error: "The request body is not valid JSON." }, 400);
  }
  const parsed = pipelineSchema.safeParse(payload);
  if (!parsed.success) return json({ error: "Check the fields and try again." }, 400);
  if (parsed.data.text && parsed.data.text.trim().length > 1) {
    const result = await ingestDocument({
      filename: parsed.data.filename || "note.md",
      title: parsed.data.title,
      text: parsed.data.text,
      source: "upload",
      model: true,
    });
    return json({
      mode: "ingest",
      created: result.created,
      provider: result.provider,
      document: toLibraryItem(result.document),
    });
  }
  const result = await syncSources();
  return json({ mode: "sync", trigger: parsed.data.trigger ?? null, ...result });
}
