import { describe, expect, it } from "vitest";
import { DRIVE_SAMPLES } from "@/lib/adapters/drive";
import { NOTION_SAMPLES } from "@/lib/adapters/notion";
import { categoriseWithRules } from "@/lib/categorise";
import { categorisationSchema } from "@/lib/schemas";
import { SEED_DOCUMENTS } from "@/lib/seed/documents";
import { PROJECTS } from "@/lib/projects";
import { hasHyphen } from "@/lib/plain";
import { statusNarrative } from "@/lib/status";
import { bm25Scores } from "@/lib/bm25";
import { chunkText } from "@/lib/chunk";
import { cosine, embedLocal } from "@/lib/embeddings";
import { buildDocument } from "@/lib/documents";
import { composeAnswer } from "@/lib/answer";
import { hybridRank, collectPassages } from "@/lib/retrieve";
import { copy, sampleQuestions, team } from "@/lib/copy";

const expected: Record<string, { type: string; project: string; decisions: number; lessons: number }> = {
  "keel-passkeys.md": { type: "decision", project: "keel", decisions: 2, lessons: 0 },
  "keel-pilot-lesson.md": { type: "lesson", project: "keel", decisions: 0, lessons: 1 },
  "keel-risks.md": { type: "risk", project: "keel", decisions: 0, lessons: 0 },
  "lumen-discovery.md": { type: "project_doc", project: "lumen", decisions: 0, lessons: 0 },
  "lumen-queue-decision.md": { type: "decision", project: "lumen", decisions: 1, lessons: 0 },
  "lumen-language-lesson.md": { type: "lesson", project: "lumen", decisions: 0, lessons: 1 },
  "harbor-ia.md": { type: "project_doc", project: "harbor", decisions: 0, lessons: 0 },
  "harbor-consultation-lesson.md": { type: "lesson", project: "harbor", decisions: 0, lessons: 1 },
  "harbor-access-risk.md": { type: "risk", project: "harbor", decisions: 0, lessons: 0 },
  "vesper-brief.md": { type: "project_doc", project: "vesper", decisions: 0, lessons: 0 },
  "vesper-expiry-decision.md": { type: "decision", project: "vesper", decisions: 1, lessons: 0 },
  "vesper-brand-process.md": { type: "process", project: "vesper", decisions: 0, lessons: 0 },
  "orchard-checkout-decision.md": { type: "decision", project: "orchard", decisions: 1, lessons: 0 },
  "orchard-incident-lesson.md": { type: "lesson", project: "orchard", decisions: 0, lessons: 1 },
  "aster-weekly.md": { type: "project_doc", project: "aster", decisions: 0, lessons: 0 },
  "aster-vendor-decision.md": { type: "decision", project: "aster", decisions: 1, lessons: 0 },
  "paperlane-template.md": { type: "template", project: "paperlane", decisions: 0, lessons: 0 },
  "paperlane-drafts-decision.md": { type: "decision", project: "paperlane", decisions: 1, lessons: 0 },
  "solace-research.md": { type: "project_doc", project: "solace", decisions: 0, lessons: 0 },
  "solace-opt-in-lesson.md": { type: "lesson", project: "solace", decisions: 0, lessons: 1 },
  "studio-decision-process.md": { type: "process", project: "studio", decisions: 0, lessons: 0 },
  "studio-closeout-template.md": { type: "template", project: "studio", decisions: 0, lessons: 0 },
};

function walkStrings(value: unknown, found: string[] = []): string[] {
  if (typeof value === "string") found.push(value);
  else if (Array.isArray(value)) value.forEach((item) => walkStrings(item, found));
  else if (value && typeof value === "function") {
    for (const sample of [0, 1, 2, 8]) {
      try {
        const result = (value as (...args: unknown[]) => unknown)(sample, sample, "Keel");
        if (typeof result === "string") found.push(result);
      } catch {
        // Functions with a different shape are checked at their call sites.
      }
    }
  } else if (value && typeof value === "object") {
    Object.values(value).forEach((item) => walkStrings(item, found));
  }
  return found;
}

describe("categorisation", () => {
  it("classifies every seeded note and extracts the decision log", () => {
    expect(Object.keys(expected)).toHaveLength(SEED_DOCUMENTS.length);
    for (const doc of SEED_DOCUMENTS) {
      const result = categoriseWithRules({ filename: doc.filename, text: doc.text });
      const want = expected[doc.filename];
      expect(categorisationSchema.parse(result).title.length, doc.filename).toBeGreaterThan(0);
      expect(result.type, doc.filename).toBe(want.type);
      expect(result.projectSlug, doc.filename).toBe(want.project);
      expect(result.decisions, doc.filename).toHaveLength(want.decisions);
      expect(result.lessons, doc.filename).toHaveLength(want.lessons);
    }
  });

  it("keeps decision status and lesson outcome", () => {
    const keel = categoriseWithRules({
      filename: "keel-passkeys.md",
      text: SEED_DOCUMENTS.find((doc) => doc.filename === "keel-passkeys.md")!.text,
    });
    expect(keel.decisions.map((item) => item.status).sort()).toEqual(["accepted", "superseded"]);
    expect(keel.tags).toContain("security");
    const orchard = categoriseWithRules({
      filename: "orchard-incident-lesson.md",
      text: SEED_DOCUMENTS.find((doc) => doc.filename === "orchard-incident-lesson.md")!.text,
    });
    expect(orchard.lessons[0]?.outcome).toBe("failed");
    const vesper = categoriseWithRules({
      filename: "vesper-expiry-decision.md",
      text: SEED_DOCUMENTS.find((doc) => doc.filename === "vesper-expiry-decision.md")!.text,
    });
    expect(vesper.decisions[0]?.status).toBe("proposed");
  });

  it("extracts a decision from free prose when no section is marked", () => {
    const result = categoriseWithRules({
      filename: "notes.md",
      text: "Workshop notes for Keel at Meridian Bank. The team decided to keep the fallback for 90 days.",
    });
    expect(result.projectSlug).toBe("keel");
    expect(result.decisions[0]?.title.toLowerCase()).toContain("keep the fallback");
  });
});

describe("retrieval", () => {
  const records = SEED_DOCUMENTS.map((doc) =>
    buildDocument({
      id: doc.filename,
      filename: doc.filename,
      source: "seed",
      sourceId: doc.filename,
      createdAt: `${doc.date}T12:00:00.000Z`,
      text: doc.text,
      categorisation: categoriseWithRules(doc),
      provider: "rules",
    }),
  );
  const passages = collectPassages(records);

  it("ranks a specific note above an unrelated one", () => {
    const scores = bm25Scores(
      records.map((doc) => ({ id: doc.filename, text: doc.text })),
      "passkeys sms codes",
    );
    expect(scores.get("keel-passkeys.md") ?? 0).toBeGreaterThan(scores.get("orchard-incident-lesson.md") ?? 0);
  });

  it("puts similar notes closer in the local vector space", () => {
    const passkeys = embedLocal("passkeys replace sms codes at the bank");
    const similar = embedLocal("sms codes and passkeys for retail sign in");
    const other = embedLocal("lunar mining helium crystals");
    expect(cosine(passkeys, similar)).toBeGreaterThan(cosine(passkeys, other));
    expect(cosine(passkeys, passkeys)).toBeGreaterThan(0.99);
  });

  it("answers seeded questions with a citation from the right note", () => {
    const questions = [
      ["Why did Keel replace SMS codes with passkeys?", "keel-passkeys.md"],
      ["What did Harbor learn from the public consultation?", "harbor-consultation-lesson.md"],
      ["What should we do before a Folio Press package is published?", "paperlane-template.md"],
      ["Which telematics vendor did Aster choose?", "aster-vendor-decision.md"],
      ["What did the Orchard outage teach the team?", "orchard-incident-lesson.md"],
      ["How does Marlow Studio write a decision log?", "studio-decision-process.md"],
    ] as const;
    for (const [question, filename] of questions) {
      const hits = hybridRank(passages, question, 4);
      expect(hits[0]?.filename, question).toBe(filename);
      const answer = composeAnswer(question, hits);
      expect(answer.citations.length).toBeGreaterThan(0);
      expect(answer.citations[0]?.documentTitle.length).toBeGreaterThan(0);
      expect(hasHyphen(answer.answer), answer.answer).toBe(false);
    }
  });

  it("says when the library has no match", () => {
    const hits = hybridRank(passages, "What is the studio policy on lunar mining?");
    const answer = composeAnswer("What is the studio policy on lunar mining?", hits);
    expect(answer.citations).toHaveLength(0);
    expect(answer.answer).toMatch(/Nothing in the library/);
  });
});

describe("chunking", () => {
  it("splits a long note and keeps a short one whole", () => {
    const long = Array.from({ length: 12 }, (_, index) => `Paragraph ${index} is a full sentence about the library and the decision.`.repeat(3)).join(
      "\n\n",
    );
    expect(chunkText(`# Notes\n\n${long}`).length).toBeGreaterThan(1);
    expect(chunkText("# Note\n\nA short paragraph stays together.").length).toBe(1);
  });
});

describe("plain copy", () => {
  it("keeps sample library text and interface copy free of hyphens", () => {
    const strings = [
      ...SEED_DOCUMENTS.flatMap((doc) => [doc.text]),
      ...PROJECTS.flatMap((project) => [project.name, project.client, project.industry, project.summary, ...project.aliases]),
      ...DRIVE_SAMPLES.flatMap((doc) => [doc.title, doc.text]),
      ...NOTION_SAMPLES.flatMap((doc) => [doc.title, doc.text]),
      ...walkStrings(copy),
      ...walkStrings(team),
      ...sampleQuestions,
      statusNarrative({
        ai: { name: "rules", model: null, reason: "no key" },
        embeddings: "local",
        vectorStore: "memory",
        drive: "mock",
        notion: "mock",
        persistence: "memory",
        auth: "demo",
        apiKey: false,
        sentry: false,
        slack: false,
        gmail: false,
      }),
    ];
    const offenders = strings.filter((value) => hasHyphen(value));
    expect(offenders).toEqual([]);
  });
});
