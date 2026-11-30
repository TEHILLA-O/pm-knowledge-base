import { json } from "@/lib/http";
import { integrationStatus, statusNarrative } from "@/lib/status";

export const dynamic = "force-dynamic";

export function GET() {
  const status = integrationStatus();
  return json({ ...status, narrative: statusNarrative(status) });
}
