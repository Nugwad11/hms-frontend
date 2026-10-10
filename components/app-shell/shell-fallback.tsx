"use client";

import { useRouter } from "next/navigation";
import { buttonClasses } from "@/components/ui/button";
import { Alert } from "@/components/ui/icons";

/**
 * Full-page fallback for the workspace shell.
 *
 * The `(app)` layout loads the session, shell counts and alert feed on the
 * server. When that fails — the API is unreachable, or a 5xx — a layout error
 * is not routed through `error.tsx` or `global-error.tsx` (a segment layout's
 * failure precedes and bypasses those boundaries), so the layout catches it
 * and renders this component instead of throwing to Next's built-in error
 * document.
 *
 * "Try again" runs `router.refresh()`, which re-fetches the current route's
 * server components — including the layout — without losing client state.
 */
export function ShellFallback({ digest }: { digest?: string }) {
  const router = useRouter();

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-6 bg-canvas px-6 text-center">
      <span className="grid size-11 place-items-center rounded-full bg-danger-50 text-danger-600">
        <Alert className="size-5" />
      </span>
      <div>
        <h1 className="text-2xl font-semibold tracking-[-0.02em] text-ink">
          Workspace couldn&apos;t load
        </h1>
        <p className="mt-2 max-w-md text-[0.9375rem] leading-6 text-ink-soft">
          We couldn&apos;t reach the server. Check your connection and try again.
        </p>
        {digest && (
          <p className="mt-2 font-mono text-[0.75rem] text-ink-faint">Reference {digest}</p>
        )}
      </div>
      <button
        type="button"
        onClick={() => router.refresh()}
        className={buttonClasses("primary", "md")}
      >
        Try again
      </button>
    </div>
  );
}