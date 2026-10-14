import { ApiError } from "@/lib/api-problem";

export function DataError({
  title,
  error,
}: {
  title: string;
  error: unknown;
}) {
  const message =
    error instanceof ApiError
      ? `${error.message}${error.requestId ? ` (request ${error.requestId})` : ""}`
      : error instanceof Error
        ? error.message
        : "An unexpected error prevented this data from loading.";

  return (
    <section
      role="alert"
      className="rounded-xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-900"
    >
      <h2 className="font-semibold">{title}</h2>
      <p className="mt-1">{message}</p>
    </section>
  );
}
