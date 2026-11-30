import { json } from "@/lib/http";
import { buildStats, glanceBuckets } from "@/lib/stats";
import { listDocuments } from "@/lib/store";

export const dynamic = "force-dynamic";

export function GET() {
  const documents = listDocuments();
  return json({ stats: buildStats(documents), glance: glanceBuckets(documents) });
}
