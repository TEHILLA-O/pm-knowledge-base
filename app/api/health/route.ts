import { json } from "@/lib/http";
import { statusNarrative, integrationStatus } from "@/lib/status";
import { listDocuments, listDecisions, listLessons } from "@/lib/store";

export const dynamic = "force-dynamic";

export function GET() {
  const status = integrationStatus();
  const documents = listDocuments();
  return json({
    ok: true,
    documents: documents.length,
    decisions: listDecisions().length,
    lessons: listLessons().length,
    ...status,
    narrative: statusNarrative(status),
  });
}
