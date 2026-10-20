/**
 * The failure half of the wire contract.
 *
 * Every non-2xx response from the backend is an RFC 9457
 * `application/problem+json` document — see `hms-backend/src/http/response.ts`.
 * This module names that shape so the rest of the app never parses an error
 * body by hand.
 */

/** A per-field validation issue, mirroring the backend's `FieldIssue`. */
export interface FieldIssue {
  field: string;
  message: string;
  code?: string;
}

/** The `errors` map the backend binds straight to form inputs. */
export type ApiProblemDetails = Record<string, string | number | boolean | null>;

/** An RFC 9457 problem document, as the backend renders it. */
export interface ApiProblem {
  type: string;
  title: string;
  status: number;
  detail: string;
  instance?: string;
  /** Stable machine code, e.g. `invalid_credentials`, `rate_limited`. */
  code: string;
  requestId?: string;
  errors?: ApiProblemDetails;
  issues?: FieldIssue[];
}

/** True when an arbitrary parsed JSON value looks like a problem document. */
export function isApiProblem(value: unknown): value is ApiProblem {
  if (typeof value !== "object" || value === null) return false;
  const candidate = value as Record<string, unknown>;
  return typeof candidate.status === "number" && typeof candidate.detail === "string";
}

/**
 * A failed API call, normalised.
 *
 * Carries the parsed problem document when the response was JSON so callers can
 * read `status`, the stable `code`, per-field `errors`, and the `requestId` that
 * ties the failure to a server log line. `message` is always safe to show a user
 * because it comes from the backend's `detail`, which the error hierarchy
 * guarantees is user-safe.
 */
export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly problem: ApiProblem | undefined;
  readonly requestId: string | undefined;

  constructor(
    problem: ApiProblem | undefined,
    fallback: { status: number; message: string; requestId?: string | undefined },
  ) {
    super(problem?.detail ?? fallback.message);
    this.name = "ApiError";
    this.status = problem?.status ?? fallback.status;
    this.code = problem?.code ?? "unknown";
    this.problem = problem;
    this.requestId = problem?.requestId ?? fallback.requestId;
  }

  /** Per-field messages, ready to bind to inputs. */
  get fieldErrors(): ApiProblemDetails | undefined {
    return this.problem?.errors;
  }

  get issues(): FieldIssue[] | undefined {
    return this.problem?.issues;
  }

  get isUnauthorized(): boolean {
    return this.status === 401;
  }
}

/** User-facing message for duplicate staff-number conflicts. */
export function staffNumberErrorMessage(error: unknown): string | null {
  if (!(error instanceof ApiError)) return null;

  const staffNumberIssue = error.issues?.some(
    (issue) => issue.field.toLowerCase() === "staffnumber" || issue.field.toLowerCase() === "staff_number",
  );
  const staffNumberError = Object.keys(error.fieldErrors ?? {}).some(
    (field) => field.toLowerCase() === "staffnumber" || field.toLowerCase() === "staff_number",
  );
  const duplicateCode = /staff.?number|staff.?id|duplicate|conflict/i.test(error.code);
  const duplicateDetail = /staff.?number|staff.?id/i.test(error.message) && /already|exists|duplicate|unique|taken/i.test(error.message);

  if (staffNumberIssue || staffNumberError || duplicateCode || duplicateDetail) {
    return "There is already a staff member with that ID.";
  }
  return null;
}

/**
 * Reads a failed `Response` into an `ApiError`.
 *
 * A non-JSON body (a proxy error page, an empty 502) is still an error; it just
 * arrives without a problem document, so the HTTP status and status text stand
 * in. The `x-request-id` header is captured when the body did not carry one.
 */
export async function toApiError(response: Response): Promise<ApiError> {
  let problem: ApiProblem | undefined;
  try {
    const body: unknown = await response.json();
    if (isApiProblem(body)) problem = body;
  } catch {
    // Not JSON — fall through to the HTTP-level fallback.
  }

  return new ApiError(problem, {
    status: response.status,
    message: response.statusText || "The request failed.",
    requestId: response.headers.get("x-request-id") ?? undefined,
  });
}
