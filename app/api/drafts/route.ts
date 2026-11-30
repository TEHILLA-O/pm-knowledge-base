import { json, readBody } from "@/lib/http";
import { draftSchema } from "@/lib/schemas";
import { createDraft, listDrafts } from "@/lib/store";

export const dynamic = "force-dynamic";

export function GET() {
  return json({ drafts: listDrafts() });
}

export async function POST(request: Request) {
  const body = await readBody(request, draftSchema);
  if (!body.ok) return body.response;
  const result = createDraft(body.data);
  if ("error" in result) return json({ error: result.error }, 400);
  return json({ draft: result.draft }, 201);
}
