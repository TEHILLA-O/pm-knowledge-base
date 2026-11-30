import { json } from "@/lib/http";
import { approveDraft } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function POST(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const result = await approveDraft(id);
  if ("error" in result) return json({ error: result.error }, 400);
  return json({ draft: result.draft });
}
