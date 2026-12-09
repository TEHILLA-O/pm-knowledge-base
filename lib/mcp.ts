import { apiKeyConfigured, passwordConfigured } from "@/lib/auth";
import { askQuestion, searchPassages } from "@/lib/search";
import { syncSources } from "@/lib/pipeline";
import { projectBySlug, PROJECTS } from "@/lib/projects";
import { ingestDocument, listDecisions, listDocuments, listLessons } from "@/lib/store";
import { formatDate } from "@/lib/format";

type Rpc = {
  jsonrpc?: string;
  id?: string | number | null;
  method?: string;
  params?: Record<string, unknown>;
};

const TOOLS = [
  {
    name: "list_projects",
    description: "List the studio projects in the knowledge library.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
  },
  {
    name: "search_knowledge",
    description: "Search notes and return passages with document titles.",
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string" },
        project: { type: "string" },
        limit: { type: "number" },
      },
      required: ["query"],
      additionalProperties: false,
    },
  },
  {
    name: "ask_knowledge",
    description: "Answer a question from the library and cite source passages.",
    inputSchema: {
      type: "object",
      properties: {
        question: { type: "string" },
        project: { type: "string" },
      },
      required: ["question"],
      additionalProperties: false,
    },
  },
  {
    name: "list_decisions",
    description: "List extracted decisions, optionally for one project.",
    inputSchema: {
      type: "object",
      properties: { project: { type: "string" }, status: { type: "string" } },
      additionalProperties: false,
    },
  },
  {
    name: "list_lessons",
    description: "List lessons learned, optionally for one project.",
    inputSchema: {
      type: "object",
      properties: { project: { type: "string" }, outcome: { type: "string" } },
      additionalProperties: false,
    },
  },
  {
    name: "ingest_text",
    description: "Categorise a note and file it in the library.",
    inputSchema: {
      type: "object",
      properties: {
        title: { type: "string" },
        filename: { type: "string" },
        text: { type: "string" },
      },
      required: ["text"],
      additionalProperties: false,
    },
  },
  {
    name: "sync_sources",
    description: "Pull new notes from the Google Drive and Notion connectors.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
  },
];

function result(id: Rpc["id"], value: unknown) {
  return { jsonrpc: "2.0", id, result: value };
}

function failure(id: Rpc["id"], code: number, message: string) {
  return { jsonrpc: "2.0", id, error: { code, message } };
}

function toolResult(data: unknown, isError = false) {
  return {
    content: [{ type: "text", text: JSON.stringify(data, null, 2) }],
    structuredContent: data,
    isError,
  };
}

function projectSlug(value: unknown): string | null {
  if (typeof value !== "string" || !value.trim()) return null;
  const raw = value.trim().toLowerCase();
  const match = PROJECTS.find(
    (project) => project.slug === raw || project.name.toLowerCase() === raw || project.client.toLowerCase() === raw,
  );
  return match?.slug ?? null;
}

function remoteWriteError(): string | null {
  if (!passwordConfigured()) return "This site is read only until an admin password is set.";
  if (!apiKeyConfigured()) return "Set an API key before remote tools can change the library.";
  return null;
}

async function callTool(name: string, args: Record<string, unknown>) {
  if (name === "list_projects") {
    const documents = await listDocuments();
    return toolResult(
      PROJECTS.map((project) => ({
        slug: project.slug,
        name: project.name,
        client: project.client,
        industry: project.industry,
        documents: documents.filter((doc) => doc.projectSlug === project.slug).length,
      })),
    );
  }
  if (name === "search_knowledge") {
    const query = String(args.query ?? "").trim();
    if (query.length < 2) return toolResult({ error: "Add a longer query." }, true);
    const found = await searchPassages(query, { projectSlug: projectSlug(args.project) });
    const limit = Math.min(8, Math.max(1, Number(args.limit) || 5));
    return toolResult({
      retrieval: found.retrieval,
      passages: found.hits.slice(0, limit).map((hit) => ({
        passageId: hit.passageId,
        documentId: hit.documentId,
        title: hit.title,
        project: hit.projectName,
        excerpt: hit.text.slice(0, 400),
        score: Number(hit.score.toFixed(3)),
      })),
    });
  }
  if (name === "ask_knowledge") {
    const question = String(args.question ?? "").trim();
    if (question.length < 2) return toolResult({ error: "Add a longer question." }, true);
    const answer = await askQuestion({ question, projectSlug: projectSlug(args.project) });
    return toolResult(answer);
  }
  if (name === "list_decisions") {
    const slug = projectSlug(args.project);
    const status = typeof args.status === "string" ? args.status : null;
    const decisions = (await listDecisions()).filter((item) => {
      if (slug && item.projectSlug !== slug) return false;
      if (status && item.status !== status) return false;
      return true;
    });
    return toolResult(
      decisions.map((item) => ({
        id: item.id,
        title: item.title,
        status: item.status,
        date: item.date ? formatDate(item.date) : null,
        owner: item.owner,
        project: projectBySlug(item.projectSlug)?.name ?? null,
        rationale: item.rationale,
        documentId: item.documentId,
      })),
    );
  }
  if (name === "list_lessons") {
    const slug = projectSlug(args.project);
    const outcome = typeof args.outcome === "string" ? args.outcome : null;
    const lessons = (await listLessons()).filter((item) => {
      if (slug && item.projectSlug !== slug) return false;
      if (outcome && item.outcome !== outcome) return false;
      return true;
    });
    return toolResult(
      lessons.map((item) => ({
        id: item.id,
        title: item.title,
        outcome: item.outcome,
        date: item.date ? formatDate(item.date) : null,
        project: projectBySlug(item.projectSlug)?.name ?? null,
        recommendation: item.recommendation,
        documentId: item.documentId,
      })),
    );
  }
  if (name === "ingest_text") {
    const blocked = remoteWriteError();
    if (blocked) return toolResult({ error: blocked }, true);
    const text = String(args.text ?? "");
    if (text.trim().length < 2) return toolResult({ error: "The note is empty." }, true);
    if (text.length > 100_000) return toolResult({ error: "That note is too long." }, true);
    const filename = typeof args.filename === "string" && args.filename.trim() ? args.filename.trim() : "note.md";
    const title = typeof args.title === "string" ? args.title : undefined;
    const ingested = await ingestDocument({ filename, text, title, source: "upload", model: true });
    return toolResult({
      created: ingested.created,
      id: ingested.document.id,
      title: ingested.document.title,
      type: ingested.document.type,
      project: projectBySlug(ingested.document.projectSlug)?.name ?? null,
      provider: ingested.provider,
    });
  }
  if (name === "sync_sources") {
    const blocked = remoteWriteError();
    if (blocked) return toolResult({ error: blocked }, true);
    return toolResult(await syncSources());
  }
  return toolResult({ error: `Unknown tool ${name}` }, true);
}

export async function handleMcp(body: unknown): Promise<{ status: number; body: unknown | null }> {
  if (Array.isArray(body)) {
    const responses = [];
    for (const item of body) {
      const next = await handleMcp(item);
      if (next.body) responses.push(next.body);
    }
    return { status: 200, body: responses };
  }
  if (!body || typeof body !== "object") return { status: 400, body: failure(null, -32600, "Invalid request") };
  const message = body as Rpc;
  const id = message.id ?? null;
  if (!message.method) return { status: 400, body: failure(id, -32600, "Invalid request") };
  if (message.method.startsWith("notifications/") || message.id === undefined) {
    return { status: 202, body: null };
  }
  if (message.method === "initialize") {
    return {
      status: 200,
      body: result(id, {
        protocolVersion: "2024-11-05",
        capabilities: { tools: {} },
        serverInfo: { name: "project-knowledge", version: "1.0.0" },
      }),
    };
  }
  if (message.method === "ping") return { status: 200, body: result(id, {}) };
  if (message.method === "tools/list") return { status: 200, body: result(id, { tools: TOOLS }) };
  if (message.method === "tools/call") {
    const params = message.params ?? {};
    const name = typeof params.name === "string" ? params.name : "";
    const args = params.arguments && typeof params.arguments === "object" ? (params.arguments as Record<string, unknown>) : {};
    if (!TOOLS.some((tool) => tool.name === name)) return { status: 200, body: result(id, toolResult({ error: "Unknown tool" }, true)) };
    try {
      return { status: 200, body: result(id, await callTool(name, args)) };
    } catch (error) {
      console.error("MCP tool failed:", error instanceof Error ? error.message : "unknown");
      return { status: 200, body: result(id, toolResult({ error: "The tool failed." }, true)) };
    }
  }
  return { status: 200, body: failure(id, -32601, "Method not found") };
}
