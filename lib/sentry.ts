import { log } from "@/lib/log";

type Dsn = { host: string; projectId: string; key: string };

function parseDsn(dsn: string): Dsn | null {
  try {
    const url = new URL(dsn);
    const projectId = url.pathname.replace(/\//g, "");
    if (!url.username || !projectId) return null;
    return { host: url.host, projectId, key: url.username };
  } catch {
    return null;
  }
}

export function sentryEnabled(env: Record<string, string | undefined> = process.env): boolean {
  return Boolean(env.SENTRY_DSN && parseDsn(env.SENTRY_DSN));
}

export async function captureException(error: unknown, env: Record<string, string | undefined> = process.env): Promise<void> {
  const dsn = env.SENTRY_DSN ? parseDsn(env.SENTRY_DSN) : null;
  if (!dsn) return;
  const message = error instanceof Error ? error.message : "unknown";
  const body = JSON.stringify({
    event_id: crypto.randomUUID().replace(/-/g, ""),
    timestamp: new Date().toISOString(),
    platform: "node",
    message: { formatted: message },
    exception: { values: [{ type: error instanceof Error ? error.name : "Error", value: message }] },
  });
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3000);
  try {
    await fetch(`https://${dsn.host}/api/${dsn.projectId}/store/`, {
      method: "POST",
      signal: controller.signal,
      headers: {
        "Content-Type": "application/json",
        "X-Sentry-Auth": `Sentry sentry_version=7, sentry_key=${dsn.key}, sentry_client=marlow/1.0`,
      },
      body,
    });
  } catch (sendError) {
    log("warn", "sentry_unavailable", { message: sendError instanceof Error ? sendError.message : "unknown" });
  } finally {
    clearTimeout(timer);
  }
}
