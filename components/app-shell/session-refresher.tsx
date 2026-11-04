"use client";

import { useEffect, useRef } from "react";
import { setAccessToken } from "@/lib/api";

/**
 * Proactive background session refresher.
 *
 * Runs inside the authenticated AppShell. Every 10 minutes (or on tab focus/wake),
 * it silently refreshes the access token before it expires (15m TTL).
 *
 * This ensures active users and returning tabs stay continuously authenticated
 * without being logged out.
 */
export function SessionRefresher() {
  const lastRefreshRef = useRef<number>(Date.now());

  useEffect(() => {
    async function triggerSilentRefresh() {
      // Avoid spamming if called multiple times rapidly
      if (Date.now() - lastRefreshRef.current < 60000) return;

      try {
        const res = await fetch("/api/v1/auth/refresh", {
          method: "POST",
          headers: { Accept: "application/json" },
          credentials: "include",
          cache: "no-store",
        });

        if (res.ok) {
          const body = (await res.json()) as { data?: { accessToken?: string } };
          if (body?.data?.accessToken) {
            setAccessToken(body.data.accessToken);
            lastRefreshRef.current = Date.now();
          }
        }
      } catch {
        // Silently ignore network errors; proxy/next navigation will retry
      }
    }

    // Refresh every 10 minutes (token has a 15-minute lifetime)
    const intervalId = setInterval(triggerSilentRefresh, 10 * 60 * 1000);

    // Refresh when the tab returns from sleep or background
    function onVisibilityOrFocus() {
      if (document.visibilityState === "visible") {
        const elapsed = Date.now() - lastRefreshRef.current;
        if (elapsed > 10 * 60 * 1000) {
          void triggerSilentRefresh();
        }
      }
    }

    document.addEventListener("visibilitychange", onVisibilityOrFocus);
    window.addEventListener("focus", onVisibilityOrFocus);

    return () => {
      clearInterval(intervalId);
      document.removeEventListener("visibilitychange", onVisibilityOrFocus);
      window.removeEventListener("focus", onVisibilityOrFocus);
    };
  }, []);

  return null;
}
