import { outbound } from "@/lib/net";

export type NotionDocument = {
  source: "notion";
  sourceId: string;
  filename: string;
  title: string;
  text: string;
  mime: string;
};

export const NOTION_SAMPLES: NotionDocument[] = [
  {
    source: "notion",
    sourceId: "notion-sample-glossary",
    filename: "studio-glossary.md",
    title: "Studio glossary for plain language",
    mime: "text/markdown",
    text: `# Process: Studio glossary for plain language

Marlow Studio practice. Use these words in guest, patient, and resident facing copy.

Say sign in. Say about 15 minutes when you know a range. Say we are reviewing this instead of referred unless you also explain the word.

Do not invent a friendlier status that hides the official one. Show both.

## Steps

1. Prefer the word a resident already used in research.
2. Keep the official code when a professional audience needs it.
3. Put the plain sentence beside the code, not instead of it.`,
  },
  {
    source: "notion",
    sourceId: "notion-sample-aster-visit",
    filename: "aster-depot-visit.md",
    title: "Aster depot visit in Leeds",
    mime: "text/markdown",
    text: `# Discovery notes: Aster depot visit in Leeds

Visit notes from the Calder Logistics depot in Leeds for the Aster project.

Dispatchers stand up when a vehicle goes quiet. They want the board to say tunnel, weak signal, or device off before they call the driver.

The yard on the north side drops signal for about two minutes. A quiet warning at one minute will cry wolf. Ten minutes, which the weekly update already uses, matched what the room asked for.`,
  },
];

export function notionMode(env: Record<string, string | undefined> = process.env): "mock" | "live" {
  return env.NOTION_API_KEY && env.NOTION_DATABASE_ID ? "live" : "mock";
}

type RichText = { plain_text?: string };
type Block = {
  id: string;
  type: string;
  has_children?: boolean;
  [key: string]: unknown;
};

function richText(block: Block): string {
  const payload = block[block.type] as { rich_text?: RichText[] } | undefined;
  return (payload?.rich_text ?? []).map((item) => item.plain_text ?? "").join("");
}

const HEADING: Record<string, string> = {
  heading_1: "# ",
  heading_2: "## ",
  heading_3: "### ",
};

async function blocksToText(
  blockId: string,
  env: Record<string, string | undefined>,
  fetchImpl: typeof fetch,
  depth = 0,
): Promise<string> {
  if (depth > 2) return "";
  const lines: string[] = [];
  let cursor: string | undefined;
  for (let page = 0; page < 5; page += 1) {
    const url = new URL(`https://api.notion.com/v1/blocks/${blockId}/children`);
    url.searchParams.set("page_size", "50");
    if (cursor) url.searchParams.set("start_cursor", cursor);
    const response = await fetchImpl(url, {
      headers: {
        Authorization: `Bearer ${env.NOTION_API_KEY}`,
        "Notion-Version": "2022-06-28",
      },
    });
    if (!response.ok) throw new Error("Notion could not be read.");
    const payload = (await response.json()) as { results?: Block[]; has_more?: boolean; next_cursor?: string };
    for (const block of payload.results ?? []) {
      const text = richText(block);
      if (HEADING[block.type]) lines.push(`${HEADING[block.type]}${text}`);
      else if (block.type === "bulleted_list_item" || block.type === "numbered_list_item") lines.push(`* ${text}`);
      else if (text) lines.push(text);
      if (block.has_children) {
        const child = await blocksToText(block.id, env, fetchImpl, depth + 1);
        if (child) lines.push(child);
      }
    }
    if (!payload.has_more || !payload.next_cursor) break;
    cursor = payload.next_cursor;
  }
  return lines.join("\n");
}

export async function listNotion(
  env: Record<string, string | undefined> = process.env,
  fetchImpl: typeof fetch = outbound,
): Promise<{ mode: "mock" | "live"; documents: NotionDocument[] }> {
  if (notionMode(env) === "mock") return { mode: "mock", documents: NOTION_SAMPLES };
  const response = await fetchImpl(`https://api.notion.com/v1/databases/${env.NOTION_DATABASE_ID}/query`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env.NOTION_API_KEY}`,
      "Notion-Version": "2022-06-28",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ page_size: 20 }),
  });
  if (!response.ok) throw new Error("Notion could not be read.");
  const payload = (await response.json()) as {
    results?: { id: string; properties?: Record<string, { type?: string; title?: RichText[] }> }[];
  };
  const documents: NotionDocument[] = [];
  for (const page of payload.results ?? []) {
    const titleProp = Object.values(page.properties ?? {}).find((property) => property.type === "title");
    const title = (titleProp?.title ?? []).map((item) => item.plain_text ?? "").join("") || "Untitled page";
    const text = await blocksToText(page.id, env, fetchImpl);
    if (!text.trim()) continue;
    documents.push({
      source: "notion",
      sourceId: page.id,
      filename: `${title}.md`,
      title,
      text: `# ${title}\n\n${text}`,
      mime: "text/markdown",
    });
  }
  return { mode: "live", documents };
}
