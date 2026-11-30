import { log } from "@/lib/log";
import { MIGRATION_SQL } from "@/lib/storage/schema";
import type { DraftMessage, SourceKind } from "@/lib/types";

export type StoredDocument = {
  id: string;
  filename: string;
  title: string;
  type: string;
  projectSlug: string | null;
  tags: string[];
  summary: string;
  text: string;
  source: SourceKind;
  sourceId: string | null;
  provider: string;
  createdAt: string;
  decisions: unknown[];
  lessons: unknown[];
};

export type StoredAudit = {
  id: string;
  at: string;
  action: string;
  actor: string;
  detail: string;
  meta?: Record<string, unknown>;
};

type QueryResult<T> = { rows: T[] };

export type PoolLike = {
  query: <T = Record<string, unknown>>(text: string, values?: unknown[]) => Promise<QueryResult<T>>;
};

type Env = Record<string, string | undefined>;

let pool: PoolLike | null = null;
let migrated: Promise<void> | null = null;

export function postgresEnabled(env: Env = process.env): boolean {
  if (!env.DATABASE_URL) return false;
  if (env.VITEST && env.KB_USE_PG !== "1") return false;
  return true;
}

export async function applyMigration(db: PoolLike): Promise<void> {
  await db.query(MIGRATION_SQL);
}

async function getPool(env: Env = process.env): Promise<PoolLike | null> {
  if (!postgresEnabled(env)) return null;
  if (pool) return pool;
  const { Pool } = await import("pg");
  const next = new Pool({
    connectionString: env.DATABASE_URL,
    max: 4,
    connectionTimeoutMillis: 4000,
    statement_timeout: 8000,
  });
  pool = next;
  return next;
}

async function db(env: Env = process.env): Promise<PoolLike | null> {
  const next = await getPool(env);
  if (!next) return null;
  if (!migrated) {
    migrated = applyMigration(next).catch((error) => {
      migrated = null;
      throw error;
    });
  }
  await migrated;
  return next;
}

type DocRow = {
  id: string;
  filename: string;
  title: string;
  type: string;
  project_slug: string | null;
  tags: string[] | string;
  summary: string;
  body: string;
  source: SourceKind;
  source_id: string | null;
  provider: string;
  created_at: Date | string;
  decisions: unknown;
  lessons: unknown;
};

function asArray(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

function asTags(value: string[] | string): string[] {
  if (Array.isArray(value)) return value;
  try {
    const parsed = JSON.parse(value) as unknown;
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

export function documentFromRow(row: DocRow): StoredDocument {
  return {
    id: row.id,
    filename: row.filename,
    title: row.title,
    type: row.type,
    projectSlug: row.project_slug,
    tags: asTags(row.tags),
    summary: row.summary,
    text: row.body,
    source: row.source,
    sourceId: row.source_id,
    provider: row.provider,
    createdAt: new Date(row.created_at).toISOString(),
    decisions: asArray(row.decisions),
    lessons: asArray(row.lessons),
  };
}

type DraftRow = {
  id: string;
  channel: DraftMessage["channel"];
  recipient: string;
  subject: string;
  body: string;
  status: DraftMessage["status"];
  document_id: string | null;
  created_at: Date | string;
  sent_at: Date | string | null;
  detail: string | null;
};

export function draftFromRow(row: DraftRow): DraftMessage {
  return {
    id: row.id,
    channel: row.channel,
    recipient: row.recipient,
    subject: row.subject,
    body: row.body,
    status: row.status,
    documentId: row.document_id,
    createdAt: new Date(row.created_at).toISOString(),
    sentAt: row.sent_at ? new Date(row.sent_at).toISOString() : null,
    detail: row.detail,
  };
}

export async function loadPersisted(env: Env = process.env): Promise<{
  documents: StoredDocument[];
  drafts: DraftMessage[];
  audit: StoredAudit[];
} | null> {
  const next = await db(env);
  if (!next) return null;
  const documents = await next.query<DocRow>("select * from documents order by created_at desc");
  const drafts = await next.query<DraftRow>("select * from drafts order by created_at desc");
  const audit = await next.query<{ id: string; at: Date | string; action: string; actor: string; detail: string | null; meta: Record<string, unknown> }>(
    "select * from audit_events order by at desc limit 200",
  );
  return {
    documents: documents.rows.map(documentFromRow),
    drafts: drafts.rows.map(draftFromRow),
    audit: audit.rows.map((row) => ({
      id: row.id,
      at: new Date(row.at).toISOString(),
      action: row.action,
      actor: row.actor,
      detail: row.detail ?? "",
      meta: row.meta ?? {},
    })),
  };
}

export async function upsertDocument(doc: StoredDocument, env: Env = process.env): Promise<void> {
  const next = await db(env);
  if (!next) return;
  await next.query(
    `insert into documents
      (id, filename, title, type, project_slug, tags, summary, body, source, source_id, provider, created_at, decisions, lessons)
     values ($1,$2,$3,$4,$5,$6::jsonb,$7,$8,$9,$10,$11,$12,$13::jsonb,$14::jsonb)
     on conflict (id) do update set
      filename = excluded.filename,
      title = excluded.title,
      type = excluded.type,
      project_slug = excluded.project_slug,
      tags = excluded.tags,
      summary = excluded.summary,
      body = excluded.body,
      source = excluded.source,
      source_id = excluded.source_id,
      provider = excluded.provider,
      decisions = excluded.decisions,
      lessons = excluded.lessons`,
    [
      doc.id,
      doc.filename,
      doc.title,
      doc.type,
      doc.projectSlug,
      JSON.stringify(doc.tags),
      doc.summary,
      doc.text,
      doc.source,
      doc.sourceId,
      doc.provider,
      doc.createdAt,
      JSON.stringify(doc.decisions),
      JSON.stringify(doc.lessons),
    ],
  );
}

export async function removeDocument(id: string, env: Env = process.env): Promise<void> {
  const next = await db(env);
  if (!next) return;
  await next.query("delete from documents where id = $1", [id]);
}

export async function upsertDraft(draft: DraftMessage, env: Env = process.env): Promise<void> {
  const next = await db(env);
  if (!next) return;
  await next.query(
    `insert into drafts (id, channel, recipient, subject, body, status, document_id, created_at, sent_at, detail)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
     on conflict (id) do update set status = excluded.status, sent_at = excluded.sent_at, detail = excluded.detail`,
    [draft.id, draft.channel, draft.recipient, draft.subject, draft.body, draft.status, draft.documentId, draft.createdAt, draft.sentAt, draft.detail],
  );
}

export async function insertAudit(event: StoredAudit, env: Env = process.env): Promise<void> {
  const next = await db(env);
  if (!next) return;
  await next.query(
    `insert into audit_events (id, at, action, actor, detail, meta) values ($1,$2,$3,$4,$5,$6::jsonb)
     on conflict (id) do nothing`,
    [event.id, event.at, event.action, event.actor, event.detail, JSON.stringify(event.meta ?? {})],
  );
}

export async function persistenceReady(env: Env = process.env): Promise<"postgres" | "memory" | "error"> {
  if (!postgresEnabled(env)) return "memory";
  try {
    const next = await db(env);
    if (!next) return "memory";
    await next.query("select 1 as ok");
    return "postgres";
  } catch (error) {
    log("error", "postgres_unavailable", { message: error instanceof Error ? error.message : "unknown" });
    return "error";
  }
}

export function resetPostgresForTests(): void {
  pool = null;
  migrated = null;
}
