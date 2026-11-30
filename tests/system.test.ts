import { afterEach, describe, expect, it, vi } from "vitest";
import { generateObject, resolveProvider } from "@/lib/ai/provider";
import { z } from "zod";
import { parseUpload, ParseError } from "@/lib/parsers";
import { approveDraft, createDraft, deleteDocument, getDocument, ingestDocument, resetStore } from "@/lib/store";
import { handleMcp } from "@/lib/mcp";
import { syncSources } from "@/lib/pipeline";
import { SEED_DOCUMENTS } from "@/lib/seed/documents";

describe("provider", () => {
  it("uses rules when no key is set", () => {
    expect(resolveProvider({}).name).toBe("rules");
    expect(resolveProvider({ GEMINI_API_KEY: "test", AI_PROVIDER: "rules" }).name).toBe("rules");
    expect(resolveProvider({ GROQ_API_KEY: "test" }).name).toBe("groq");
    expect(resolveProvider({ GEMINI_API_KEY: "test", OPENAI_API_KEY: "test" }).name).toBe("gemini");
  });

  it("falls back when the model reply is not valid json", async () => {
    const fetchImpl = vi.fn(async () => new Response("not json", { status: 200, headers: { "Content-Type": "application/json" } }));
    const result = await generateObject({
      schema: z.object({ title: z.string() }),
      system: "Return json",
      prompt: "Hello",
      fallback: () => ({ title: "Rules title" }),
      env: { GEMINI_API_KEY: "test" },
      fetchImpl: fetchImpl as unknown as typeof fetch,
    });
    expect(result.provider).toBe("rules");
    expect(result.data.title).toBe("Rules title");
    expect(result.note).toBeTruthy();
  });

  it("accepts a valid model payload", async () => {
    const fetchImpl = vi.fn(async () =>
      new Response(
        JSON.stringify({
          candidates: [{ content: { parts: [{ text: JSON.stringify({ title: "From Gemini" }) }] } }],
        }),
        { status: 200 },
      ),
    );
    const result = await generateObject({
      schema: z.object({ title: z.string() }),
      system: "Return json",
      prompt: "Hello",
      fallback: () => ({ title: "Rules title" }),
      env: { GEMINI_API_KEY: "test" },
      fetchImpl: fetchImpl as unknown as typeof fetch,
    });
    expect(result.provider).toBe("gemini");
    expect(result.data.title).toBe("From Gemini");
  });
});

describe("library store", () => {
  afterEach(() => resetStore());

  it("files a note once for the same source id and refuses to delete seed notes", async () => {
    const first = await ingestDocument({
      filename: "extra.md",
      text: "# Discovery notes: Extra Keel note\n\nA short note for Keel at Meridian Bank about the counter script.",
      source: "drive",
      sourceId: "drive-extra",
      model: false,
    });
    const second = await ingestDocument({
      filename: "extra.md",
      text: "ignored",
      source: "drive",
      sourceId: "drive-extra",
      model: false,
    });
    expect(first.created).toBe(true);
    expect(second.created).toBe(false);
    expect(second.document.id).toBe(first.document.id);
    const seed = await getDocument(first.document.id);
    expect(seed?.projectSlug).toBe("keel");
    const sample = SEED_DOCUMENTS[0];
    const seeded = (await (await import("@/lib/store")).listDocuments()).find((doc) => doc.filename === sample.filename);
    expect(seeded).toBeTruthy();
    expect(await deleteDocument(seeded!.id)).toEqual({ ok: false, error: "Seeded sample notes stay in the demo library." });
    expect((await deleteDocument(first.document.id)).ok).toBe(true);
  });

  it("keeps a draft until a person approves it", async () => {
    const fetchImpl = vi.fn(async () => new Response("ok", { status: 200 }));
    const created = await createDraft({
      channel: "slack",
      recipient: "#studio",
      subject: "Passkeys",
      body: "The library records the passkey decision.",
    });
    expect("draft" in created).toBe(true);
    if (!("draft" in created)) return;
    expect(created.draft.status).toBe("draft");
    expect(fetchImpl).not.toHaveBeenCalled();
    const recorded = await approveDraft(created.draft.id, { fetchImpl: fetchImpl as unknown as typeof fetch, env: {} });
    expect("draft" in recorded && recorded.draft.status).toBe("recorded");
    expect(fetchImpl).not.toHaveBeenCalled();
    const sent = await approveDraft(created.draft.id, {
      fetchImpl: fetchImpl as unknown as typeof fetch,
      env: { SLACK_WEBHOOK_URL: "https://hooks.slack.test/abc" },
    });
    expect("draft" in sent && sent.draft.status).toBe("recorded");
  });

  it("sends slack only on approve when a webhook is configured", async () => {
    const fetchImpl = vi.fn(async () => new Response("ok", { status: 200 }));
    const created = await createDraft({
      channel: "slack",
      recipient: "#keel",
      subject: "A finding",
      body: "Passkeys replace SMS codes.",
    });
    if (!("draft" in created)) throw new Error("draft missing");
    expect(fetchImpl).not.toHaveBeenCalled();
    const approved = await approveDraft(created.draft.id, {
      fetchImpl: fetchImpl as unknown as typeof fetch,
      env: { SLACK_WEBHOOK_URL: "https://hooks.slack.test/abc" },
    });
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    expect("draft" in approved && approved.draft.status).toBe("sent");
  });

  it("syncs mock connectors without duplicating notes", async () => {
    const first = await syncSources();
    const second = await syncSources();
    expect(first.added.length).toBeGreaterThan(0);
    expect(second.added).toHaveLength(0);
    expect(second.skipped).toBeGreaterThan(0);
    expect(first.drive.mode).toBe("mock");
    expect(first.notion.mode).toBe("mock");
  });
});

describe("parsers", () => {
  it("reads text and rejects unknown types", async () => {
    await expect(parseUpload("note.md", Buffer.from("# Hello\n\nA library note with enough words."))).resolves.toMatch(/Hello/);
    await expect(parseUpload("note.txt", Buffer.from("Plain words for the library."))).resolves.toMatch(/Plain/);
    await expect(parseUpload("image.png", Buffer.from("nope"))).rejects.toBeInstanceOf(ParseError);
  });
});

describe("mcp", () => {
  afterEach(() => resetStore());

  it("lists tools and searches the library", async () => {
    const init = await handleMcp({ jsonrpc: "2.0", id: 1, method: "initialize", params: {} });
    expect(init.status).toBe(200);
    expect(JSON.stringify(init.body)).toMatch(/project-knowledge/);
    const tools = await handleMcp({ jsonrpc: "2.0", id: 2, method: "tools/list" });
    expect(JSON.stringify(tools.body)).toMatch(/ask_knowledge/);
    const search = await handleMcp({
      jsonrpc: "2.0",
      id: 3,
      method: "tools/call",
      params: { name: "search_knowledge", arguments: { query: "passkeys SMS" } },
    });
    expect(JSON.stringify(search.body)).toMatch(/Passkeys/);
    const note = await handleMcp({ jsonrpc: "2.0", method: "notifications/initialized" });
    expect(note.body).toBeNull();
  });
});
