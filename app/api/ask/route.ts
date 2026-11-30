import { json, readBody } from "@/lib/http";
import { askSchema } from "@/lib/schemas";
import { askQuestion } from "@/lib/search";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const body = await readBody(request, askSchema);
  if (!body.ok) return body.response;
  const answer = await askQuestion({
    question: body.data.question,
    projectSlug: body.data.projectSlug,
    history: body.data.history,
  });
  return json(answer);
}
