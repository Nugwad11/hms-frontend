import type { ReactNode } from "react";
import { StatusBadge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { PageHeader, MetaPair } from "@/components/dashboard/page-header";
import { PatientLink } from "@/components/dashboard/patient-cell";
import { EmptyState, Panel, PanelHeader, Td, Th } from "@/components/ui/panel";
import { formatDate, formatDateTime, formatMoney } from "@/lib/format";

/**
 * Generic list page for the remaining documented modules.
 *
 * Each receives an eyebrow, title, description, column set and rows so every
 * module keeps the same density and hierarchy instead of each inventing a
 * layout.
 */

export interface ListColumn {
  key: string;
  header: string;
  align?: "left" | "right";
  /** Rendered in place of the raw cell value. */
  render: (row: Record<string, unknown>) => React.ReactNode;
}

export interface ListConfig {
  eyebrow: string;
  title: string;
  description: string;
  actionLabel: string;
  actionElement?: ReactNode;
  meta?: Array<{ label: string; value: React.ReactNode }>;
  columns: ListColumn[];
  rows: Array<Record<string, unknown>>;
  idKey: string;
  /** Optional per-row actions. */
  action?: (row: Record<string, unknown>) => React.ReactNode;
  /** Override the default inert header action with a real workflow control. */
  actionElement?: React.ReactNode;
}

export function ModuleList({
  config,
  emptyTitle = "Nothing in this queue",
  emptyDescription,
}: {
  config: ListConfig;
  emptyTitle?: string;
  emptyDescription?: string;
}) {
  const { rows, columns, idKey } = config;

  return (
    <div className="mx-auto max-w-[100rem] space-y-8">
      <PageHeader
        eyebrow={config.eyebrow}
        title={config.title}
        description={config.description}
        meta={
          config.meta && config.meta.length > 0 ? (
            <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
              {config.meta.map((item) => (
                <MetaPair key={item.label} label={item.label}>
                  {item.value}
                </MetaPair>
              ))}
            </div>
          ) : undefined
        }
        actions={config.actionElement ?? (
          <button type="button" className={buttonClasses("primary", "sm")}>
            {config.actionLabel}
          </button>
        )}
      />

      <Panel>
        <PanelHeader
          title={config.title}
          count={rows.length}
          description={rows.length > 0 ? undefined : emptyDescription}
        />
        {rows.length === 0 ? (
          <EmptyState title={emptyTitle} description={emptyDescription} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[48rem] border-collapse text-left text-[0.8125rem]">
              <thead>
                <tr>
                  {columns.map((column) => (
                    <Th key={column.key} align={column.align}>
                      {column.header}
                    </Th>
                  ))}
                  {config.action && <Th align="right">Action</Th>}
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={String(row[idKey])} className="hover:bg-canvas-alt/60">
                    {columns.map((column) => (
                      <Td key={column.key} align={column.align}>
                        {column.render(row)}
                      </Td>
                    ))}
                    {config.action && <Td align="right">{config.action(row)}</Td>}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </div>
  );
}

/* Shared cell renderers, so columns across modules stay visually identical. */

export const idCell = (row: Record<string, unknown>) => (
  <span className="whitespace-nowrap font-mono text-[0.75rem] text-ink-soft">
    {String(row.id)}
  </span>
);

export const patientCell = (emrKey = "patientEmrId", nameKey = "patientName") =>
  function render(row: Record<string, unknown>) {
    const emrId = row[emrKey] ? String(row[emrKey]) : "";
    const name = row[nameKey] ? String(row[nameKey]) : "—";
    return <PatientLink emrId={emrId} name={name} />;
  };

export const dateCell = (key: string) =>
  function render(row: Record<string, unknown>) {
    const value = row[key];
    return (
      <span className="whitespace-nowrap text-ink-faint">
        {typeof value === "string" ? formatDate(value) : "—"}
      </span>
    );
  };

export const dateTimeCell = (key: string) =>
  function render(row: Record<string, unknown>) {
    const value = row[key];
    return (
      <span className="whitespace-nowrap text-ink-faint">
        {typeof value === "string" ? formatDateTime(value) : "—"}
      </span>
    );
  };

export const textCell = (key: string) =>
  function render(row: Record<string, unknown>) {
    const value = row[key];
    if (value === undefined || value === null || value === "") {
      return <span className="text-ink-faint">—</span>;
    }
    return <span className="text-ink-soft">{String(value)}</span>;
  };

export const primaryCell = (key: string) =>
  function render(row: Record<string, unknown>) {
    const value = row[key];
    return <span className="font-medium text-ink">{String(value ?? "—")}</span>;
  };

export const moneyCell = (key: string) =>
  function render(row: Record<string, unknown>) {
    const value = row[key];
    return (
      <span className="whitespace-nowrap tabular-nums text-ink">
        {typeof value === "number" ? formatMoney(value) : "—"}
      </span>
    );
  };

export const statusCell = (key: string) =>
  function render(row: Record<string, unknown>) {
    const value = row[key];
    return typeof value === "string" ? <StatusBadge status={value} /> : null;
  };

export const notesCell = (key: string) =>
  function render(row: Record<string, unknown>) {
    const value = row[key];
    return (
      <span className="block max-w-[22rem] text-ink-faint">
        {typeof value === "string" && value ? value : "—"}
      </span>
    );
  };
