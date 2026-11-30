import Link from "next/link";
import { copy } from "@/lib/copy";

export default function NotFound() {
  return (
    <div className="page py-16">
      <p className="text-sm font-medium text-[var(--gold)]">{copy.studio}</p>
      <h1 className="mt-2 font-display text-4xl">{copy.notFoundTitle}</h1>
      <p className="mt-3 max-w-md text-[var(--ink-soft)]">{copy.notFoundBody}</p>
      <Link className="btn btn-primary mt-6" href="/">
        {copy.backOverview}
      </Link>
    </div>
  );
}
