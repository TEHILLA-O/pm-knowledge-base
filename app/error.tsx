"use client";

import { copy } from "@/lib/copy";

export default function ErrorView({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="page py-16">
      <h1 className="font-display text-4xl">{copy.errorTitle}</h1>
      <button className="btn btn-primary mt-6" type="button" onClick={() => reset()}>
        {copy.tryAgain}
      </button>
    </div>
  );
}
