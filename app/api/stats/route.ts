import { guardPublic } from "@/lib/guard";
import { json } from "@/lib/http";
import { buildStats, glanceBuckets } from "@/lib/stats";
import { listDocuments } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const limited = guardPublic(request);
  if (limited) return limited;
  const documents = await listDocuments();
  return json({ stats: buildStats(documents), glance: glanceBuckets(documents) });
}
