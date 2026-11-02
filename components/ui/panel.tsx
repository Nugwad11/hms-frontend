import Link from "next/link";
import type { ReactNode } from "react";

/* ------------------------------------------------------------------- panels */

export function Panel({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={`overflow-hidden rounded-xl border border-line bg-canvas ${className}`}
    >
      {children}
    </section>
  );
}

export function PanelHeader({
  title,
  description,
  action,
  count,
}: {
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  count?: number;
}) {
  return (
    <header className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3 border-b border-line px-5 py-4">
      <div className="min-w-0">
        <h2 className="flex items-center gap-2 text-[0.9375rem] font-semibold tracking-[-0.01em] text-ink">
          {title}
          {count !== undefined && (
            <span className="rounded-full bg-canvas-alt px-1.5 py-0.5 text-[0.6875rem] font-medium tabular-nums text-ink-soft ring-1 ring-inset ring-line">
              {count}
            </span>
          )}
        </h2>
        {description && (
          <p className="mt-0.5 text-[0.8125rem] leading-5 text-ink-faint">{description}</p>
        )}
      </div>
      {action && <div className="flex shrink-0 items-center gap-2">{action}</div>}
    </header>
  );
}

export function PanelBody({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return <div className={`px-5 py-4 ${className}`}>{children}</div>;
}

/* ------------------------------------------------------------------- tables */

export function Th({
  children,
  className = "",
  align = "left",
}: {
  children?: ReactNode;
  className?: string;
  align?: "left" | "right" | "center";
}) {
  const a =
    align === "right" ? "text-right" : align === "center" ? "text-center" : "text-left";
  return (
    <th
      scope="col"
      className={`whitespace-nowrap border-b border-line px-5 py-2.5 text-[0.6875rem] font-medium uppercase tracking-[0.09em] text-ink-faint ${a} ${className}`}
    >
      {children}
    </th>
  );
}

export function Td({
  children,
  className = "",
  align = "left",
  colSpan,
}: {
  children?: ReactNode;
  className?: string;
  align?: "left" | "right" | "center";
  colSpan?: number;
}) {
  const a =
    align === "right" ? "text-right" : align === "center" ? "text-center" : "text-left";
  return (
    <td
      colSpan={colSpan}
      className={`border-t border-line px-5 py-3 align-middle ${a} ${className}`}
    >
      {children}
    </td>
  );
}

/** Monospaced identifier cell — EMR IDs, lab and procedure request numbers. */
export function TdId({ children }: { children: ReactNode }) {
  return (
    <Td className="whitespace-nowrap font-mono text-[0.75rem] text-ink-soft">
      {children}
    </Td>
  );
}

/* ------------------------------------------------------------- empty states */

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 px-6 py-14 text-center">
      <p className="text-[0.9375rem] font-medium text-ink">{title}</p>
      {description && (
        <p className="max-w-sm text-[0.8125rem] leading-5 text-ink-faint">{description}</p>
      )}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

/* ------------------------------------------------------- definition listing */

export function DefinitionList({
  items,
  columns = 2,
}: {
  items: Array<{ label: string; value: ReactNode }>;
  columns?: 1 | 2 | 3;
}) {
  const cols =
    columns === 1
      ? "sm:grid-cols-1"
      : columns === 3
        ? "sm:grid-cols-3"
        : "sm:grid-cols-2";
  return (
    <dl className={`grid grid-cols-1 gap-x-8 gap-y-4 ${cols}`}>
      {items.map((item) => (
        <div key={item.label} className="min-w-0">
          <dt className="text-[0.6875rem] font-medium uppercase tracking-[0.09em] text-ink-faint">
            {item.label}
          </dt>
          <dd className="mt-1 text-[0.875rem] leading-5 text-ink">{item.value ?? "—"}</dd>
        </div>
      ))}
    </dl>
  );
}

/* --------------------------------------------------------------------- tabs */

export interface TabItem {
  label: string;
  href: string;
  count?: number;
}

/** Link-based tabs. Keeps every tab a real, shareable URL. */
export function Tabs({ items, active }: { items: TabItem[]; active: string }) {
  return (
    <nav
      aria-label="Sections"
      className="-mb-px flex gap-1 overflow-x-auto border-b border-line"
    >
      {items.map((item) => {
        const isActive = item.href === active;
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={isActive ? "page" : undefined}
            className={`-mb-px flex shrink-0 items-center gap-1.5 border-b-2 px-3 py-2.5 text-[0.8125rem] font-medium transition-colors ${
              isActive
                ? "border-brand-600 text-ink"
                : "border-transparent text-ink-faint hover:border-line-strong hover:text-ink"
            }`}
          >
            {item.label}
            {item.count !== undefined && (
              <span className="tabular-nums text-[0.75rem] text-ink-faint">
                {item.count}
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}
