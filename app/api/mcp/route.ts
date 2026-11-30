import { guardMcp, guardPublic } from "@/lib/guard";
import { json } from "@/lib/http";
import { handleMcp } from "@/lib/mcp";
import { log } from "@/lib/log";
import { captureException } from "@/lib/sentry";

export const dynamic = "force-dynamic";

export function GET(request: Request) {
  const limited = guardMcp(request);
  if (limited) return limited;
  return json({
    name: "project-knowledge",
    protocol: "mcp",
    message: "POST a JSON RPC message to this URL.",
  });
}

export function OPTIONS(request: Request) {
  const limited = guardPublic(request);
  if (limited) return limited;
  return new Response(null, { status: 204 });
}

export async function POST(request: Request) {
  const denied = guardMcp(request);
  if (denied) return denied;
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return json({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } }, 400);
  }
  try {
    const result = await handleMcp(payload);
    if (!result.body) return new Response(null, { status: result.status });
    return json(result.body, result.status);
  } catch (error) {
    log("error", "mcp_failed", { message: error instanceof Error ? error.message : "unknown" });
    await captureException(error);
    return json({ jsonrpc: "2.0", id: null, error: { code: -32603, message: "The tool failed." } }, 500);
  }
}
