export class ParseError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ParseError";
  }
}

function extension(filename: string): string {
  const part = filename.toLowerCase().split(".").pop() ?? "";
  return part;
}

export function assertSupported(filename: string): string {
  const ext = extension(filename);
  if (ext === "txt" || ext === "md" || ext === "markdown" || ext === "pdf" || ext === "docx") return ext;
  throw new ParseError("Use a PDF, DOCX, Markdown, or text file.");
}

export async function parseUpload(filename: string, data: Buffer): Promise<string> {
  const ext = assertSupported(filename);
  if (ext === "txt" || ext === "md" || ext === "markdown") {
    const text = data.toString("utf8").replace(/^\uFEFF/, "").trim();
    if (!text) throw new ParseError("That file has no text.");
    return text;
  }
  if (ext === "docx") {
    const mammoth = await import("mammoth");
    const result = await mammoth.extractRawText({ buffer: data });
    const text = result.value.trim();
    if (!text) throw new ParseError("No text found in that document.");
    return text;
  }
  const { extractText } = await import("unpdf");
  const extracted = await extractText(new Uint8Array(data), { mergePages: true });
  const text = extracted.text.trim();
  if (!text) throw new ParseError("No text found in that PDF. Scanned pages need a text layer.");
  return text;
}
