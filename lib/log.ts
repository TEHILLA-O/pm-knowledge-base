type Level = "info" | "warn" | "error";

const SECRET = /password|token|secret|authorization|api_key|dsn|cookie/i;

function redact(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(redact);
  if (!value || typeof value !== "object") return value;
  const next: Record<string, unknown> = {};
  for (const [key, item] of Object.entries(value)) {
    next[key] = SECRET.test(key) ? "[redacted]" : redact(item);
  }
  return next;
}

export function log(level: Level, event: string, fields: Record<string, unknown> = {}): void {
  const line = JSON.stringify({
    time: new Date().toISOString(),
    level,
    event,
    ...((redact(fields) as Record<string, unknown>) ?? {}),
  });
  if (level === "error") console.error(line);
  else console.log(line);
}
