import Link from "next/link";
import type { ReactNode } from "react";
import { ChevronRight } from "@/components/ui/icons";
import type { Tone } from "@/components/ui/badge";

export interface QueueItem {
  label: string;
  count: number;
  href: string;
  tone?: Tone;
}

/**
 * A work queue. Rows are ordered by what a clinician needs to clear next, not
 * alphabetically, and the count is the real number of open items.
 */
export function QueueList({
  items,
  emptyLabel = "Nothing outstanding.",
}: {
  items: QueueItem[];
  emptyLabel?: string;
}) {
  if (items.length === 0) {
    return <p className="px-5 py-6 text-center text-[0.8125rem] text-ink-faint">{emptyLabel}</p>;
  }

  return (
    <ul className="divide-y divide-line">
      {items.map((item) => (
        <li key={item.href + item.label}>
          <Link
            href={item.href}
            className="group flex items-center gap-3 px-5 py-2.5 transition-colors hover:bg-canvas-alt"
          >
            <span
              className={`w-9 shrink-0 text-right text-[0.9375rem] font-semibold tabular-nums ${
                item.count === 0 ? "text-ink-faint" : "text-ink"
              }`}
            >
              {item.count}
            </span>
            <span className="min-w-0 flex-1 truncate text-[0.8125rem] text-ink-soft group-hover:text-ink">
              {item.label}
            </span>
            <ChevronRight
              aria-hidden="true"
              className="size-4 shrink-0 text-line-strong transition-colors group-hover:text-ink-faint"
            />
          </Link>
        </li>
      ))}
    </ul>
  );
}

/**
 * Lab / imaging pipeline rendered as a horizontal funnel of the states named in
 * the module manuals. Counts are real; unused stages still show so the pipeline
 * reads as a pipeline.
 */
export function PipelineStrip({
  stages,
}: {
  stages: Array<{ label: string; count: number; href: string; active?: boolean }>;
}) {
  const total = stages.reduce((sum, stage) => sum + stage.count, 0) || 1;

  return (
    <div>
      <div className="flex gap-1 px-5 pt-4">
        {stages.map((stage) => (
          <Link
            key={stage.label}
            href={stage.href}
            className="group min-w-0 flex-1"
            title={`${stage.count} ${stage.label}`}
          >
            <span
              className={`block h-1.5 rounded-full transition-colors ${
                stage.count > 0 ? "bg-brand-500 group-hover:bg-brand-600" : "bg-line"
              }`}
            />
            <span className="mt-2 block text-[0.75rem] font-medium tabular-nums text-ink">
              {stage.count}
            </span>
            <span className="mt-0.5 block truncate text-[0.6875rem] leading-4 text-ink-faint">
              {stage.label}
            </span>
          </Link>
        ))}
      </div>
      <p className="px-5 py-4 text-[0.75rem] text-ink-faint">
        {total} request{total === 1 ? "" : "s"} across the pipeline.
      </p>
    </div>
  );
}

/** Inline progress bar with a caption, used for ward occupancy. */
export function Meter({
  value,
  max,
  caption,
  tone = "brand",
}: {
  value: number;
  max: number;
  caption?: ReactNode;
  tone?: Tone;
}) {
  const pct = max === 0 ? 0 : Math.round((value / max) * 100);
  const bars: Record<Tone, string> = {
    neutral: "bg-ink-faint",
    brand: "bg-brand-500",
    info: "bg-info-600",
    warn: "bg-warn-600",
    danger: "bg-danger-500",
    success: "bg-success-600",
  };

  return (
    <div>
      <div
        className="h-1.5 w-full overflow-hidden rounded-full bg-line"
        role="img"
        aria-label={caption ? `${caption}: ${pct}%` : `${pct}%`}
      >
        <div className={`h-full rounded-full ${bars[tone]}`} style={{ width: `${pct}%` }} />
      </div>
      {caption && <p className="mt-1.5 text-[0.75rem] text-ink-faint">{caption}</p>}
    </div>
  );
}
