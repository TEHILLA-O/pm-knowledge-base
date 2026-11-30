import { formatDate } from "@/lib/format";
import { projectBySlug } from "@/lib/projects";
import type { DocType, DocumentRecord, SourceKind } from "@/lib/types";

export type LibraryItem = {
  id: string;
  title: string;
  summary: string;
  type: DocType;
  projectSlug: string | null;
  projectName: string | null;
  client: string | null;
  industry: string | null;
  tags: string[];
  createdAt: string;
  dateLabel: string;
  source: SourceKind;
  decisionCount: number;
  lessonCount: number;
};

export function toLibraryItem(doc: DocumentRecord): LibraryItem {
  const project = projectBySlug(doc.projectSlug);
  return {
    id: doc.id,
    title: doc.title,
    summary: doc.summary,
    type: doc.type,
    projectSlug: doc.projectSlug,
    projectName: project?.name ?? null,
    client: project?.client ?? null,
    industry: project?.industry ?? null,
    tags: doc.tags,
    createdAt: doc.createdAt,
    dateLabel: formatDate(doc.createdAt),
    source: doc.source,
    decisionCount: doc.decisions.length,
    lessonCount: doc.lessons.length,
  };
}

export function publicDocument(doc: DocumentRecord) {
  const project = projectBySlug(doc.projectSlug);
  return {
    id: doc.id,
    filename: doc.filename,
    source: doc.source,
    createdAt: doc.createdAt,
    dateLabel: formatDate(doc.createdAt),
    title: doc.title,
    type: doc.type,
    projectSlug: doc.projectSlug,
    projectName: project?.name ?? null,
    client: project?.client ?? null,
    tags: doc.tags,
    summary: doc.summary,
    provider: doc.provider,
    text: doc.text,
    decisions: doc.decisions.map((decision) => ({
      ...decision,
      dateLabel: formatDate(decision.date),
    })),
    lessons: doc.lessons.map((lesson) => ({
      ...lesson,
      dateLabel: formatDate(lesson.date),
    })),
    passages: doc.passages.map((passage) => ({
      id: passage.id,
      documentId: passage.documentId,
      index: passage.index,
      heading: passage.heading,
      text: passage.text,
    })),
  };
}

export function publicDecision(docTitle: string, decision: DocumentRecord["decisions"][number]) {
  const project = projectBySlug(decision.projectSlug);
  return {
    ...decision,
    documentTitle: docTitle,
    projectName: project?.name ?? null,
    dateLabel: formatDate(decision.date),
  };
}
