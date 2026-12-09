import { NextRequest, NextResponse } from "next/server";

/**
 * Local & Production Subdomain Tenant Router (OQ-07).
 * Routes http://<slug>.localhost:3000/* -> /s/<slug>/* transparently
 * without breaking /api, /_next, /app, /admin, or public corporate pages.
 */
export function middleware(req: NextRequest) {
  const host = (req.headers.get("host") || "").toLowerCase().split(":")[0];
  const { pathname } = req.nextUrl;

  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/api") ||
    pathname.startsWith("/s/") ||
    pathname.includes(".")
  ) {
    return NextResponse.next();
  }

  let slug: string | null = null;
  if (host.endsWith(".localhost")) {
    const candidate = host.slice(0, -".localhost".length);
    if (candidate && !candidate.includes(".") && candidate !== "www" && candidate !== "app" && candidate !== "admin") {
      slug = candidate;
    }
  } else if (host.endsWith(".marhaba.com")) {
    const candidate = host.slice(0, -".marhaba.com".length);
    if (candidate && !candidate.includes(".") && candidate !== "www" && candidate !== "app" && candidate !== "admin") {
      slug = candidate;
    }
  }

  if (slug) {
    const url = req.nextUrl.clone();
    url.pathname = `/s/${slug}${pathname === "/" ? "" : pathname}`;
    return NextResponse.rewrite(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
