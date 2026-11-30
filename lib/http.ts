import { NextResponse } from "next/server";
import type { ZodType } from "zod";

export function json(data: unknown, status = 200) {
  return NextResponse.json(data, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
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
