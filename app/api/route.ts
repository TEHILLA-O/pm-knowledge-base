import { API_CATALOG } from "@/lib/catalog";
import { json } from "@/lib/http";

export const dynamic = "force-dynamic";

export function GET() {
  return json({ name: "Project Knowledge Management", routes: API_CATALOG });
}
