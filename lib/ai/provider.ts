import { z, type ZodType } from "zod";
import { outbound } from "@/lib/net";
import type { ProviderId } from "@/lib/types";

type Env = Record<string, string | undefined>;

export type ProviderChoice = {
  name: ProviderId;
  model: string | null;
  reason: string;
};

function hasKey(name: ProviderId, env: Env): boolean {
  if (name === "gemini") return Boolean(env.GEMINI_API_KEY);
  if (name === "groq") return Boolean(env.GROQ_API_KEY);
  if (name === "openai") return Boolean(env.OPENAI_API_KEY);
  return true;
}

export function resolveProvider(env: Env = process.env): ProviderChoice {
  const forced = env.AI_PROVIDER?.toLowerCase();
  if (forced === "rules") return { name: "rules", model: null, reason: "forced" };
  const preferred: { name: Exclude<ProviderId, "rules">; model: string }[] = [
    { name: "gemini", model: env.GEMINI_MODEL || "gemini-2.5-flash" },
    { name: "groq", model: env.GROQ_MODEL || "llama-3.3-70b-versatile" },
    { name: "openai", model: env.OPENAI_MODEL || "gpt-4o-mini" },
  ];
  if (forced === "gemini" || forced === "groq" || forced === "openai") {
    const match = preferred.find((item) => item.name === forced);
    if (match && hasKey(match.name, env)) return { name: match.name, model: match.model, reason: "forced" };
    return { name: "rules", model: null, reason: "missing key" };
  }
  for (const item of preferred) {
    if (hasKey(item.name, env)) return { name: item.name, model: item.model, reason: "key" };
  }
  return { name: "rules", model: null, reason: "no key" };
}

function extractJson(text: string): unknown {
  const trimmed = text.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/);
  return JSON.parse(fenced ? fenced[1] : trimmed);
}

async function complete(
  choice: ProviderChoice,
  system: string,
  prompt: string,
  fetchImpl: typeof fetch,
  env: Env,
): Promise<string> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 20000);
  try {
    if (choice.name === "gemini") {
      const model = choice.model || "gemini-2.5-flash";
      const response = await fetchImpl(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${env.GEMINI_API_KEY}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: controller.signal,
          body: JSON.stringify({
            contents: [{ role: "user", parts: [{ text: `${system}\n\n${prompt}` }] }],
            generationConfig: { temperature: 0.2, responseMimeType: "application/json" },
          }),
        },
      );
      if (!response.ok) throw new Error(`Gemini status ${response.status}`);
      const payload = (await response.json()) as {
        candidates?: { content?: { parts?: { text?: string }[] } }[];
      };
      const text = payload.candidates?.[0]?.content?.parts?.map((part) => part.text ?? "").join("") ?? "";
      if (!text) throw new Error("Gemini returned an empty body");
      return text;
    }

    const isGroq = choice.name === "groq";
    const response = await fetchImpl(isGroq ? "https://api.groq.com/openai/v1/chat/completions" : "https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${isGroq ? env.GROQ_API_KEY : env.OPENAI_API_KEY}`,
      },
      signal: controller.signal,
      body: JSON.stringify({
        model: choice.model,
        temperature: 0.2,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: system },
          { role: "user", content: prompt },
        ],
      }),
    });
    if (!response.ok) throw new Error(`${choice.name} status ${response.status}`);
    const payload = (await response.json()) as { choices?: { message?: { content?: string } }[] };
    const text = payload.choices?.[0]?.message?.content ?? "";
    if (!text) throw new Error(`${choice.name} returned an empty body`);
    return text;
  } finally {
    clearTimeout(timer);
  }
}

export async function generateObject<T>(options: {
  schema: ZodType<T>;
  system: string;
  prompt: string;
  fallback: () => T;
  fetchImpl?: typeof fetch;
  env?: Env;
}): Promise<{ data: T; provider: ProviderId; note: string | null }> {
  const env = options.env ?? process.env;
  const choice = resolveProvider(env);
  if (choice.name === "rules") {
    return { data: options.fallback(), provider: "rules", note: null };
  }
  try {
    const text = await complete(choice, options.system, options.prompt, options.fetchImpl ?? outbound, env);
    const parsed = options.schema.safeParse(extractJson(text));
    if (!parsed.success) {
      return {
        data: options.fallback(),
        provider: "rules",
        note: "The model reply did not match the expected shape, so studio rules were used.",
      };
    }
    return { data: parsed.data, provider: choice.name, note: null };
  } catch (error) {
    console.error(`Model call failed for ${choice.name}:`, error instanceof Error ? error.message : "unknown");
    return {
      data: options.fallback(),
      provider: "rules",
      note: "The model did not respond, so studio rules were used.",
    };
  }
}

export async function embedWithOpenAI(inputs: string[], fetchImpl: typeof fetch = outbound, env: Env = process.env): Promise<number[][]> {
  const key = env.OPENAI_API_KEY;
  if (!key) throw new Error("missing openai key");
  const response = await fetchImpl("https://api.openai.com/v1/embeddings", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${key}`,
    },
    body: JSON.stringify({
      model: env.OPENAI_EMBEDDING_MODEL || "text-embedding-3-small",
      input: inputs.map((item) => item.slice(0, 8000)),
    }),
  });
  if (!response.ok) throw new Error(`OpenAI embeddings status ${response.status}`);
  const payload = (await response.json()) as { data?: { embedding: number[]; index: number }[] };
  const rows = payload.data ?? [];
  rows.sort((a, b) => a.index - b.index);
  if (rows.length !== inputs.length) throw new Error("OpenAI embeddings returned an unexpected count");
  return rows.map((row) => row.embedding);
}

export const providerProbeSchema = z.object({ ok: z.boolean() });
