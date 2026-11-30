export type Chunk = { heading: string | null; text: string };

function splitLong(text: string, size = 850): string[] {
  if (text.length <= size) return [text];
  const sentences = text.split(/(?<=\.)\s+/);
  const parts: string[] = [];
  let current = "";
  for (const sentence of sentences) {
    const next = current ? `${current} ${sentence}` : sentence;
    if (next.length > size && current) {
      parts.push(current.trim());
      current = sentence;
    } else {
      current = next;
    }
  }
  if (current.trim()) parts.push(current.trim());
  return parts.length > 0 ? parts : [text.slice(0, size)];
}

export function chunkText(text: string): Chunk[] {
  const lines = text.split(/\r?\n/);
  const blocks: Chunk[] = [];
  let heading: string | null = null;
  let buffer: string[] = [];

  const flush = () => {
    const value = buffer.join("\n").trim();
    buffer = [];
    if (!value) return;
    for (const part of splitLong(value)) blocks.push({ heading, text: part });
  };

  for (const line of lines) {
    const match = /^(#{1,3})\s+(.*)$/.exec(line.trim());
    if (match) {
      flush();
      heading = match[2].trim();
      continue;
    }
    if (!line.trim() && buffer.join("\n").length > 700) {
      flush();
      continue;
    }
    buffer.push(line);
  }
  flush();

  if (blocks.length === 0 && text.trim()) return [{ heading: null, text: text.trim() }];
  return blocks;
}
