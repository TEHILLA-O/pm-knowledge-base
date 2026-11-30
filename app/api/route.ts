import { API_CATALOG } from "@/lib/catalog";
import { guardPublic } from "@/lib/guard";
import { json } from "@/lib/http";

export const dynamic = "force-dynamic";

export function GET(request: Request) {
  const limited = guardPublic(request);
  if (limited) return limited;
  return json({ name: "Project Knowledge Management", routes: API_CATALOG });
}
