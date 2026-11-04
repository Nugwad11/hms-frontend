"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Close } from "@/components/ui/icons";
import type { AppAlert } from "@/lib/alerts";
import type { SessionProfile } from "@/lib/session-types";
import type { PatientRef } from "./patient-search";
import { Sidebar } from "./sidebar";
import { Topbar } from "./topbar";
import { SessionRefresher } from "./session-refresher";

/**
 * Dashboard chrome: fixed sidebar on desktop, off-canvas drawer on small
 * screens, and a sticky topbar carrying the global patient lookup.
 */
export function AppShell({
  session,
  counts,
  patients,
  alerts,
  facilityDate,
  children,
}: {
  session: SessionProfile;
  counts: Record<string, number>;
  patients: PatientRef[];
  alerts: AppAlert[];
  facilityDate: string;
  children: ReactNode;
}) {
  const [navOpen, setNavOpen] = useState(false);

  // Close the drawer when the viewport grows past the mobile breakpoint.
  useEffect(() => {
    const query = window.matchMedia("(min-width: 1024px)");
    const onChange = (event: MediaQueryListEvent) => {
      if (event.matches) setNavOpen(false);
    };
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, []);

  // The drawer is modal: Escape dismisses it, and the page behind it does not
  // scroll while it is up.
  useEffect(() => {
    if (!navOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setNavOpen(false);
    }
    document.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [navOpen]);

  return (
    <div className="flex min-h-dvh bg-canvas-alt">
      <SessionRefresher />
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-ink focus:px-4 focus:py-2.5 focus:text-sm focus:font-medium focus:text-canvas"
      >
        Skip to main content
      </a>

      {/* desktop sidebar */}
      <div className="sticky top-0 hidden h-dvh shrink-0 lg:block">
        <Sidebar counts={counts} permissions={session.permissions} />
      </div>

      {/* mobile drawer */}
      {navOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="Close navigation"
            onClick={() => setNavOpen(false)}
            className="absolute inset-0 bg-ink/25 backdrop-blur-[1px]"
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Navigation"
            className="absolute inset-y-0 left-0 shadow-[0_0_48px_-8px_rgba(12,20,22,0.28)]">
            <Sidebar counts={counts} permissions={session.permissions} onNavigate={() => setNavOpen(false)} />
          </div>
          <button
            type="button"
            onClick={() => setNavOpen(false)}
            aria-label="Close navigation"
            className="absolute left-[276px] top-3 grid size-9 place-items-center rounded-lg text-canvas transition-colors hover:bg-canvas/15"
          >
            <Close className="size-5" />
          </button>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar
          user={session.user}
          patients={patients}
          alerts={alerts}
          facilityDate={facilityDate}
          onOpenNav={() => setNavOpen(true)}
        />
        <main id="main" tabIndex={-1} className="flex-1 px-4 py-6 lg:px-8 lg:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
