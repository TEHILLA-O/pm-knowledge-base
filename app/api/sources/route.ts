import { guardPublic } from "@/lib/guard";
import { json } from "@/lib/http";
import { integrationStatus, statusNarrative } from "@/lib/status";

export const dynamic = "force-dynamic";

export function GET(request: Request) {
  const limited = guardPublic(request);
  if (limited) return limited;
  const status = integrationStatus();
  return json({ ...status, narrative: statusNarrative(status) });
}
