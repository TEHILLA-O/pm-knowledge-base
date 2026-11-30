import { guardPublic } from "@/lib/guard";
import { json } from "@/lib/http";
import { statusNarrative, integrationStatus } from "@/lib/status";
import { persistenceReady } from "@/lib/storage/postgres";
import { listDecisions, listDocuments, listLessons } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const limited = guardPublic(request);
  if (limited) return limited;
  const status = integrationStatus();
  const persistence = await persistenceReady();
  const documents = await listDocuments();
  return json({
    ok: persistence !== "error",
    documents: documents.length,
    decisions: (await listDecisions()).length,
    lessons: (await listLessons()).length,
    ...status,
    persistence,
    narrative: statusNarrative({ ...status, persistence: persistence === "error" ? "memory" : persistence }),
  });
}
