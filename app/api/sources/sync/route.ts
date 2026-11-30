import { actorFromRequest } from "@/lib/auth";
import { guardWrite } from "@/lib/guard";
import { json } from "@/lib/http";
import { log } from "@/lib/log";
import { syncSources } from "@/lib/pipeline";
import { captureException } from "@/lib/sentry";
import { recordAudit } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const denied = guardWrite(request);
  if (denied) return denied;
  try {
    const result = await syncSources();
    await recordAudit("sync", actorFromRequest(request), `${result.added.length} new notes`);
    return json(result);
  } catch (error) {
    log("error", "sync_failed", { message: error instanceof Error ? error.message : "unknown" });
    await captureException(error);
    return json({ error: "The connectors could not be read." }, 500);
  }
}
