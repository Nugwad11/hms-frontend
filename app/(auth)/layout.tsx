import Link from "next/link";
import type { ReactNode } from "react";
import { AuthAside } from "@/components/auth/auth-aside";
import { Logo } from "@/components/ui/button";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col lg:grid lg:grid-cols-[1fr_minmax(0,42%)] xl:grid-cols-[1fr_minmax(0,45%)]">
      {/* Form side */}
      <div className="flex flex-col px-6 py-8 sm:px-10">
        <header className="flex items-center justify-between">
          <Logo />
          <Link
            href="/"
            className="text-[0.8125rem] text-ink-faint transition-colors hover:text-ink"
          >
            Back to site
          </Link>
        </header>

        <main className="flex flex-1 items-center justify-center py-12 sm:py-16">
          <div className="w-full max-w-[25rem]">{children}</div>
        </main>

        <footer className="flex flex-wrap items-center justify-between gap-3 text-[0.75rem] text-ink-faint">
          <p>© {new Date().getFullYear()} Arida EMR. All rights reserved.</p>
          <div className="flex gap-4">
            <Link href="#" className="transition-colors hover:text-ink">
              Privacy
            </Link>
            <Link href="#" className="transition-colors hover:text-ink">
              Terms
            </Link>
            <Link href="#" className="transition-colors hover:text-ink">
              Support
            </Link>
          </div>
        </footer>
      </div>

      {/* Brand side */}
      <AuthAside />
    </div>
  );
}