import { type NextRequest, NextResponse } from "next/server";
import { homeFor } from "./lib/api";
import { readClaims, SESSION_COOKIE } from "./lib/session-token";

/**
 * Sends people to the right place before a page renders:
 * signed-out users to sign-in, new users to role choice, and each role to its own area.
 * The API still checks every request; this only avoids showing the wrong screen.
 */
export function proxy(req: NextRequest) {
  // Server Actions post to the current page. Redirecting them would make the action fail,
  // for example when saving the language right after sign-in, while still on /verify.
  if (req.headers.has("next-action")) return NextResponse.next();

  const { pathname, search } = req.nextUrl;
  const claims = readClaims(req.cookies.get(SESSION_COOKIE)?.value);
  const go = (to: string) => NextResponse.redirect(new URL(to, req.url));

  if (pathname === "/admin/login") {
    return claims?.role === "ADMIN" ? go(homeFor("ADMIN")) : NextResponse.next();
  }
  if (pathname.startsWith("/admin")) {
    return claims?.role === "ADMIN" ? NextResponse.next() : go("/admin/login");
  }

  const area = pathname.startsWith("/pharmacy") ? "PHARMACIST" : pathname.startsWith("/app") ? "PATIENT" : null;
  if (area) {
    if (!claims) return go(`/login?next=${encodeURIComponent(pathname + search)}`);
    if (claims.role === null) return go("/role");
    if (claims.role !== area) return go(homeFor(claims.role));
    return NextResponse.next();
  }

  if (pathname === "/profile") {
    if (!claims) return go("/login");
    if (claims.role === null) return go("/role");
    if (claims.role === "ADMIN") return go(homeFor("ADMIN"));
  }
  if (pathname === "/role") {
    if (!claims) return go("/login");
    if (claims.role) return go(homeFor(claims.role));
  }
  if ((pathname === "/login" || pathname === "/verify") && claims?.role) {
    return go(homeFor(claims.role));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/app/:path*", "/pharmacy/:path*", "/admin/:path*", "/role", "/profile", "/login", "/verify"],
};
