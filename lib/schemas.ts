import { z } from "zod";
import { DECISION_STATUSES, DOC_TYPES, LESSON_OUTCOMES } from "@/lib/types";

export const decisionSchema = z.object({
  title: z.string().min(1).max(180),
  date: z.string().nullable(),
  owner: z.string().nullable(),
  status: z.enum(DECISION_STATUSES),
  rationale: z.string().min(1).max(1200),
  passage: z.string().min(1).max(1600),
});

export const lessonSchema = z.object({
  title: z.string().min(1).max(180),
  date: z.string().nullable(),
  owner: z.string().nullable(),
  outcome: z.enum(LESSON_OUTCOMES),
  context: z.string().min(1).max(1200),
  recommendation: z.string().min(1).max(1200),
  passage: z.string().min(1).max(1600),
});

export const categorisationSchema = z.object({
  title: z.string().min(1).max(180),
  type: z.enum(DOC_TYPES),
  projectSlug: z.string().nullable(),
  tags: z.array(z.string().min(1).max(40)).max(8),
  summary: z.string().min(1).max(600),
  decisions: z.array(decisionSchema).max(12),
  lessons: z.array(lessonSchema).max(12),
});

export const answerSchema = z.object({
  answer: z.string().min(1).max(1400),
  passageIds: z.array(z.string()).max(6),
});

export const askSchema = z.object({
  question: z.string().trim().min(2).max(1000),
  projectSlug: z.string().trim().max(80).optional(),
  history: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string().max(2000),
      }),
    )
    .max(8)
    .optional(),
});

export const ingestSchema = z.object({
  filename: z.string().trim().min(1).max(180).optional(),
  title: z.string().trim().min(1).max(180).optional(),
  text: z.string().trim().min(1).max(200_000),
  source: z.enum(["upload", "drive", "notion"]).optional(),
  sourceId: z.string().trim().min(1).max(200).optional(),
});

export const pipelineSchema = z.object({
  trigger: z.string().trim().max(40).optional(),
  filename: z.string().trim().min(1).max(180).optional(),
  title: z.string().trim().min(1).max(180).optional(),
  text: z.string().trim().max(200_000).optional(),
});

export const searchQuerySchema = z.object({
  q: z.string().trim().max(300).optional(),
  type: z.string().trim().max(40).optional(),
  project: z.string().trim().max(80).optional(),
  tag: z.string().trim().max(40).optional(),
  tab: z.string().trim().max(40).optional(),
  status: z.string().trim().max(40).optional(),
  outcome: z.string().trim().max(40).optional(),
});

export const loginSchema = z.object({
  password: z.string().min(8).max(200),
});

export const draftSchema = z.object({
  channel: z.enum(["slack", "email"]),
  recipient: z.string().trim().min(2).max(160),
  subject: z.string().trim().min(2).max(180),
  body: z.string().trim().min(2).max(4000),
  documentId: z.string().trim().max(80).nullable().optional(),
});
