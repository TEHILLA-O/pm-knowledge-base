import { createHmac, timingSafeEqual } from "crypto";

export const SESSION_COOKIE = "marlow_session";
const MAX_AGE = 60 * 60 * 12;

export type Session = { role: "admin"; exp: number };

type Env = Record<string, string | undefined>;

export function passwordConfigured(env: Env = process.env): boolean {
  return Boolean(env.ADMIN_PASSWORD && env.ADMIN_PASSWORD.length >= 8);
}

export function apiKeyConfigured(env: Env = process.env): boolean {
  return Boolean(env.KB_API_KEY && env.KB_API_KEY.length >= 16);
}

function secret(env: Env): string {
  return env.AUTH_SECRET && env.AUTH_SECRET.length >= 16 ? env.AUTH_SECRET : env.ADMIN_PASSWORD || "demo";
}

function sign(payload: string, env: Env): string {
  return createHmac("sha256", secret(env)).update(payload).digest("base64url");
}

function same(left: string, right: string): boolean {
  const a = Buffer.from(left);
  const b = Buffer.from(right);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export function createSessionValue(env: Env = process.env, now = Date.now()): string | null {
  if (!passwordConfigured(env)) return null;
  const payload = Buffer.from(JSON.stringify({ role: "admin", exp: now + MAX_AGE * 1000 })).toString("base64url");
  return `${payload}.${sign(payload, env)}`;
}

export function readSession(value: string | undefined | null, env: Env = process.env, now = Date.now()): Session | null {
  if (!value || !passwordConfigured(env)) return null;
  const [payload, mac] = value.split(".");
  if (!payload || !mac || !same(mac, sign(payload, env))) return null;
  try {
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as Session;
    if (parsed.role !== "admin" || typeof parsed.exp !== "number" || parsed.exp < now) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function sessionCookie(value: string, env: Env = process.env): string {
  const secure = env.NODE_ENV === "production" ? "; Secure" : "";
  return `${SESSION_COOKIE}=${value}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${MAX_AGE}${secure}`;
}

export function clearSessionCookie(env: Env = process.env): string {
  const secure = env.NODE_ENV === "production" ? "; Secure" : "";
  return `${SESSION_COOKIE}=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0${secure}`;
}

export function passwordsMatch(input: string, env: Env = process.env): boolean {
  const expected = env.ADMIN_PASSWORD ?? "";
  if (!passwordConfigured(env)) return false;
  const a = Buffer.from(input);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export function bearerToken(request: Request): string | null {
  const header = request.headers.get("authorization") ?? "";
  const match = header.match(/^Bearer\s+(.+)$/i);
  return match?.[1]?.trim() || request.headers.get("x-api-key")?.trim() || null;
}

export function apiKeyMatches(request: Request, env: Env = process.env): boolean {
  if (!apiKeyConfigured(env)) return false;
  const token = bearerToken(request);
  if (!token) return false;
  return same(token, env.KB_API_KEY ?? "");
}

export function cookieValue(request: Request): string | null {
  const header = request.headers.get("cookie") ?? "";
  for (const part of header.split(";")) {
    const [name, ...rest] = part.trim().split("=");
    if (name === SESSION_COOKIE) return decodeURIComponent(rest.join("="));
  }
  return null;
}

export type AccessMode = "demo" | "signedOut" | "admin";

export function actorFromRequest(request: Request, env: Env = process.env): string {
  if (apiKeyMatches(request, env)) return "api_key";
  if (accessFromRequest(request, env) === "admin") return "admin";
  return "anonymous";
}

export function accessFromRequest(request: Request, env: Env = process.env): AccessMode {
  if (!passwordConfigured(env)) return "demo";
  return readSession(cookieValue(request), env) ? "admin" : "signedOut";
}
