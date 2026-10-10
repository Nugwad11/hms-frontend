"use client";

import Link from "next/link";
import { useEffect } from "react";
import { buttonClasses } from "@/components/ui/button";
import { Alert } from "@/components/ui/icons";
import { Panel } from "@/components/ui/panel";

/**
 * Error boundary for workspace pages.
 *
 * Sits inside the `(app)` layout, so the sidebar and topbar stay up while the
 * page below them is replaced by this card. `retry()` re-renders the failed
 * segment, re-running its server fetch.
 *
 * The `(app)` layout's own fetch — session, shell counts and the alert feed —
 * is outside this boundary (an `error.tsx` never wraps its own segment's
 * layout) and is also outside the root `error.tsx`: a segment layout error is
 * not routed through either boundary. The layout catches it directly and
 * renders `ShellFallback` instead — see `app/(app)/layout.tsx`.
 */
export default function WorkspaceError({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  useEffect(() => {
    // Server-render failures reach the client with only a digest; log the full
    // error so it is visible alongside the server logs a digest points to.
    console.error(error);
  }, [error]);

  return (
    <div className="mx-auto max-w-[40rem] py-8">
      <Panel>
        <div className="flex flex-col items-center gap-3 px-6 py-12 text-center">
          <span className="grid size-11 place-items-center rounded-full bg-danger-50 text-danger-600">
            <Alert className="size-5" />
          </span>
          <h1 className="text-[1.0625rem] font-semibold text-ink">
            This page couldn&apos;t load
          </h1>
          <p className="max-w-md text-[0.875rem] leading-6 text-ink-soft">
            {error.message || "Something went wrong while loading this section."}
          </p>
          {error.digest && (
            <p className="font-mono text-[0.75rem] text-ink-faint">
              Reference {error.digest}
            </p>
          )}
          <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => retry()}
              className={buttonClasses("primary", "sm")}
            >
              Try again
            </button>
            <Link href="/dashboard" className={buttonClasses("secondary", "sm")}>
              Back to dashboard
            </Link>
          </div>
        </div>
      </Panel>
    </div>
  );
}
