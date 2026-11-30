import { NextResponse } from "next/server";
import { accessFromRequest, apiKeyConfigured, apiKeyMatches, passwordConfigured } from "@/lib/auth";
import { json } from "@/lib/http";
import { clientKey, rateLimit } from "@/lib/rate-limit";

export function guardPublic(request: Request): NextResponse | null {
  return limitRequest(request);
}

export function limitRequest(request: Request, kind: "api" | "login" = "api"): NextResponse | null {
  const key = `${kind}:${clientKey(request)}`;
  const result =
    kind === "login"
      ? rateLimit(key, { limit: 8, windowMs: 10 * 60_000 })
      : rateLimit(key, { limit: Number(process.env.RATE_LIMIT_PER_MINUTE || 120), windowMs: 60_000 });
  if (result.ok) return null;
  return json({ error: "Too many requests. Wait a moment and try again." }, 429, {
    "Retry-After": String(result.retryAfter),
  });
}

export function guardWrite(request: Request, env: Record<string, string | undefined> = process.env): NextResponse | null {
  const limited = limitRequest(request);
  if (limited) return limited;
  if (!passwordConfigured(env)) {
    return json({ error: "This demo is read only until an admin password is set." }, 403);
  }
  if (apiKeyMatches(request, env) || accessFromRequest(request, env) === "admin") return null;
  if (apiKeyConfigured(env)) {
    return json({ error: "A signed in admin or a valid API key is required." }, 401);
  }
  return json({ error: "Sign in is required for this action." }, 401);
}

export function guardMcp(request: Request, env: Record<string, string | undefined> = process.env): NextResponse | null {
  const limited = limitRequest(request);
  if (limited) return limited;
  if (!apiKeyConfigured(env)) return null;
  if (apiKeyMatches(request, env)) return null;
  return json({ error: "A valid API key is required." }, 401);
}

export function guardAdminRead(request: Request, env: Record<string, string | undefined> = process.env): NextResponse | null {
  const limited = limitRequest(request);
  if (limited) return limited;
  if (!passwordConfigured(env)) {
    return json({ error: "This demo is read only until an admin password is set." }, 403);
  }
  if (accessFromRequest(request, env) === "admin" || apiKeyMatches(request, env)) return null;
  return json({ error: "Sign in is required for this action." }, 401);
}
