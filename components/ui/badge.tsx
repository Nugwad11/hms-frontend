import type { ReactNode } from "react";

/**
 * Status pill.
 *
 * Every status string in the domain maps to a tone here, in one place, so the
 * same word never renders in two different colours across modules.
 */

export type Tone = "neutral" | "brand" | "info" | "warn" | "danger" | "success";

const tones: Record<Tone, string> = {
  neutral: "bg-canvas-alt text-ink-soft ring-line-strong/70",
  brand: "bg-brand-50 text-brand-800 ring-brand-200",
  info: "bg-info-50 text-info-700 ring-info-200",
  warn: "bg-warn-50 text-warn-700 ring-warn-200",
  danger: "bg-danger-50 text-danger-700 ring-danger-200",
  success: "bg-success-50 text-success-700 ring-success-200",
};

const STATUS_TONES: Record<string, Tone> = {
  /* appointments — confirmed / unconfirmed / missed */
  Confirmed: "success",
  Unconfirmed: "warn",
  Missed: "danger",

  /* encounters — scheduled → completed, plus cancelled */
  Scheduled: "info",
  "Checked in": "info",
  "In progress": "warn",
  Completed: "success",
  Concluded: "success",
  Cancelled: "neutral",
  Started: "info",
  Open: "info",
  Draft: "neutral",

  /* beds */
  Occupied: "brand",
  Available: "success",
  Cleaning: "warn",
  Reserved: "warn",

  /* lab + imaging pipeline */
  "Specimen taken": "brand",
  Received: "brand",
  "Result filled": "brand",
  Captured: "brand",
  "Open Request": "info",
  "Open request": "info",
  "Awaiting approval": "warn",
  Awaiting: "warn",
  Approved: "success",
  Rejected: "danger",

  /* pharmacy */
  Filled: "success",
  Substituted: "warn",

  /* claims */
  Paid: "success",
  Unpaid: "warn",
  Partial: "warn",
  Voided: "danger",

  /* clinical tasks + MAR */
  Due: "warn",
  Overdue: "danger",
  Administered: "success",
  "Not administered": "danger",

  /* laboratory result flags */
  Normal: "neutral",
  "Abnormal High": "danger",
  "Abnormal Low": "warn",

  /* request priority */
  Routine: "neutral",
  Urgent: "warn",
  STAT: "danger",

  /* early warning score bands */
  "Low risk": "success",
  "Medium risk": "warn",
  "High risk": "danger",
  "Clinical emergency": "danger",

  /* billing profile */
  Private: "neutral",
  Insurance: "info",
  "Bill Now": "info",
  "Bill Later": "neutral",
  Internal: "neutral",
  External: "warn",
};

export function toneForStatus(status: string): Tone {
  return STATUS_TONES[status] ?? "neutral";
}

export function Badge({
  children,
  tone = "neutral",
  className = "",
}: {
  children: ReactNode;
  tone?: Tone;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-full px-2 py-0.5 text-[0.6875rem] font-medium ring-1 ring-inset ${tones[tone]} ${className}`}
    >
      {children}
    </span>
  );
}

/**
 * Badge whose tone is looked up from the domain status vocabulary.
 * Pass `children` to override the label — used where the pill carries extra
 * context, e.g. an early warning score alongside its band.
 */
export function StatusBadge({
  status,
  className = "",
  children,
}: {
  status: string;
  className?: string;
  children?: ReactNode;
}) {
  return (
    <Badge tone={toneForStatus(status)} className={className}>
      {children ?? status}
    </Badge>
  );
}

/** Small solid dot used in dense lists where a full pill is too heavy. */
export function StatusDot({
  tone = "neutral",
  className = "",
}: {
  tone?: Tone;
  className?: string;
}) {
  const dots: Record<Tone, string> = {
    neutral: "bg-ink-faint",
    brand: "bg-brand-500",
    info: "bg-info-600",
    warn: "bg-warn-600",
    danger: "bg-danger-500",
    success: "bg-success-600",
  };
  return <span aria-hidden="true" className={`size-1.5 shrink-0 rounded-full ${dots[tone]} ${className}`} />;
}
