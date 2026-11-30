import { cookies } from "next/headers";
import { passwordConfigured, readSession, SESSION_COOKIE, type AccessMode } from "@/lib/auth";

export async function currentAccess(): Promise<AccessMode> {
  if (!passwordConfigured()) return "demo";
  const jar = await cookies();
  return readSession(jar.get(SESSION_COOKIE)?.value) ? "admin" : "signedOut";
}
