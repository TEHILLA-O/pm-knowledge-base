import { driveMode } from "@/lib/adapters/drive";
import { notionMode } from "@/lib/adapters/notion";
import { resolveProvider, type ProviderChoice } from "@/lib/ai/provider";
import { apiKeyConfigured, passwordConfigured } from "@/lib/auth";
import { pgConfigured } from "@/lib/pgvector";
import { sentryEnabled } from "@/lib/sentry";
import { postgresEnabled } from "@/lib/storage/postgres";

export type IntegrationStatus = {
  ai: ProviderChoice;
  embeddings: "openai" | "local";
  vectorStore: "pgvector" | "memory";
  persistence: "postgres" | "memory";
  auth: "demo" | "password";
  apiKey: boolean;
  sentry: boolean;
  drive: "mock" | "live";
  notion: "mock" | "live";
  slack: boolean;
  gmail: boolean;
};

export function integrationStatus(env: Record<string, string | undefined> = process.env): IntegrationStatus {
  return {
    ai: resolveProvider(env),
    embeddings: env.OPENAI_API_KEY ? "openai" : "local",
    vectorStore: pgConfigured() ? "pgvector" : "memory",
    persistence: postgresEnabled(env) ? "postgres" : "memory",
    auth: passwordConfigured(env) ? "password" : "demo",
    apiKey: apiKeyConfigured(env),
    sentry: sentryEnabled(env),
    drive: driveMode(env),
    notion: notionMode(env),
    slack: Boolean(env.SLACK_WEBHOOK_URL),
    gmail: Boolean(env.GMAIL_ACCESS_TOKEN),
  };
}

export function statusNarrative(status: IntegrationStatus): string {
  const model =
    status.ai.name === "rules"
      ? "studio rules"
      : status.ai.name === "gemini"
        ? "Gemini"
        : status.ai.name === "groq"
          ? "Groq"
          : "OpenAI";
  const vectors = status.embeddings === "openai" ? "OpenAI vectors" : "local vectors";
  const store = status.vectorStore === "pgvector" ? "pgvector" : "the in memory index";
  const kept = status.persistence === "postgres" ? "Postgres keeps notes across restarts." : "Notes stay in memory until a database URL is set.";
  const access = status.auth === "password" ? "Writes need an admin sign in." : "The public demo is read only.";
  return `Categorisation and answers use ${model}. Retrieval uses ${vectors} and ${store}. ${kept} ${access}`;
}
