import { actorFromRequest } from "@/lib/auth";
import { guardAdminRead, guardWrite } from "@/lib/guard";
import { json, readBody } from "@/lib/http";
import { draftSchema } from "@/lib/schemas";
import { createDraft, listDrafts, recordAudit } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const denied = guardAdminRead(request);
  if (denied) return denied;
  return json({ drafts: await listDrafts() });
}

export async function POST(request: Request) {
  const denied = guardWrite(request);
  if (denied) return denied;
  const body = await readBody(request, draftSchema);
  if (!body.ok) return body.response;
  const result = await createDraft(body.data);
  if ("error" in result) return json({ error: result.error }, 400);
  await recordAudit("draft_create", actorFromRequest(request), result.draft.subject);
  return json({ draft: result.draft }, 201);
}
