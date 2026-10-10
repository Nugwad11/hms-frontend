import type { Metadata } from "next";
import Link from "next/link";
import { Logo, buttonClasses } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Page not found",
};

/**
 * Global 404.
 *
 * Next renders this for any URL that matches no route at all. It sits in the
 * root layout without workspace chrome, because an unmatched path could belong
 * to either the marketing site or the app.
 */
export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-6 bg-canvas px-6 text-center">
      <Logo />
      <div>
        <p className="font-mono text-[0.75rem] uppercase tracking-[0.14em] text-ink-faint">
          404
        </p>
        <h1 className="mt-2 text-2xl font-semibold tracking-[-0.02em] text-ink">
          We couldn&apos;t find that page
        </h1>
        <p className="mt-2 max-w-md text-[0.9375rem] leading-6 text-ink-soft">
          The link may be broken, or the page may have moved.
        </p>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-2">
        <Link href="/" className={buttonClasses("primary", "md")}>
          Back to home
        </Link>
        <Link href="/dashboard" className={buttonClasses("secondary", "md")}>
          Go to dashboard
        </Link>
      </div>
    </div>
  );
}
