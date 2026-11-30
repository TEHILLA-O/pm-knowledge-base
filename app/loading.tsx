import { copy } from "@/lib/copy";

export default function Loading() {
  return (
    <div className="page py-16" aria-live="polite">
      <p className="text-[var(--ink-soft)]">{copy.asking}</p>
    </div>
  );
}
