import { copy, typeLabel } from "@/lib/copy";
import type { DocType } from "@/lib/types";
import { cn } from "@/lib/cn";

const TINT: Record<DocType, string> = {
  project_doc: "tint-violet",
  decision: "tint-green",
  lesson: "tint-amber",
  risk: "tint-rose",
  process: "tint-blue",
  template: "tint-blue",
};

export function TypePill({ type }: { type: DocType }) {
  return <span className={cn("pill", TINT[type])}>{typeLabel(type)}</span>;
}

export function StatusPill({ status }: { status: keyof typeof copy.statuses }) {
  const tint = status === "accepted" ? "tint-green" : status === "proposed" ? "tint-amber" : status === "rejected" ? "tint-rose" : "tint-ink";
  return <span className={cn("pill", tint)}>{copy.statuses[status]}</span>;
}

export function OutcomePill({ outcome }: { outcome: "worked" | "failed" | "mixed" }) {
  const tint = outcome === "worked" ? "tint-green" : outcome === "failed" ? "tint-rose" : "tint-amber";
  return <span className={cn("pill", tint)}>{copy.outcomes[outcome]}</span>;
}
