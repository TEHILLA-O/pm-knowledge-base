import { outbound } from "@/lib/net";
import { parseUpload } from "@/lib/parsers";

export type RemoteDocument = {
  source: "drive" | "notion";
  sourceId: string;
  filename: string;
  title: string;
  text: string;
  mime: string;
};

export const DRIVE_SAMPLES: RemoteDocument[] = [
  {
    source: "drive",
    sourceId: "drive-sample-keel-script",
    filename: "keel-counter-script.md",
    title: "Write the counter script with branch staff",
    mime: "text/markdown",
    text: `# Lesson: Write the counter script with branch staff

Extra note from the Keel workshop at Meridian Bank.

## Lesson

Title: Write the counter script with the people who say it
Outcome: worked
Date: 28 Nov 2026
Owner: Priya Shah
Context: The first passkey script was written in the studio and sounded like a manual. Branch staff in Manchester rewrote it in their own words and customers stopped asking them to repeat it.
Recommendation: Draft the script on site with the person who will say it. Read it aloud before it is called final.`,
  },
  {
    source: "drive",
    sourceId: "drive-sample-vesper-names",
    filename: "vesper-tier-names.md",
    title: "Vesper tier names",
    mime: "text/markdown",
    text: `# Discovery notes: Vesper tier names

Working notes for Vesper at Solstice Hotels. No decision is recorded in this note.

Guests understood Member and Host. They did not understand names taken from metals. The brand team will bring two naming routes to the next review.

Dining points and stay points still sit in one purse in every sketch.`,
  },
];

export function driveMode(env: Record<string, string | undefined> = process.env): "mock" | "live" {
  return env.GOOGLE_DRIVE_ACCESS_TOKEN && env.GOOGLE_DRIVE_FOLDER_ID ? "live" : "mock";
}

type DriveFile = { id: string; name: string; mimeType: string };

function safeFolderId(value: string): string {
  if (!/^[A-Za-z0-9_-]+$/.test(value)) throw new Error("The Drive folder id is not valid.");
  return value;
}

export async function listDrive(
  env: Record<string, string | undefined> = process.env,
  fetchImpl: typeof fetch = outbound,
): Promise<{ mode: "mock" | "live"; documents: RemoteDocument[] }> {
  if (driveMode(env) === "mock") return { mode: "mock", documents: DRIVE_SAMPLES };
  const folder = safeFolderId(env.GOOGLE_DRIVE_FOLDER_ID || "");
  const query = encodeURIComponent(`'${folder}' in parents and trashed = false`);
  const response = await fetchImpl(
    `https://www.googleapis.com/drive/v3/files?q=${query}&fields=files(id,name,mimeType)&pageSize=20`,
    { headers: { Authorization: `Bearer ${env.GOOGLE_DRIVE_ACCESS_TOKEN}` } },
  );
  if (!response.ok) throw new Error("Google Drive could not be read.");
  const payload = (await response.json()) as { files?: DriveFile[] };
  const documents: RemoteDocument[] = [];
  for (const file of payload.files ?? []) {
    const text = await readDriveFile(file, env, fetchImpl);
    if (!text.trim()) continue;
    documents.push({
      source: "drive",
      sourceId: file.id,
      filename: file.name,
      title: file.name,
      mime: file.mimeType,
      text,
    });
  }
  return { mode: "live", documents };
}

async function readDriveFile(
  file: DriveFile,
  env: Record<string, string | undefined>,
  fetchImpl: typeof fetch,
): Promise<string> {
  const headers = { Authorization: `Bearer ${env.GOOGLE_DRIVE_ACCESS_TOKEN}` };
  if (file.mimeType === "application/vnd.google-apps.document") {
    const response = await fetchImpl(
      `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(file.id)}/export?mimeType=text/plain`,
      { headers },
    );
    if (!response.ok) return "";
    return await response.text();
  }
  const response = await fetchImpl(`https://www.googleapis.com/drive/v3/files/${encodeURIComponent(file.id)}?alt=media`, {
    headers,
  });
  if (!response.ok) return "";
  const data = Buffer.from(await response.arrayBuffer());
  if (/text|markdown|json/.test(file.mimeType) || /\.(md|txt|markdown)$/i.test(file.name)) {
    return data.toString("utf8");
  }
  try {
    return await parseUpload(file.name, data);
  } catch {
    return "";
  }
}
