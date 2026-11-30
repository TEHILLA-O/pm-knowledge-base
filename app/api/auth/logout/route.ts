import { clearSessionCookie } from "@/lib/auth";
import { guardWrite } from "@/lib/guard";
import { json } from "@/lib/http";
import { recordAudit } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const denied = guardWrite(request);
  if (denied) return denied;
  await recordAudit("logout", "admin", "Signed out");
  return json({ ok: true }, 200, { "Set-Cookie": clearSessionCookie() });
}
