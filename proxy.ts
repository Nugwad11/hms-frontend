import { NextResponse, type NextRequest } from "next/server";

/**
 * Route protection for the signed-in workspace.
 *
 * Next 16 renamed the `middleware` convention to `proxy`; this is the same hook
 * under the new name and runs before the route renders. It performs a cheap
 * gate — are *either* session cookies present? — and sends anonymous visitors to
 * the login page.
 *
 * The gatew is deliberately shallow. Proxy runs at the edge of every matched
 * request and must not import the server-only API client or hit the database, so
 * it checks cookie presence, not validity. The authoritative check is
 * `getSession()` in `app/(app)/layout.tsx`, which calls the backend and redirects
 * when the access cookie has expired. Proxy exists so an unauthenticated visitor
 * never renders a single dashboard frame first.
 */
const ACCESS_COOKIE = "meridian_access";
const REFRESH_COOKIE = "meridian_refresh";

export function proxy(request: NextRequest): NextResponse {
  const hasSession = request.cookies.has(ACCESS_COOKIE) || request.cookies.has(REFRESH_COOKIE);
  if (hasSession) return NextResponse.next();

  const { pathname, search } = request.nextUrl;
  const loginUrl = new URL("/login", request.url);

  // Where to send the user back to after a successful sign-in, so a bookmarked
  // deep link survives the login round trip.
  const returnTo = `${pathname}${search}`;
  if (returnTo.length > 1) loginUrl.searchParams.set("next", returnTo);

  return NextResponse.redirect(loginUrl);
}

export const config = {
  matcher: ["/dashboard/:path*"],
};
