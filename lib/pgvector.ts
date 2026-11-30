import { EMBEDDING_DIM } from "@/lib/embeddings";

type PgPassage = {
  id: string;
  documentId: string;
  project: string | null;
  heading: string | null;
  content: string;
  embedding: number[];
};

type QueryResult<T> = { rows: T[] };

type PoolLike = {
  query: <T = Record<string, unknown>>(text: string, values?: unknown[]) => Promise<QueryResult<T>>;
  end: () => Promise<void>;
};

let pool: PoolLike | null = null;
let disabled = false;
let ready: Promise<boolean> | null = null;

async function getPool(): Promise<PoolLike | null> {
  if (disabled || !process.env.DATABASE_URL) return null;
  if (pool) return pool;
  try {
    const { Pool } = await import("pg");
    pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 2, connectionTimeoutMillis: 1500 });
    return pool;
  } catch (error) {
    disabled = true;
    console.error("pgvector client failed to load:", error instanceof Error ? error.message : "unknown");
    return null;
  }
}

async function withTimeout<T>(promise: Promise<T>, ms = 1500): Promise<T> {
  let timer: NodeJS.Timeout | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<T>((_, reject) => {
        timer = setTimeout(() => reject(new Error("timeout")), ms);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export function pgConfigured(): boolean {
  if (process.env.VITEST && process.env.KB_USE_PG !== "1") return false;
  return Boolean(process.env.DATABASE_URL);
}

export async function ensurePg(): Promise<boolean> {
  if (!process.env.DATABASE_URL || disabled) return false;
  if (!ready) {
    ready = (async () => {
      const client = await getPool();
      if (!client) return false;
      await withTimeout(client.query("CREATE EXTENSION IF NOT EXISTS vector"));
      await withTimeout(
        client.query(`
          CREATE TABLE IF NOT EXISTS kb_passages (
            id text PRIMARY KEY,
            document_id text NOT NULL,
            project text,
            heading text,
            content text NOT NULL,
            embedding vector(${EMBEDDING_DIM})
          )
        `),
      );
      return true;
    })().catch((error: unknown) => {
      disabled = true;
      ready = null;
      console.error("pgvector setup failed:", error instanceof Error ? error.message : "unknown");
      return false;
    });
  }
  return ready;
}

function vectorLiteral(values: number[]): string {
  return `[${values.map((value) => (Number.isFinite(value) ? value.toFixed(6) : "0")).join(",")}]`;
}

export async function upsertPassages(passages: PgPassage[]): Promise<boolean> {
  if (!(await ensurePg()) || passages.length === 0) return false;
  const client = await getPool();
  if (!client) return false;
  try {
    for (const passage of passages) {
      if (passage.embedding.length !== EMBEDDING_DIM) continue;
      await withTimeout(
        client.query(
          `INSERT INTO kb_passages (id, document_id, project, heading, content, embedding)
           VALUES ($1, $2, $3, $4, $5, $6::vector)
           ON CONFLICT (id) DO UPDATE SET content = EXCLUDED.content, embedding = EXCLUDED.embedding, project = EXCLUDED.project, heading = EXCLUDED.heading`,
          [
            passage.id,
            passage.documentId,
            passage.project,
            passage.heading,
            passage.content,
            vectorLiteral(passage.embedding),
          ],
        ),
      );
    }
    return true;
  } catch (error) {
    disabled = true;
    console.error("pgvector upsert failed:", error instanceof Error ? error.message : "unknown");
    return false;
  }
}

export async function searchPg(vector: number[], limit = 8): Promise<{ id: string; score: number }[] | null> {
  if (!(await ensurePg())) return null;
  const client = await getPool();
  if (!client || vector.length !== EMBEDDING_DIM) return null;
  try {
    const result = await withTimeout(
      client.query<{ id: string; score: number }>(
        `SELECT id, 1 - (embedding <=> $1::vector) AS score
         FROM kb_passages
         ORDER BY embedding <=> $1::vector
         LIMIT $2`,
        [vectorLiteral(vector), limit],
      ),
    );
    return result.rows.map((row) => ({ id: row.id, score: Number(row.score) }));
  } catch (error) {
    disabled = true;
    console.error("pgvector search failed:", error instanceof Error ? error.message : "unknown");
    return null;
  }
}

export function disablePgForTests(): void {
  disabled = true;
  ready = null;
}
