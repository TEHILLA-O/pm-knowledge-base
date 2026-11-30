import { NextResponse, type NextRequest } from "next/server";
import { passwordConfigured, readSession, SESSION_COOKIE } from "@/lib/auth";

function allowedOrigin(request: NextRequest): string | null {
  const origin = request.headers.get("origin");
  if (!origin) return null;
  const allow = (process.env.CORS_ORIGINS || "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
  return allow.includes(origin) ? origin : null;
}

function withCors(response: NextResponse, origin: string | null): NextResponse {
  if (!origin) return response;
  response.headers.set("Access-Control-Allow-Origin", origin);
  response.headers.set("Vary", "Origin");
  response.headers.set("Access-Control-Allow-Methods", "GET, POST, DELETE, OPTIONS");
  response.headers.set("Access-Control-Allow-Headers", "Content-Type, Authorization, X-Api-Key");
  response.headers.set("Access-Control-Allow-Credentials", "true");
  return response;
}

export function proxy(request: NextRequest) {
  const origin = allowedOrigin(request);
  if (request.method === "OPTIONS") {
    if (request.nextUrl.pathname.startsWith("/api") && request.headers.get("origin") && !origin) {
      return new NextResponse(null, { status: 403 });
    }
    return withCors(new NextResponse(null, { status: 204 }), origin);
  }

  const { pathname } = request.nextUrl;
  const protectedPath = pathname === "/add" || pathname.startsWith("/drafts");
  if (protectedPath && passwordConfigured() && !readSession(request.cookies.get(SESSION_COOKIE)?.value)) {
    const login = request.nextUrl.clone();
    login.pathname = "/login";
    login.search = `?next=${encodeURIComponent(pathname)}`;
    return withCors(NextResponse.redirect(login), origin);
  }

  return withCors(NextResponse.next(), origin);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|samples|icon|opengraph-image|robots.txt|sitemap.xml).*)"],
};
