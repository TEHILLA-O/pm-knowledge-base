export function resilientFetch(base: typeof fetch = fetch, options?: { timeoutMs?: number; retries?: number }): typeof fetch {
  const timeoutMs = options?.timeoutMs ?? 12000;
  const retries = options?.retries ?? 1;
  return async (input, init) => {
    const method = (init?.method ?? "GET").toUpperCase();
    const attempts = method === "GET" || method === "HEAD" ? retries : 0;
    let lastError: unknown;
    for (let attempt = 0; attempt <= attempts; attempt += 1) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);
      try {
        const response = await base(input, { ...init, signal: init?.signal ?? controller.signal });
        if ((response.status === 429 || response.status >= 500) && attempt < attempts) continue;
        return response;
      } catch (error) {
        lastError = error;
        if (attempt >= attempts) throw error;
      } finally {
        clearTimeout(timer);
      }
    }
    throw lastError instanceof Error ? lastError : new Error("The outbound call failed.");
  };
}

export const outbound = resilientFetch();
