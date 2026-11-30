import { json } from "@/lib/http";
import { handleMcp } from "@/lib/mcp";

export const dynamic = "force-dynamic";

export function GET() {
  return json({
    name: "project-knowledge",
    protocol: "mcp",
    message: "POST a JSON RPC message to this URL.",
  });
}

export function OPTIONS() {
  return new Response(null, {
    status: 204,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
    },
  });
}

export async function POST(request: Request) {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return json({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } }, 400);
  }
  const result = await handleMcp(payload);
  if (!result.body) return new Response(null, { status: result.status });
  return json(result.body, result.status);
}
