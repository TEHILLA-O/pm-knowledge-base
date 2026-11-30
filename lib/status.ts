import { driveMode } from "@/lib/adapters/drive";
import { notionMode } from "@/lib/adapters/notion";
import { resolveProvider, type ProviderChoice } from "@/lib/ai/provider";
import { pgConfigured } from "@/lib/pgvector";

export type IntegrationStatus = {
  ai: ProviderChoice;
  embeddings: "openai" | "local";
  vectorStore: "pgvector" | "memory";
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
  return `Categorisation and answers use ${model}. Retrieval uses ${vectors} and ${store}.`;
}
