import { actorFromRequest } from "@/lib/auth";
import { guardWrite } from "@/lib/guard";
import { json } from "@/lib/http";
import { log } from "@/lib/log";
import { captureException } from "@/lib/sentry";
import { approveDraft, recordAudit } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const denied = guardWrite(request);
  if (denied) return denied;
  const { id } = await context.params;
  if (!id || id.length > 80) return json({ error: "That draft is not in the outbox." }, 404);
  try {
    const result = await approveDraft(id);
    if ("error" in result) return json({ error: result.error }, 400);
    await recordAudit("draft_approve", actorFromRequest(request), `${result.draft.subject} ${result.draft.status}`);
    return json({ draft: result.draft });
  } catch (error) {
    log("error", "approve_failed", { message: error instanceof Error ? error.message : "unknown" });
    await captureException(error);
    return json({ error: "The draft is still waiting." }, 500);
  }
}
