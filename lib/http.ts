import { NextResponse } from "next/server";
import type { ZodType } from "zod";

export function json(data: unknown, status = 200, extra?: HeadersInit) {
  const headers = new Headers(extra);
  if (!headers.has("Cache-Control")) headers.set("Cache-Control", "no-store");
  return NextResponse.json(data, { status, headers });
}

export function readSearch<T>(request: Request, schema: ZodType<T>): { ok: true; data: T } | { ok: false; response: NextResponse } {
  const url = new URL(request.url);
  const payload = Object.fromEntries(url.searchParams.entries());
  const parsed = schema.safeParse(payload);
  if (!parsed.success) return { ok: false, response: json({ error: "Check the fields and try again." }, 400) };
  return { ok: true, data: parsed.data };
}

export async function readBody<T>(
  request: Request,
  schema: ZodType<T>,
): Promise<{ ok: true; data: T } | { ok: false; response: NextResponse }> {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return { ok: false, response: json({ error: "The request body is not valid JSON." }, 400) };
  }
  const parsed = schema.safeParse(payload);
  if (!parsed.success) {
    return { ok: false, response: json({ error: "Check the fields and try again." }, 400) };
  }
  return { ok: true, data: parsed.data };
}
