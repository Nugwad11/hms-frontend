import { NextRequest } from "next/server";
import { ApiError } from "@/lib/api-problem";
import { getPatientSearch } from "@/lib/patients";

/**
 * Server-side path for the shell combobox.
 *
 * The backend API authenticates by forwarding the httpOnly `meridian_access`
 * cookie as a Bearer header inside `serverApiFetch`, so a browser cannot call
 * it directly. The combobox types into `GET /api/patient-search?q=…`, this
 * route handler runs the request on the server where the cookie is readable,
 * and the hits come back as a plain `{ data }` envelope.
 *
 * The handler is deliberately not cached (`cache: "no-store"` on the client
 * fetch, cookies read here) and never 404s on a blank `q`: nothing to search
 * is an empty list, not an error.
 *
 * An upstream failure is surfaced with its own status (401 when the session
 * has expired mid-typing, 5xx when the backend is down). The combobox shows a
 * "search unavailable" state instead of pretending the query matched nothing —
 * "no matching patient" is reserved for a real empty result.
 */
export async function GET(request: NextRequest) {
  const q = (request.nextUrl.searchParams.get("q") ?? "").trim();
  if (!q) return Response.json({ data: [] });

  try {
    const data = await getPatientSearch(q);
    return Response.json({ data });
  } catch (error) {
    const status = error instanceof ApiError ? error.status : 500;
    return Response.json({ data: [] }, { status });
  }
}