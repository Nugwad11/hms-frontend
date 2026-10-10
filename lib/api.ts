/**
 * Browser-side API client.
 *
 * ## Credentials
 *
 * The backend authenticates by `Authorization: Bearer <accessToken>` and does
 * **not** fall back to the access cookie — `/auth/me`, `/auth/logout` and the
 * rest read the header only. The access cookie is still set (httpOnly, short
 * TTL), and `/auth/refresh` reads the refresh cookie. So this client keeps the
 * access token in memory and sends it as a Bearer header; it never tries to read
 * a cookie, which JavaScript cannot do anyway.
 *
 * A full page reload empties that memory. Every authenticated call therefore
 * refreshes from the httpOnly refresh cookie first when it has no token, and a
 * `401` mid-flight triggers a single refresh-then-retry. Concurrent refreshes
 * are coalesced through one in-flight promise so a burst of `401`s produces one
 * rotation, not a replay (the backend treats a reused refresh token as theft and
 * revokes the whole chain).
 *
 * ## Base URL
 *
 * Requests go to `/api/v1/*` on the current origin, which `next.config.ts`
 * rewrites to the backend. Same origin means the backend's `Set-Cookie` lands on
 * this app and CORS never applies.
 */
import { ApiError, toApiError } from "./api-problem";
import type { IssuedSession, SessionProfile } from "./session-types";

const BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? "/api/v1";

/** The access token for the current tab. Never persisted; never in a cookie. */
let accessToken: string | null = null;

/** A refresh in flight, shared so concurrent callers await one rotation. */
let refreshInFlight: Promise<string> | null = null;

/** Sets the in-memory access token (after login or refresh). */
export function setAccessToken(token: string | null): void {
  accessToken = token;
}

/** The current in-memory access token, if any. */
export function getAccessToken(): string | null {
  return accessToken;
}

/** Options for {@link apiFetch}. `auth` defaults to true. */
export interface ApiFetchOptions extends Omit<RequestInit, "body"> {
  /** JSON-serialisable request body; encoded and content-typed automatically. */
  body?: unknown;
  /** Send/refresh credentials. Set false for the anonymous auth routes. */
  auth?: boolean;
}

/**
 * Calls the API and returns the unwrapped `data` field.
 *
 * @throws {ApiError} for any non-2xx response.
 */
export async function apiFetch<T>(path: string, options: ApiFetchOptions = {}): Promise<T> {
  const { auth = true, body, headers, ...rest } = options;

  if (auth && accessToken === null) {
    // First call of a fresh page load: try the refresh cookie before giving up.
    await ensureRefresh().catch(() => {
      // No usable session; the request below will surface the 401.
    });
  }

  const first = await request(path, { ...rest, headers, body }, auth);

  if (first.status === 401 && auth) {
    // The access token expired (or was never valid). Rotate once, then retry.
    await ensureRefresh().catch(async (cause: unknown) => {
      throw cause instanceof ApiError ? cause : await toApiError(first);
    });
    const retried = await request(path, { ...rest, headers, body }, auth);
    if (!retried.ok) throw await toApiError(retried);
    return unwrap<T>(retried);
  }

  if (!first.ok) throw await toApiError(first);
  return unwrap<T>(first);
}

/** Signs in and stores the returned access token for this tab. */
export async function login(input: {
  email: string;
  password: string;
  remember?: boolean;
  deviceLabel?: string;
  facility?: string;
}): Promise<IssuedSession> {
  const session = await apiFetch<IssuedSession>("/auth/login", {
    method: "POST",
    auth: false,
    body: input,
  });
  setAccessToken(session.accessToken);
  return session;
}

/**
 * Signs out and forgets the access token.
 *
 * Best-effort: if the session cannot be reached (already expired, backend down)
 * the local token is still cleared, so the user is not stranded "signed in" to
 * an unusable session. Server-side cookie clearing rides on the response.
 */
export async function logout(): Promise<void> {
  try {
    if (accessToken === null) await ensureRefresh().catch(() => undefined);
    if (accessToken !== null) {
      await apiFetch<void>("/auth/logout", { method: "POST" });
    }
  } finally {
    setAccessToken(null);
  }
}

/** The current user's profile, rebuilt from the database. */
export function getMe(): Promise<SessionProfile> {
  return apiFetch<SessionProfile>("/auth/me");
}

/* ----------------------------------------------------------------- internals */

/** One fetch with Bearer + same-origin cookies, no retry logic. */
function request(path: string, options: ApiFetchOptions, auth: boolean): Promise<Response> {
  const headers = new Headers(options.headers);
  headers.set("Accept", "application/json");
  if (auth && accessToken !== null) headers.set("Authorization", `Bearer ${accessToken}`);

  let body: BodyInit | undefined;
  if (options.body !== undefined && options.body !== null) {
    if (options.body instanceof FormData || typeof options.body === "string") {
      body = options.body;
    } else {
      headers.set("Content-Type", "application/json");
      body = JSON.stringify(options.body);
    }
  }

  return fetch(`${BASE_URL}${path}`, {
    ...options,
    headers,
    body,
    credentials: "include",
    cache: "no-store",
  });
}

/** Rotates the session from the refresh cookie, coalescing concurrent callers. */
function ensureRefresh(): Promise<string> {
  if (refreshInFlight !== null) return refreshInFlight;

  const inFlight = refreshFromCookie().finally(() => {
    if (refreshInFlight === inFlight) refreshInFlight = null;
  });
  refreshInFlight = inFlight;
  return inFlight;
}

/** The single refresh exchange. Rotates the cookie pair and stores the token. */
async function refreshFromCookie(): Promise<string> {
  const response = await fetch(`${BASE_URL}/auth/refresh`, {
    method: "POST",
    headers: { Accept: "application/json" },
    credentials: "include",
    cache: "no-store",
  });

  if (!response.ok) {
    accessToken = null;
    throw await toApiError(response);
  }

  const body = (await response.json()) as { data: IssuedSession };
  accessToken = body.data.accessToken;
  return accessToken;
}

/** Unwraps the `{ data }` success envelope; 204 has no body. */
async function unwrap<T>(response: Response): Promise<T> {
  if (response.status === 204) return undefined as T;
  const body = (await response.json()) as { data: T };
  return body.data;
}
