import { NextResponse, type NextRequest } from "next/server";

/**
 * Route protection and automatic session refresh for the signed-in workspace.
 *
 * Runs before `/dashboard/*` renders.
 * 1. If an active access token is present and valid, allows the request immediately.
 * 2. If the access token has expired (or is missing) but a valid refresh cookie exists,
 *    it rotates the session with the backend, updates the request cookies for
 *    downstream Server Components, and sets the updated cookies on the response.
 * 3. If neither cookie is present or the refresh fails, redirects anonymous visitors
 *    to `/login`.
 */
const ACCESS_COOKIE = "meridian_access";
const REFRESH_COOKIE = "meridian_refresh";

/**
 * Decodes the JWT payload safely in Edge/Node runtime without external dependencies.
 */
function decodeJwtPayload(token: string): { exp?: number } | null {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return null;
    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), "=");
    const jsonStr = Buffer.from(padded, "base64").toString("utf-8");
    return JSON.parse(jsonStr) as { exp?: number };
  } catch {
    return null;
  }
}

/**
 * Returns true if the token is missing, malformed, or expires within the next 30 seconds.
 */
function isTokenExpired(token: string | undefined): boolean {
  if (!token) return true;
  const payload = decodeJwtPayload(token);
  if (!payload || typeof payload.exp !== "number") return true;
  return payload.exp * 1000 <= Date.now() + 30000;
}

function redirectToLogin(request: NextRequest): NextResponse {
  const { pathname, search } = request.nextUrl;
  const loginUrl = new URL("/login", request.url);

  const returnTo = `${pathname}${search}`;
  if (returnTo.length > 1) loginUrl.searchParams.set("next", returnTo);

  return NextResponse.redirect(loginUrl);
}

export async function proxy(request: NextRequest): Promise<NextResponse> {
  const accessToken = request.cookies.get(ACCESS_COOKIE)?.value;
  const refreshCookie = request.cookies.get(REFRESH_COOKIE)?.value;

  // 1. If neither cookie is present, redirect to login
  if (!accessToken && !refreshCookie) {
    return redirectToLogin(request);
  }

  // 2. If access token is still fresh, continue directly
  if (accessToken && !isTokenExpired(accessToken)) {
    return NextResponse.next();
  }

  // 3. Access token is missing or expired, but we have a refresh token.
  // Refresh the token pair without logging the user out!
  if (refreshCookie) {
    const backendBase =
      process.env.API_BASE_URL ??
      (process.env.API_PROXY_TARGET ? `${process.env.API_PROXY_TARGET}/api/v1` : "http://localhost:4000/api/v1");
    const refreshUrl = `${backendBase.replace(/\/$/, "")}/auth/refresh`;

    try {
      const refreshRes = await fetch(refreshUrl, {
        method: "POST",
        headers: {
          Accept: "application/json",
          Cookie: `${REFRESH_COOKIE}=${refreshCookie}`,
        },
        cache: "no-store",
      });

      if (refreshRes.ok) {
        const body = (await refreshRes.json()) as {
          data?: {
            accessToken?: string;
            refreshToken?: string;
            expiresIn?: number;
            profile?: {
              session?: {
                absoluteExpiresAt?: string;
              };
            };
          };
        };

        const newAccessToken = body?.data?.accessToken;
        const newRefreshToken = body?.data?.refreshToken;

        if (newAccessToken && newRefreshToken) {
          const maxAgeAccess = body.data?.expiresIn ?? 900;
          const absExpiresAt = body.data?.profile?.session?.absoluteExpiresAt;
          const maxAgeRefresh = absExpiresAt
            ? Math.max(0, Math.floor((Date.parse(absExpiresAt) - Date.now()) / 1000))
            : 30 * 24 * 60 * 60;

          // Propagate updated cookies into request so Server Components (e.g. getSession)
          // immediately see the new access token
          request.cookies.set(ACCESS_COOKIE, newAccessToken);
          request.cookies.set(REFRESH_COOKIE, newRefreshToken);

          const requestHeaders = new Headers(request.headers);
          const allCookies = request.cookies.getAll().map((c) => `${c.name}=${c.value}`).join("; ");
          requestHeaders.set("cookie", allCookies);

          const response = NextResponse.next({
            request: {
              headers: requestHeaders,
            },
          });

          // Set rotated cookies on the response so the browser updates them
          const isSecure = process.env.NODE_ENV === "production";
          response.cookies.set(ACCESS_COOKIE, newAccessToken, {
            path: "/",
            httpOnly: true,
            secure: isSecure,
            sameSite: "lax",
            maxAge: maxAgeAccess,
          });

          response.cookies.set(REFRESH_COOKIE, newRefreshToken, {
            path: "/",
            httpOnly: true,
            secure: isSecure,
            sameSite: "lax",
            maxAge: maxAgeRefresh,
          });

          return response;
        }
      }
    } catch (error) {
      console.error("Session auto-refresh in proxy failed:", error);
    }
  }

  // Refresh failed (e.g. session revoked or idle timeout reached) -> redirect to login
  const response = redirectToLogin(request);
  response.cookies.delete(ACCESS_COOKIE);
  response.cookies.delete(REFRESH_COOKIE);
  return response;
}

export const middleware = proxy;

export const config = {
  matcher: ["/dashboard/:path*"],
};
