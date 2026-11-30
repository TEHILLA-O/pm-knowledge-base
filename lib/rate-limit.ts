type Bucket = { hits: number[] };

const buckets = new Map<string, Bucket>();

export function clientKey(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || request.headers.get("x-real-ip") || "local";
}

export function rateLimit(
  key: string,
  options?: { limit?: number; windowMs?: number; now?: number },
): { ok: true } | { ok: false; retryAfter: number } {
  const limit = options?.limit ?? Number(process.env.RATE_LIMIT_PER_MINUTE || 120);
  const windowMs = options?.windowMs ?? 60_000;
  const now = options?.now ?? Date.now();
  const bucket = buckets.get(key) ?? { hits: [] };
  bucket.hits = bucket.hits.filter((hit) => now - hit < windowMs);
  if (bucket.hits.length >= limit) {
    const retryAfter = Math.ceil((windowMs - (now - bucket.hits[0])) / 1000);
    buckets.set(key, bucket);
    return { ok: false, retryAfter };
  }
  bucket.hits.push(now);
  buckets.set(key, bucket);
  return { ok: true };
}

export function resetRateLimits(): void {
  buckets.clear();
}
