import { PROJECTS } from "@/lib/projects";
import type { DocType, DocumentRecord } from "@/lib/types";

export function buildStats(documents: DocumentRecord[], now = new Date()) {
  const decisions = documents.flatMap((doc) => doc.decisions);
  const lessons = documents.flatMap((doc) => doc.lessons);
  const weekAgo = now.getTime() - 7 * 24 * 60 * 60 * 1000;
  const slugs = new Set(documents.map((doc) => doc.projectSlug).filter((slug): slug is string => Boolean(slug)));
  const industries = new Set(PROJECTS.filter((project) => slugs.has(project.slug)).map((project) => project.industry));
  return {
    documents: documents.length,
    addedThisWeek: documents.filter((doc) => Date.parse(doc.createdAt) >= weekAgo).length,
    decisions: decisions.length,
    accepted: decisions.filter((decision) => decision.status === "accepted").length,
    lessons: lessons.length,
    projects: slugs.size,
    industries: industries.size,
  };
}

export const GLANCE = [
  { id: "project_doc", label: "Project docs", types: ["project_doc"] as DocType[], color: "#6d5bd0" },
  { id: "decision", label: "Decisions", types: ["decision"] as DocType[], color: "#1f8a5b" },
  { id: "lesson", label: "Lessons learned", types: ["lesson"] as DocType[], color: "#c4922a" },
  { id: "risk", label: "Risks and issues", types: ["risk"] as DocType[], color: "#c45c4a" },
  { id: "practice", label: "Processes and templates", types: ["process", "template"] as DocType[], color: "#3c6fbf" },
];

export function glanceBuckets(documents: DocumentRecord[]) {
  return GLANCE.map((bucket) => ({
    ...bucket,
    count: documents.filter((doc) => bucket.types.includes(doc.type)).length,
  }));
}
