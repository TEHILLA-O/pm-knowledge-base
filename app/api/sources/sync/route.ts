import { json } from "@/lib/http";
import { syncSources } from "@/lib/pipeline";

export const dynamic = "force-dynamic";

export async function POST() {
  const result = await syncSources();
  return json(result);
}
