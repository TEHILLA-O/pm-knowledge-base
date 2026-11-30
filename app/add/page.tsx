import type { Metadata } from "next";
import { SyncButton, UploadPanel } from "@/components/upload-panel";
import { currentAccess } from "@/lib/access";
import { copy } from "@/lib/copy";
import { integrationStatus, statusNarrative } from "@/lib/status";

export const metadata: Metadata = { title: copy.nav.add };

export default async function AddPage() {
  const status = integrationStatus();
  const canWrite = (await currentAccess()) === "admin";
  return (
    <div className="page space-y-6">
      <header>
        <p className="text-sm font-medium text-[var(--gold)]">{copy.studio}</p>
        <h1 className="mt-1 font-display text-4xl">{copy.addTitle}</h1>
        <p className="mt-2 max-w-2xl text-[var(--ink-soft)]">{copy.addLede}</p>
        <ol className="mt-4 flex flex-wrap gap-3 text-sm">
          {copy.steps.map((step, index) => (
            <li key={step} className="pill tint-ink">
              {index + 1}. {step}
            </li>
          ))}
        </ol>
        <p className="mt-3 text-sm text-[var(--ink-soft)]">{statusNarrative(status)}</p>
      </header>
      <UploadPanel canWrite={canWrite} />
      <section className="card p-4">
        <h2 className="font-display text-2xl">{copy.syncTitle}</h2>
        <p className="mt-2 text-sm text-[var(--ink-soft)]">{copy.syncBody}</p>
        <p className="mt-2 text-sm">{status.drive === "live" ? copy.driveLive : copy.driveDemo}</p>
        <p className="mt-1 text-sm">{status.notion === "live" ? copy.notionLive : copy.notionDemo}</p>
        <div className="mt-4">
          <SyncButton canWrite={canWrite} />
        </div>
      </section>
    </div>
  );
}
