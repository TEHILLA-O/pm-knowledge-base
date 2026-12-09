import { createSessionValue, passwordConfigured, passwordsMatch, sessionCookie } from "@/lib/auth";
import { limitRequest } from "@/lib/guard";
import { json, readBody } from "@/lib/http";
import { loginSchema } from "@/lib/schemas";
import { recordAudit } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const limited = limitRequest(request, "login");
  if (limited) return limited;
  if (!passwordConfigured()) return json({ error: "This site is read only until an admin password is set." }, 403);
  const body = await readBody(request, loginSchema);
  if (!body.ok) return body.response;
  if (!passwordsMatch(body.data.password)) {
    await recordAudit("login_failed", "anonymous", "Wrong password");
    return json({ error: "That password is not right." }, 401);
  }
  const value = createSessionValue();
  if (!value) return json({ error: "Sign in is not available." }, 403);
  await recordAudit("login", "admin", "Signed in");
  return json({ ok: true }, 200, { "Set-Cookie": sessionCookie(value) });
}
