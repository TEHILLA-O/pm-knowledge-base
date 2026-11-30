import { guardAdminRead } from "@/lib/guard";
import { json } from "@/lib/http";
import { listAudit } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const denied = guardAdminRead(request);
  if (denied) return denied;
  const events = await listAudit();
  return json({
    events: events.map((event) => ({
      id: event.id,
      at: event.at,
      action: event.action,
      actor: event.actor,
      detail: event.detail,
    })),
  });
}
