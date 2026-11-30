import fs from "fs";
import path from "path";
import { deliverMessage } from "@/lib/adapters/messages";
import { buildDocument, categoriseDocument } from "@/lib/documents";
import { categoriseWithRules } from "@/lib/categorise";
import { randomId, stableId } from "@/lib/ids";
import { log } from "@/lib/log";
import { outbound } from "@/lib/net";
import { SEED_DOCUMENTS } from "@/lib/seed/documents";
import { insertAudit, loadPersisted, postgresEnabled, removeDocument, upsertDocument, upsertDraft, type StoredAudit, type StoredDocument } from "@/lib/storage/postgres";
import type { Decision, DocumentRecord, DraftChannel, DraftMessage, Lesson, SourceKind } from "@/lib/types";

type Memory = {
  documents: DocumentRecord[];
  drafts: DraftMessage[];
  audit: StoredAudit[];
};

type SavedDocument = Omit<DocumentRecord, "passages">;

type DiskFile = {
  version: 1;
  documents: SavedDocument[];
  drafts: DraftMessage[];
  audit?: StoredAudit[];
};

const globalStore = globalThis as unknown as {
  __marlowLibrary?: Memory;
  __marlowDisk?: string | null;
  __marlowReady?: Promise<Memory>;
};

function seedRecords(): DocumentRecord[] {
  return SEED_DOCUMENTS.map((doc) => {
    const categorisation = categoriseWithRules({ filename: doc.filename, text: doc.text });
    return buildDocument({
      id: stableId("doc", "seed", doc.filename),
      filename: doc.filename,
      source: "seed",
      sourceId: `seed:${doc.filename}`,
      createdAt: `${doc.date}T12:00:00.000Z`,
      text: doc.text,
      categorisation,
      provider: "rules",
    });
  });
}

function diskFile(): string | null {
  if (globalStore.__marlowDisk !== undefined) return globalStore.__marlowDisk;
  if (process.env.VITEST || process.env.KB_SKIP_DISK === "1") {
    globalStore.__marlowDisk = null;
    return null;
  }
  const candidates = [process.env.KB_DATA_DIR, path.join(process.cwd(), ".data"), path.join("/tmp", "pm-knowledge")].filter(
    (item): item is string => Boolean(item),
  );
  for (const dir of candidates) {
    try {
      fs.mkdirSync(/*turbopackIgnore: true*/ dir, { recursive: true });
      const probe = path.join(dir, ".write-probe");
      fs.writeFileSync(/*turbopackIgnore: true*/ probe, "ok");
      fs.unlinkSync(/*turbopackIgnore: true*/ probe);
      globalStore.__marlowDisk = path.join(dir, "library.json");
      return globalStore.__marlowDisk;
    } catch {
      continue;
    }
  }
  globalStore.__marlowDisk = null;
  return null;
}

function revive(saved: SavedDocument): DocumentRecord | null {
  if (!saved?.id || !saved.text || !saved.title || !saved.type) return null;
  try {
    return buildDocument({
      id: saved.id,
      filename: saved.filename,
      source: saved.source,
      sourceId: saved.sourceId,
      createdAt: saved.createdAt,
      text: saved.text,
      provider: saved.provider,
      categorisation: {
        title: saved.title,
        type: saved.type,
        projectSlug: saved.projectSlug,
        tags: saved.tags ?? [],
        summary: saved.summary,
        decisions: (saved.decisions ?? []).map(({ title, date, owner, status, rationale, passage }) => ({
          title,
          date,
          owner,
          status,
          rationale,
          passage,
        })),
        lessons: (saved.lessons ?? []).map(({ title, date, owner, outcome, context, recommendation, passage }) => ({
          title,
          date,
          owner,
          outcome,
          context,
          recommendation,
          passage,
        })),
      },
    });
  } catch {
    return null;
  }
}

function toStored(doc: DocumentRecord): StoredDocument {
  return {
    id: doc.id,
    filename: doc.filename,
    title: doc.title,
    type: doc.type,
    projectSlug: doc.projectSlug,
    tags: doc.tags,
    summary: doc.summary,
    text: doc.text,
    source: doc.source,
    sourceId: doc.sourceId,
    provider: doc.provider,
    createdAt: doc.createdAt,
    decisions: doc.decisions.map(({ title, date, owner, status, rationale, passage }) => ({ title, date, owner, status, rationale, passage })),
    lessons: doc.lessons.map(({ title, date, owner, outcome, context, recommendation, passage }) => ({
      title,
      date,
      owner,
      outcome,
      context,
      recommendation,
      passage,
    })),
  };
}

function readDisk(): DiskFile {
  const file = diskFile();
  if (!file || !fs.existsSync(/*turbopackIgnore: true*/ file)) return { version: 1, documents: [], drafts: [], audit: [] };
  try {
    const parsed = JSON.parse(fs.readFileSync(/*turbopackIgnore: true*/ file, "utf8")) as DiskFile;
    if (parsed.version !== 1) return { version: 1, documents: [], drafts: [] };
    return {
      version: 1,
      documents: Array.isArray(parsed.documents) ? parsed.documents : [],
      drafts: Array.isArray(parsed.drafts) ? parsed.drafts : [],
      audit: Array.isArray(parsed.audit) ? parsed.audit : [],
    };
  } catch {
    return { version: 1, documents: [], drafts: [] };
  }
}

function persist(memory: Memory) {
  const file = diskFile();
  if (!file) return;
  const payload: DiskFile = {
    version: 1,
    documents: memory.documents.filter((doc) => doc.source !== "seed").map((doc) => {
      const rest: SavedDocument = { ...doc };
      delete (rest as { passages?: unknown }).passages;
      return rest;
    }),
    drafts: memory.drafts,
    audit: memory.audit.slice(0, 200),
  };
  try {
    fs.writeFileSync(/*turbopackIgnore: true*/ file, JSON.stringify(payload));
  } catch (error) {
    console.error("Could not persist the library:", error instanceof Error ? error.message : "unknown");
  }
}

export function resetStore(): void {
  globalStore.__marlowLibrary = undefined;
  globalStore.__marlowReady = undefined;
}

async function hydrate(): Promise<Memory> {
  const seeded = seedRecords();
  if (postgresEnabled()) {
    const remote = await loadPersisted();
    if (!remote) throw new Error("The database could not be opened.");
    if (!remote.documents.some((doc) => doc.source === "seed")) {
      for (const doc of seeded) await upsertDocument(toStored(doc));
    }
    const extras = remote.documents
      .filter((doc) => doc.source !== "seed")
      .map((doc) =>
        revive({
          id: doc.id,
          filename: doc.filename,
          title: doc.title,
          type: doc.type as DocumentRecord["type"],
          projectSlug: doc.projectSlug,
          tags: doc.tags,
          summary: doc.summary,
          text: doc.text,
          source: doc.source,
          sourceId: doc.sourceId,
          provider: doc.provider as DocumentRecord["provider"],
          createdAt: doc.createdAt,
          decisions: doc.decisions as DocumentRecord["decisions"],
          lessons: doc.lessons as DocumentRecord["lessons"],
        }),
      )
      .filter((doc): doc is DocumentRecord => Boolean(doc));
    return { documents: [...seeded, ...extras], drafts: remote.drafts, audit: remote.audit };
  }
  const disk = readDisk();
  const extras = disk.documents
    .map(revive)
    .filter((doc): doc is DocumentRecord => Boolean(doc))
    .filter((doc) => doc.source !== "seed" && !seeded.some((item) => item.id === doc.id || item.sourceId === doc.sourceId));
  return { documents: [...seeded, ...extras], drafts: disk.drafts, audit: disk.audit ?? [] };
}

export async function readyLibrary(): Promise<Memory> {
  if (globalStore.__marlowLibrary) return globalStore.__marlowLibrary;
  if (!globalStore.__marlowReady) {
    globalStore.__marlowReady = hydrate()
      .then((memory) => {
        globalStore.__marlowLibrary = memory;
        return memory;
      })
      .catch((error) => {
        globalStore.__marlowReady = undefined;
        throw error;
      });
  }
  return globalStore.__marlowReady;
}

export async function listDocuments(): Promise<DocumentRecord[]> {
  const memory = await readyLibrary();
  return [...memory.documents].sort((a, b) => b.createdAt.localeCompare(a.createdAt) || a.title.localeCompare(b.title));
}

export async function getDocument(id: string): Promise<DocumentRecord | null> {
  const memory = await readyLibrary();
  return memory.documents.find((doc) => doc.id === id) ?? null;
}

export async function listDecisions(): Promise<Decision[]> {
  const documents = await listDocuments();
  return documents.flatMap((doc) => doc.decisions).sort((a, b) => (b.date ?? "").localeCompare(a.date ?? "") || a.title.localeCompare(b.title));
}

export async function listLessons(): Promise<Lesson[]> {
  const documents = await listDocuments();
  return documents.flatMap((doc) => doc.lessons).sort((a, b) => (b.date ?? "").localeCompare(a.date ?? "") || a.title.localeCompare(b.title));
}

export async function listAudit(): Promise<StoredAudit[]> {
  const memory = await readyLibrary();
  return [...memory.audit].sort((a, b) => b.at.localeCompare(a.at));
}

export async function recordAudit(action: string, actor: string, detail: string, meta: Record<string, unknown> = {}): Promise<void> {
  const memory = await readyLibrary();
  const event: StoredAudit = { id: randomId("audit"), at: new Date().toISOString(), action, actor, detail, meta };
  memory.audit.unshift(event);
  memory.audit = memory.audit.slice(0, 200);
  log("info", action, { actor, detail });
  try {
    await insertAudit(event);
    persist(memory);
  } catch (error) {
    log("error", "audit_persist_failed", { message: error instanceof Error ? error.message : "unknown" });
  }
}

export async function ingestDocument(input: {
  filename: string;
  text: string;
  source?: SourceKind;
  sourceId?: string | null;
  title?: string;
  createdAt?: string;
  model?: boolean;
}): Promise<{ document: DocumentRecord; provider: DocumentRecord["provider"]; created: boolean; note: string | null }> {
  const source = input.source ?? "upload";
  const sourceId = input.sourceId ?? null;
  const memory = await readyLibrary();
  if (sourceId) {
    const existing = memory.documents.find((doc) => doc.source === source && doc.sourceId === sourceId);
    if (existing) return { document: existing, provider: existing.provider, created: false, note: null };
  }
  const text = input.title && !input.text.trim().startsWith("#") ? `# ${input.title}\n\n${input.text}` : input.text.trim();
  const categorised = await categoriseDocument({
    filename: input.filename,
    text,
    model: input.model !== false && source !== "seed",
  });
  const document = buildDocument({
    id: sourceId ? stableId("doc", source, sourceId) : randomId("doc"),
    filename: input.filename,
    source,
    sourceId,
    createdAt: input.createdAt ?? new Date().toISOString(),
    text,
    categorisation: categorised.categorisation,
    provider: categorised.provider,
  });
  memory.documents.unshift(document);
  persist(memory);
  if (document.source !== "seed") await upsertDocument(toStored(document));
  return { document, provider: categorised.provider, created: true, note: categorised.note };
}

export async function deleteDocument(id: string): Promise<{ ok: true } | { ok: false; error: string }> {
  const memory = await readyLibrary();
  const document = memory.documents.find((doc) => doc.id === id);
  if (!document) return { ok: false, error: "That document is not in the library." };
  if (document.source === "seed") return { ok: false, error: "Seeded sample notes stay in the demo library." };
  memory.documents = memory.documents.filter((doc) => doc.id !== id);
  persist(memory);
  await removeDocument(id);
  return { ok: true };
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function createDraft(input: {
  channel: DraftChannel;
  recipient: string;
  subject: string;
  body: string;
  documentId?: string | null;
}): Promise<{ draft: DraftMessage } | { error: string }> {
  if (input.channel === "email" && !EMAIL.test(input.recipient)) {
    return { error: "Enter a valid email address." };
  }
  if (input.channel === "slack" && !input.recipient.startsWith("#") && !input.recipient.startsWith("@")) {
    return { error: "Add a Slack channel or person, for example #studio." };
  }
  const draft: DraftMessage = {
    id: randomId("draft"),
    channel: input.channel,
    recipient: input.recipient,
    subject: input.subject,
    body: input.body,
    status: "draft",
    documentId: input.documentId ?? null,
    createdAt: new Date().toISOString(),
    sentAt: null,
    detail: null,
  };
  const memory = await readyLibrary();
  memory.drafts.unshift(draft);
  persist(memory);
  await upsertDraft(draft);
  return { draft };
}

export async function listDrafts(): Promise<DraftMessage[]> {
  const memory = await readyLibrary();
  return [...memory.drafts].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function approveDraft(
  id: string,
  deps?: { fetchImpl?: typeof fetch; env?: Record<string, string | undefined> },
): Promise<{ draft: DraftMessage } | { error: string }> {
  const memory = await readyLibrary();
  const draft = memory.drafts.find((item) => item.id === id);
  if (!draft) return { error: "That draft is not in the outbox." };
  if (draft.status !== "draft") return { draft };
  try {
    const delivery = await deliverMessage(draft, deps?.env ?? process.env, deps?.fetchImpl ?? outbound);
    draft.status = delivery.status;
    draft.detail = delivery.detail;
    draft.sentAt = new Date().toISOString();
    persist(memory);
    await upsertDraft(draft);
    return { draft };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "The draft is still waiting." };
  }
}
