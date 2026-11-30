import { afterEach, describe, expect, it } from "vitest";
import { z } from "zod";
import {
  createSessionValue,
  passwordConfigured,
  readSession,
  sessionCookie,
} from "@/lib/auth";
import { guardMcp, guardWrite } from "@/lib/guard";
import { readBody } from "@/lib/http";
import { ParseError, parseUpload } from "@/lib/parsers";
import { rateLimit, resetRateLimits } from "@/lib/rate-limit";
import { applyMigration, documentFromRow, draftFromRow } from "@/lib/storage/postgres";
import { resetStore } from "@/lib/store";

const env = { ADMIN_PASSWORD: "libraryadmin", KB_API_KEY: "0123456789abcdef" };

afterEach(() => {
  resetStore();
  resetRateLimits();
});

describe("auth", () => {
  it("signs a session and rejects a tampered cookie", () => {
    expect(passwordConfigured({})).toBe(false);
    expect(passwordConfigured({ ADMIN_PASSWORD: "short" })).toBe(false);
    const value = createSessionValue(env);
    expect(value).toBeTruthy();
    expect(readSession(value, env)?.role).toBe("admin");
    expect(readSession(`${value}x`, env)).toBeNull();
    expect(sessionCookie(value || "", env)).toMatch(/HttpOnly/);
    const stale = createSessionValue(env, Date.now() - 13 * 60 * 60 * 1000);
    expect(readSession(stale, env)).toBeNull();
  });

  it("blocks writes in the public demo and allows an admin cookie or API key", () => {
    const open = guardWrite(new Request("http://localhost/api/documents"), {});
    expect(open?.status).toBe(403);
    const value = createSessionValue(env) || "";
    const signed = guardWrite(new Request("http://localhost/api/documents", { headers: { cookie: `marlow_session=${value}` } }), env);
    expect(signed).toBeNull();
    const keyed = guardWrite(
      new Request("http://localhost/api/documents", { headers: { authorization: "Bearer 0123456789abcdef" } }),
      env,
    );
    expect(keyed).toBeNull();
    const missing = guardWrite(new Request("http://localhost/api/documents"), env);
    expect(missing?.status).toBe(401);
    const mcp = guardMcp(new Request("http://localhost/api/mcp"), env);
    expect(mcp?.status).toBe(401);
    const mcpOpen = guardMcp(new Request("http://localhost/api/mcp"), { ADMIN_PASSWORD: "libraryadmin" });
    expect(mcpOpen).toBeNull();
  });
});

describe("validation", () => {
  it("rejects a body that is not JSON and a file with the wrong type", async () => {
    const body = await readBody(new Request("http://localhost/api/ask", { method: "POST", body: "{" }), z.object({ question: z.string() }));
    expect(body.ok).toBe(false);
    if (!body.ok) expect(body.response.status).toBe(400);
    await expect(parseUpload("scan.pdf", Buffer.from("this is not a pdf document at all"))).rejects.toBeInstanceOf(ParseError);
  });

  it("limits repeated calls from one client", () => {
    const first = [0, 1, 2].map(() => rateLimit("guest", { limit: 2, windowMs: 1000, now: 5_000 }));
    expect(first.filter((item) => item.ok)).toHaveLength(2);
    expect(first.some((item) => !item.ok)).toBe(true);
  });
});

describe("storage", () => {
  it("maps database rows and applies the migration", async () => {
    const queries: string[] = [];
    await applyMigration({
      query: async (sql: string) => {
        queries.push(sql);
        return { rows: [] };
      },
    });
    expect(queries.join("\n")).toMatch(/create table if not exists documents/);
    expect(queries.join("\n")).toMatch(/audit_events/);
    const document = documentFromRow({
      id: "doc_1",
      filename: "note.md",
      title: "A note",
      type: "project_doc",
      project_slug: "keel",
      tags: ["security"],
      summary: "Short",
      body: "Words",
      source: "upload",
      source_id: null,
      provider: "rules",
      created_at: "2026-11-01T00:00:00.000Z",
      decisions: [],
      lessons: [],
    });
    expect(document.projectSlug).toBe("keel");
    expect(document.tags).toEqual(["security"]);
    const draft = draftFromRow({
      id: "draft_1",
      channel: "slack",
      recipient: "#studio",
      subject: "Note",
      body: "Please read",
      status: "draft",
      document_id: null,
      created_at: "2026-11-01T00:00:00.000Z",
      sent_at: null,
      detail: null,
    });
    expect(draft.status).toBe("draft");
  });
});
