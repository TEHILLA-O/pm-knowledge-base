import { listDrive } from "@/lib/adapters/drive";
import { listNotion } from "@/lib/adapters/notion";
import { ingestDocument } from "@/lib/store";

export async function syncSources() {
  const added: { id: string; title: string; source: string }[] = [];
  let skipped = 0;
  const errors: string[] = [];
  let drive: { mode: "mock" | "live"; found: number } = { mode: "mock", found: 0 };
  let notion: { mode: "mock" | "live"; found: number } = { mode: "mock", found: 0 };

  try {
    const listed = await listDrive();
    drive = { mode: listed.mode, found: listed.documents.length };
    for (const doc of listed.documents) {
      const result = await ingestDocument({
        filename: doc.filename,
        text: doc.text,
        title: doc.title,
        source: "drive",
        sourceId: doc.sourceId,
        model: true,
      });
      if (result.created) added.push({ id: result.document.id, title: result.document.title, source: "drive" });
      else skipped += 1;
    }
  } catch (error) {
    console.error("Drive sync failed:", error instanceof Error ? error.message : "unknown");
    errors.push("Google Drive could not be read.");
  }

  try {
    const listed = await listNotion();
    notion = { mode: listed.mode, found: listed.documents.length };
    for (const doc of listed.documents) {
      const result = await ingestDocument({
        filename: doc.filename,
        text: doc.text,
        title: doc.title,
        source: "notion",
        sourceId: doc.sourceId,
        model: true,
      });
      if (result.created) added.push({ id: result.document.id, title: result.document.title, source: "notion" });
      else skipped += 1;
    }
  } catch (error) {
    console.error("Notion sync failed:", error instanceof Error ? error.message : "unknown");
    errors.push("Notion could not be read.");
  }

  return { added, skipped, errors, drive, notion };
}
