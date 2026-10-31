"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useSyncExternalStore } from "react";
import { Logo } from "@/components/ui/button";
import { PanelLeft } from "@/components/ui/icons";
import { filterNavByPermissions, NAV_GROUPS, type NavItem } from "@/lib/nav";

const STORAGE_KEY = "meridian:sidebar-collapsed";
/** localStorage does not notify the tab that wrote it, so we raise our own. */
const CHANGE_EVENT = "meridian:sidebar-change";

function subscribe(onStoreChange: () => void) {
  window.addEventListener(CHANGE_EVENT, onStoreChange);
  window.addEventListener("storage", onStoreChange);
  return () => {
    window.removeEventListener(CHANGE_EVENT, onStoreChange);
    window.removeEventListener("storage", onStoreChange);
  };
}

function readCollapsed() {
  return window.localStorage.getItem(STORAGE_KEY) === "1";
}

/** The server has no localStorage, so the first paint is always expanded. */
function readCollapsedOnServer() {
  return false;
}

export function Sidebar({
  counts,
  permissions = [],
  onNavigate,
}: {
  counts: Record<string, number>;
  permissions?: string[];
  /** Called after a link is chosen, so the mobile drawer can close itself. */
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const navGroups = filterNavByPermissions(NAV_GROUPS, permissions);
  const collapsed = useSyncExternalStore(
    subscribe,
    readCollapsed,
    readCollapsedOnServer,
  );

  function toggle() {
    window.localStorage.setItem(STORAGE_KEY, collapsed ? "0" : "1");
    window.dispatchEvent(new Event(CHANGE_EVENT));
  }

  return (
    <div
      className={`flex h-full flex-col border-r border-line bg-canvas transition-[width] duration-200 ${
        collapsed ? "w-[68px]" : "w-[264px]"
      }`}
    >
      <div
        className={`flex h-14 shrink-0 items-center border-b border-line ${
          collapsed ? "justify-center px-2" : "justify-between px-4"
        }`}
      >
        <Logo markOnly={collapsed} />
        <button
          type="button"
          onClick={toggle}
          aria-pressed={collapsed}
          aria-label={collapsed ? "Expand navigation" : "Collapse navigation"}
          title={collapsed ? "Expand navigation" : "Collapse navigation"}
          className="hidden size-8 shrink-0 place-items-center rounded-lg text-ink-faint transition-colors hover:bg-canvas-alt hover:text-ink lg:grid"
        >
          <PanelLeft className="size-4" />
        </button>
      </div>

      <nav aria-label="Modules" className="flex-1 overflow-y-auto px-3 py-4">
        {navGroups.map((group) => (
          <div key={group.label} className="mb-5 last:mb-0">
            {collapsed ? (
              <div aria-hidden="true" className="mx-2 mb-3 h-px bg-line" />
            ) : (
              <p className="mb-1.5 px-2.5 text-[0.625rem] font-semibold uppercase tracking-[0.14em] text-ink-faint">
                {group.label}
              </p>
            )}
            <ul className="space-y-0.5">
              {group.items.map((item) => (
                <li key={item.href}>
                  <NavLink
                    item={item}
                    count={counts[item.href]}
                    active={isActive(pathname, searchParams.toString(), item.href)}
                    collapsed={collapsed}
                    onNavigate={onNavigate}
                  />
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>

      {!collapsed && (
        <div className="shrink-0 border-t border-line px-4 py-3">
          <p className="text-[0.625rem] font-semibold uppercase tracking-[0.14em] text-ink-faint">
            Facility
          </p>
          <p className="mt-1 truncate text-[0.8125rem] font-medium text-ink">
            Meridian General Hospital
          </p>
          <p className="truncate text-[0.6875rem] text-ink-faint">Lagos · Main campus</p>
        </div>
      )}
    </div>
  );
}

/** Exact match for the index route, prefix match for module routes. */
function isActive(pathname: string, search: string, href: string): boolean {
  if (href === "/dashboard") return pathname === "/dashboard";
  const [targetPath, targetQuery] = href.split("?", 2);
  const pathMatches = pathname === targetPath || pathname.startsWith(`${targetPath}/`);
  if (!pathMatches) return false;
  const currentQuery = new URLSearchParams(search);
  const itemQuery = new URLSearchParams(targetQuery ?? "");
  for (const [key, value] of itemQuery) {
    if (currentQuery.get(key) !== value) return false;
  }
  if (!itemQuery.has("clinic") && currentQuery.get("clinic") === "gopd") return false;
  return true;
}

function NavLink({
  item,
  count,
  active,
  collapsed,
  onNavigate,
}: {
  item: NavItem;
  count?: number;
  active: boolean;
  collapsed: boolean;
  onNavigate?: () => void;
}) {
  const Icon = item.icon;
  const showCount = typeof count === "number" && count > 0;

  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      title={collapsed ? item.label : undefined}
      className={`group relative flex items-center rounded-lg text-[0.8125rem] transition-colors ${
        collapsed ? "h-9 justify-center px-0" : "gap-2.5 px-2.5 py-[0.4375rem]"
      } ${
        active
          ? "bg-brand-50 font-medium text-brand-900 before:absolute before:left-0 before:top-1/2 before:h-4 before:w-[3px] before:-translate-y-1/2 before:rounded-full before:bg-brand-600"
          : "text-ink-soft hover:bg-canvas-alt hover:text-ink"
      }`}
    >
      <Icon className="size-[1.0625rem] shrink-0" />

      {!collapsed && <span className="min-w-0 flex-1 truncate">{item.label}</span>}

      {showCount &&
        (collapsed ? (
          <span
            aria-hidden="true"
            className="absolute right-2 top-1.5 size-1.5 rounded-full bg-brand-500"
          />
        ) : (
          <span
            className={`shrink-0 rounded-full px-1.5 py-0.5 text-[0.6875rem] font-medium tabular-nums ${
              active ? "bg-brand-100 text-brand-800" : "bg-canvas-alt text-ink-faint"
            }`}
          >
            {count}
          </span>
        ))}

      {collapsed && <span className="sr-only">{item.label}</span>}
    </Link>
  );
}
