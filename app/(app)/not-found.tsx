import Link from "next/link";
import { buttonClasses } from "@/components/ui/button";
import { Panel } from "@/components/ui/panel";

/**
 * Not-found UI for workspace segments.
 *
 * `notFound()` thrown anywhere under `(app)` — a bad patient EMR id, a record
 * that has been removed — renders here with the shell intact. A URL that
 * matches no route at all never reaches a segment and is handled by the root
 * `app/not-found.tsx` instead.
 */
export default function WorkspaceNotFound() {
  return (
    <div className="mx-auto max-w-[40rem] py-8">
      <Panel>
        <div className="flex flex-col items-center gap-3 px-6 py-12 text-center">
          <p className="font-mono text-[0.75rem] uppercase tracking-[0.14em] text-ink-faint">
            404
          </p>
          <h1 className="text-[1.0625rem] font-semibold text-ink">Page not found</h1>
          <p className="max-w-md text-[0.875rem] leading-6 text-ink-soft">
            The record or page you asked for doesn&apos;t exist, or you may not have
            access to it.
          </p>
          <div className="mt-2">
            <Link href="/dashboard" className={buttonClasses("primary", "sm")}>
              Back to dashboard
            </Link>
          </div>
        </div>
      </Panel>
    </div>
  );
}
