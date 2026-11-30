import type { Metadata } from "next";
import { AskPanel } from "@/components/ask-panel";
import { copy } from "@/lib/copy";

export const metadata: Metadata = { title: copy.nav.ask };

export default function AskPage() {
  return (
    <div className="page flex min-h-[70vh] flex-col">
      <AskPanel />
    </div>
  );
}
