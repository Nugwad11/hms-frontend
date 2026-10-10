"use client";

import Link from "next/link";
import { useEffect } from "react";
import { Logo, buttonClasses } from "@/components/ui/button";
import { Alert } from "@/components/ui/icons";

/**
 * Root-segment error boundary.
 *
 * Catches errors thrown by the root segment's own pages (the marketing site).
 *
 * The workspace shell is deliberately not covered by this file: it handles its
 * own server fetch failures in `app/(app)/layout.tsx` and renders
 * `ShellFallback`, because a segment layout error is not routed through an
 * `error.tsx` boundary (verified against this Next version). This boundary
 * sits inside the root layout's `<body>`, so it keeps the document shell
 * (fonts, styles) for the few cases it does catch.
 */
export default function AppError({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-6 bg-canvas px-6 text-center">
      <Logo />
      <span className="grid size-11 place-items-center rounded-full bg-danger-50 text-danger-600">
        <Alert className="size-5" />
      </span>
      <div>
        <h1 className="text-2xl font-semibold tracking-[-0.02em] text-ink">
          Something went wrong
        </h1>
        <p className="mt-2 max-w-md text-[0.9375rem] leading-6 text-ink-soft">
          {error.message || "The workspace couldn't load. Please try again."}
        </p>
        {error.digest && (
          <p className="mt-2 font-mono text-[0.75rem] text-ink-faint">
            Reference {error.digest}
          </p>
        )}
      </div>
      <div className="flex flex-wrap items-center justify-center gap-2">
        <button
          type="button"
          onClick={() => retry()}
          className={buttonClasses("primary", "md")}
        >
          Try again
        </button>
        <Link href="/" className={buttonClasses("secondary", "md")}>
          Back to home
        </Link>
      </div>
    </div>
  );
}
