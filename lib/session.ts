/**
 * Server-side session lookup.
 *
 * `getSession` is the one place a Server Component asks "who is signed in". It
 * forwards the request's access cookie to `GET /auth/me` and returns the profile
 * the backend rebuilds from the database, so a revoked or expired session reads
 * as `null` rather than a stale token's claims.
 *
 * The profile is returned as-is; role/permission shaping is a later concern. See
 * `lib/api-server.ts` for why this does not attempt a refresh.
 */
import { serverApiFetch } from "./api-server";
import { ApiError } from "./api-problem";
import type { SessionProfile } from "./session-types";

/**
 * The current session, or `null` when there is none.
 *
 * A `401`/`403` means "not signed in" and is a normal outcome, not an error.
 * Anything else — a `500`, or the backend being unreachable — is propagated so
 * the failure is visible instead of masquerading as a signed-out user.
 */
export async function getSession(): Promise<SessionProfile | null> {
  try {
    return await serverApiFetch<SessionProfile>("/auth/me");
  } catch (error) {
    if (error instanceof ApiError && (error.status === 401 || error.status === 403)) {
      return null;
    }
    throw error;
  }
}
