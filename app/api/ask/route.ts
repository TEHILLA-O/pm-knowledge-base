import { guardPublic } from "@/lib/guard";
import { json, readBody } from "@/lib/http";
import { log } from "@/lib/log";
import { askSchema } from "@/lib/schemas";
import { askQuestion } from "@/lib/search";
import { captureException } from "@/lib/sentry";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const limited = guardPublic(request);
  if (limited) return limited;
  const body = await readBody(request, askSchema);
  if (!body.ok) return body.response;
  try {
    const answer = await askQuestion({
      question: body.data.question,
      projectSlug: body.data.projectSlug,
      history: body.data.history,
    });
    return json(answer);
  } catch (error) {
    log("error", "ask_failed", { message: error instanceof Error ? error.message : "unknown" });
    await captureException(error);
    return json({ error: "The archive could not answer just now." }, 500);
  }
}
