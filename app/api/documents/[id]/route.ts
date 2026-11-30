import { actorFromRequest } from "@/lib/auth";
import { guardPublic, guardWrite } from "@/lib/guard";
import { json } from "@/lib/http";
import { publicDocument } from "@/lib/present";
import { deleteDocument, getDocument, recordAudit } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const limited = guardPublic(request);
  if (limited) return limited;
  const { id } = await context.params;
  if (!id || id.length > 80) return json({ error: "That document is not in the library." }, 404);
  const document = await getDocument(id);
  if (!document) return json({ error: "That document is not in the library." }, 404);
  return json({ document: publicDocument(document) });
}

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  const denied = guardWrite(request);
  if (denied) return denied;
  const { id } = await context.params;
  const result = await deleteDocument(id);
  if (!result.ok) return json({ error: result.error }, result.error.includes("Seeded") ? 403 : 404);
  await recordAudit("delete", actorFromRequest(request), id);
  return json({ ok: true });
}
