import { json } from "@/lib/http";
import { publicDocument } from "@/lib/present";
import { deleteDocument, getDocument } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const document = getDocument(id);
  if (!document) return json({ error: "That document is not in the library." }, 404);
  return json({ document: publicDocument(document) });
}

export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const result = deleteDocument(id);
  if (!result.ok) return json({ error: result.error }, result.error.includes("Seeded") ? 403 : 404);
  return json({ ok: true });
}
