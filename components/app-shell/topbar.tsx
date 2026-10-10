"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { StatusDot } from "@/components/ui/badge";
import { Bell, Menu } from "@/components/ui/icons";
import type { AppAlert } from "@/lib/alerts";
import { PatientSearch, type PatientRef } from "./patient-search";

export function Topbar({
  patients,
  alerts,
  facilityDate,
  onOpenNav,
}: {
  patients: PatientRef[];
  alerts: AppAlert[];
  facilityDate: string;
  onOpenNav: () => void;
}) {
  const [openPanel, setOpenPanel] = useState<"alerts" | "user" | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onPointerDown(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpenPanel(null);
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpenPanel(null);
    }
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  const urgent = alerts.filter((a) => a.tone === "danger").length;

  return (
    <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center gap-3 border-b border-line bg-canvas/90 px-4 backdrop-blur lg:px-6">
      <button
        type="button"
        onClick={onOpenNav}
        aria-label="Open navigation"
        className="grid size-9 shrink-0 place-items-center rounded-lg text-ink-soft transition-colors hover:bg-canvas-alt hover:text-ink lg:hidden"
      >
        <Menu className="size-5" />
      </button>

      <PatientSearch patients={patients} />

      <div className="ml-auto flex items-center gap-1" ref={rootRef}>
        <p className="mr-2 hidden text-[0.8125rem] text-ink-faint xl:block">{facilityDate}</p>

        {/* alerts */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setOpenPanel((p) => (p === "alerts" ? null : "alerts"))}
            aria-expanded={openPanel === "alerts"}
            aria-label={alerts.length ? `Alerts, ${alerts.length} items` : "Alerts"}
            className={`relative grid size-9 place-items-center rounded-lg transition-colors ${
              openPanel === "alerts" ? "bg-canvas-alt text-ink" : "text-ink-soft hover:bg-canvas-alt hover:text-ink"
            }`}
          >
            <Bell className="size-[1.125rem]" />
            {alerts.length > 0 && (
              <span
                className={`absolute right-1.5 top-1.5 grid min-w-4 place-items-center rounded-full px-1 text-[0.625rem] font-semibold leading-4 text-white ${
                  urgent > 0 ? "bg-danger-500" : "bg-ink-faint"
                }`}
              >
                {alerts.length}
              </span>
            )}
          </button>

          {openPanel === "alerts" && (
            <div className="absolute right-0 top-[calc(100%+0.5rem)] z-50 w-[22rem] overflow-hidden rounded-xl border border-line bg-canvas shadow-[0_12px_32px_-12px_rgba(12,20,22,0.18)]">
              <p className="border-b border-line px-4 py-2.5 text-[0.75rem] font-semibold uppercase tracking-[0.09em] text-ink-faint">
                Needs attention
              </p>
              {alerts.length === 0 ? (
                <p className="px-4 py-6 text-center text-[0.8125rem] text-ink-faint">
                  Nothing outstanding.
                </p>
              ) : (
                <ul className="max-h-96 overflow-y-auto">
                  {alerts.map((alert) => (
                    <li key={alert.id}>
                      <Link
                        href={alert.href}
                        onClick={() => setOpenPanel(null)}
                        className="flex gap-2.5 border-b border-line px-4 py-3 last:border-b-0 hover:bg-canvas-alt"
                      >
                        <StatusDot tone={alert.tone} className="mt-1.5" />
                        <span className="min-w-0">
                          <span className="block text-[0.8125rem] font-medium text-ink">
                            {alert.title}
                          </span>
                          <span className="mt-0.5 block text-[0.75rem] leading-5 text-ink-faint">
                            {alert.detail}
                          </span>
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>

        {/* user */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setOpenPanel((p) => (p === "user" ? null : "user"))}
            aria-expanded={openPanel === "user"}
            aria-label="Account menu"
            className={`flex h-9 items-center gap-2 rounded-lg pl-1 pr-2 transition-colors ${
              openPanel === "user" ? "bg-canvas-alt" : "hover:bg-canvas-alt"
            }`}
          >
            <span
              aria-hidden="true"
              className="grid size-7 place-items-center rounded-full bg-brand-600 text-[0.6875rem] font-semibold text-canvas"
            >
              AO
            </span>
            <span className="hidden text-left sm:block">
              <span className="block text-[0.75rem] font-medium leading-tight text-ink">
                Dr. A. Okonkwo
              </span>
              <span className="block text-[0.625rem] leading-tight text-ink-faint">GOPD</span>
            </span>
          </button>

          {openPanel === "user" && (
            <div className="absolute right-0 top-[calc(100%+0.5rem)] z-50 w-56 overflow-hidden rounded-xl border border-line bg-canvas shadow-[0_12px_32px_-12px_rgba(12,20,22,0.18)]">
              <div className="border-b border-line px-4 py-3">
                <p className="text-[0.8125rem] font-medium text-ink">Dr. A. Okonkwo</p>
                <p className="truncate text-[0.75rem] text-ink-faint">
                  a.okonkwo@meridian.example
                </p>
              </div>
              <ul className="py-1 text-[0.8125rem]">
                {["My profile", "Switch facility", "Preferences", "Sign out"].map((item) => (
                  <li key={item}>
                    <button
                      type="button"
                      onClick={() => setOpenPanel(null)}
                      className="w-full px-4 py-2 text-left text-ink-soft hover:bg-canvas-alt hover:text-ink"
                    >
                      {item}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
