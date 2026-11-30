import { accessFromRequest, passwordConfigured } from "@/lib/auth";
import { guardPublic } from "@/lib/guard";
import { json } from "@/lib/http";

export const dynamic = "force-dynamic";

export function GET(request: Request) {
  const limited = guardPublic(request);
  if (limited) return limited;
  const mode = accessFromRequest(request);
  return json({
    mode,
    passwordRequired: passwordConfigured(),
    signedIn: mode === "admin",
    canWrite: mode === "admin",
  });
}
