import Link from "next/link";
import type { ReactNode } from "react";
import type { Tone } from "@/components/ui/badge";

const accent: Record<Tone, string> = {
  neutral: "before:bg-line-strong",
  brand: "before:bg-brand-500",
  info: "before:bg-info-600",
  warn: "before:bg-warn-600",
  danger: "before:bg-danger-500",
  success: "before:bg-success-600",
};

const valueTone: Record<Tone, string> = {
  neutral: "text-ink",
  brand: "text-brand-700",
  info: "text-info-700",
  warn: "text-warn-700",
  danger: "text-danger-700",
  success: "text-success-700",
};

/**
 * A single operational number. The accent bar carries the urgency so the tile
 * stays legible without a coloured background.
 */
export function Metric({
  label,
  value,
  unit,
  meta,
  tone = "neutral",
  href,
}: {
  label: string;
  value: ReactNode;
  unit?: string;
  meta?: ReactNode;
  tone?: Tone;
  href?: string;
}) {
  const body = (
    <>
      <span
        aria-hidden="true"
        className={`absolute inset-y-0 left-0 w-[3px] before:absolute before:inset-y-0 before:left-0 before:w-[3px] ${accent[tone]}`}
      />
      <span className="block text-[0.75rem] font-medium uppercase tracking-[0.08em] text-ink-faint">
        {label}
      </span>
      <span
        className={`mt-2 block text-[1.75rem] font-semibold leading-none tracking-[-0.02em] tabular-nums ${valueTone[tone]}`}
      >
        {value}
        {unit && (
          <span className="ml-1 text-[0.875rem] font-medium text-ink-faint">{unit}</span>
        )}
      </span>
      {meta && <span className="mt-2 block text-[0.8125rem] text-ink-faint">{meta}</span>}
    </>
  );

  const className =
    "relative block overflow-hidden rounded-xl border border-line bg-canvas px-4 py-4 pl-5 transition-colors";

  if (href) {
    return (
      <Link href={href} className={`${className} hover:border-line-strong hover:bg-canvas-alt`}>
        {body}
      </Link>
    );
  }
  return <div className={className}>{body}</div>;
}

export function MetricRow({ children }: { children: ReactNode }) {
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">{children}</div>
  );
}
