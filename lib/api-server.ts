/**
 * Server-side API client.
 *
 * This module imports `next/headers`, so it can only be used from Server
 * Components, Route Handlers and other server code — importing it into a client
 * component is a build error, which is the guard rail this file relies on.
 *
 * ## Why it does not refresh
 *
 * `authenticate` on the backend is header-only, so a server render authenticates
 * by forwarding the `meridian_access` cookie as a Bearer token. When that cookie
 * has expired the session could be renewed from `meridian_refresh`, but a Server
 * Component cannot set the rotated cookies the backend returns (`Set-Cookie`
 * only sticks from a Server Function or Route Handler). Refreshing here would
 * spend the single-use refresh token, fail to persist its replacement, and trip
 * the backend's replay defence on the next attempt — revoking the whole chain.
 * So the server uses the access cookie as-is and reports "no session" when it is
 * gone; the browser client owns renewal.
 */
import { ApiError, toApiError } from "./api-problem";

const BASE_URL = process.env.API_BASE_URL ?? "http://localhost:4000/api/v1";

/** Cookie names the backend sets — see `authenticate.ts`. */
export const ACCESS_COOKIE_NAME = "meridian_access";
export const REFRESH_COOKIE_NAME = "meridian_refresh";

export interface ServerFetchOptions {
  method?: string;
  body?: unknown;
  headers?: HeadersInit;
  cache?: RequestCache;
  next?: {
    revalidate?: number | false;
    tags?: string[];
  };
}

/**
 * Calls the API from the server and returns the unwrapped `data` field.
 *
 * @throws {ApiError} for any non-2xx response. Callers that expect a missing
 *   session should catch it and inspect `status`.
 */
export async function serverApiFetch<T>(path: string, options: ServerFetchOptions = {}): Promise<T> {
  // Imported lazily inside the function keeps `cookies()` out of module
  // evaluation, so the module can still be imported by tooling that never runs a
  // request.
  const { cookies } = await import("next/headers");
  const store = await cookies();
  const accessToken = store.get(ACCESS_COOKIE_NAME)?.value;
  const cookieHeader = store.toString();

  const headers = new Headers(options.headers);
  headers.set("Accept", "application/json");
  if (accessToken !== undefined) headers.set("Authorization", `Bearer ${accessToken}`);
  // Forward the raw cookies too, so a server call to `/auth/refresh` would work
  // even though this module deliberately never issues one.
  if (cookieHeader.length > 0) headers.set("Cookie", cookieHeader);

  let body: string | undefined;
  if (options.body !== undefined) {
    headers.set("Content-Type", "application/json");
    body = JSON.stringify(options.body);
  }

  const fetchInit: RequestInit & { next?: { revalidate?: number | false; tags?: string[] } } = {
    method: options.method ?? "GET",
    headers,
    body,
  };

  if (options.next !== undefined) {
    fetchInit.next = options.next;
  } else {
    fetchInit.cache = options.cache ?? "no-store";
  }

  const response = await fetch(`${BASE_URL}${path}`, fetchInit);

  if (!response.ok) throw await toApiError(response);
  if (response.status === 204) return undefined as T;

  const json = (await response.json()) as { data: T };
  return json.data;
}

/** True when the request carries either half of the session cookie pair. */
export async function hasSessionCookies(): Promise<boolean> {
  const { cookies } = await import("next/headers");
  const store = await cookies();
  return store.has(ACCESS_COOKIE_NAME) || store.has(REFRESH_COOKIE_NAME);
}

/** Re-exported so callers need only import from this module. */
export { ApiError };
