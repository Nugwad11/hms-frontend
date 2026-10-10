"use client";

import "./globals.css";
import { useEffect } from "react";
import { buttonClasses } from "@/components/ui/button";
import { Alert } from "@/components/ui/icons";

/**
 * Last-resort error boundary (root layout/template failures only).
 *
 * Replaces the whole document, so it must render its own `<html>`/`<body>` and
 * pull in the stylesheet — the root layout's font variables are gone. It is the
 * only boundary that can recover a failure in the root layout itself (fonts or
 * styles initialising at runtime).
 *
 * The `(app)` layout's own fetch failures are handled directly in that layout
 * (`ShellFallback`), not here — a segment layout error is not routed through
 * an error boundary in this Next version.
 */
export default function GlobalError({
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
    <html lang="en">
      <body className="min-h-screen bg-canvas font-sans antialiased">
        <div className="flex min-h-screen flex-col items-center justify-center gap-6 px-6 text-center">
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
          <button
            type="button"
            onClick={() => retry()}
            className={buttonClasses("primary", "md")}
          >
            Try again
          </button>
        </div>
      </body>
    </html>
  );
}
