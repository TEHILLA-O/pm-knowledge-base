export const DOC_TYPES = [
  "project_doc",
  "decision",
  "lesson",
  "risk",
  "process",
  "template",
] as const;

export type DocType = (typeof DOC_TYPES)[number];

export const DECISION_STATUSES = ["proposed", "accepted", "superseded", "rejected"] as const;
export type DecisionStatus = (typeof DECISION_STATUSES)[number];

export const LESSON_OUTCOMES = ["worked", "failed", "mixed"] as const;
export type LessonOutcome = (typeof LESSON_OUTCOMES)[number];

export const SOURCES = ["seed", "upload", "drive", "notion"] as const;
export type SourceKind = (typeof SOURCES)[number];

export const PROVIDERS = ["gemini", "groq", "openai", "rules"] as const;
export type ProviderId = (typeof PROVIDERS)[number];

export type Project = {
  slug: string;
  name: string;
  client: string;
  industry: string;
  summary: string;
  aliases: string[];
};

export type DecisionDraft = {
  title: string;
  date: string | null;
  owner: string | null;
  status: DecisionStatus;
  rationale: string;
  passage: string;
};

export type LessonDraft = {
  title: string;
  date: string | null;
  owner: string | null;
  outcome: LessonOutcome;
  context: string;
  recommendation: string;
  passage: string;
};

export type Categorisation = {
  title: string;
  type: DocType;
  projectSlug: string | null;
  tags: string[];
  summary: string;
  decisions: DecisionDraft[];
  lessons: LessonDraft[];
};

export type Passage = {
  id: string;
  documentId: string;
  index: number;
  heading: string | null;
  text: string;
  embedding: number[];
};

export type Decision = DecisionDraft & {
  id: string;
  documentId: string;
  projectSlug: string | null;
};

export type Lesson = LessonDraft & {
  id: string;
  documentId: string;
  projectSlug: string | null;
};

export type DocumentRecord = {
  id: string;
  filename: string;
  source: SourceKind;
  sourceId: string | null;
  createdAt: string;
  text: string;
  title: string;
  type: DocType;
  projectSlug: string | null;
  tags: string[];
  summary: string;
  provider: ProviderId;
  decisions: Decision[];
  lessons: Lesson[];
  passages: Passage[];
};

export type DraftChannel = "slack" | "email";
export type DraftStatus = "draft" | "sent" | "recorded";

export type DraftMessage = {
  id: string;
  channel: DraftChannel;
  recipient: string;
  subject: string;
  body: string;
  status: DraftStatus;
  documentId: string | null;
  createdAt: string;
  sentAt: string | null;
  detail: string | null;
};

export type Citation = {
  passageId: string;
  documentId: string;
  documentTitle: string;
  projectName: string | null;
  projectSlug: string | null;
  heading: string | null;
  excerpt: string;
};

export type Answer = {
  answer: string;
  citations: Citation[];
  provider: ProviderId;
  note: string | null;
  retrieval: {
    lexical: "bm25";
    vectors: "local" | "openai";
    store: "memory" | "pgvector";
  };
};
