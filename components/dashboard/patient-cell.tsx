import Link from "next/link";
import type { Patient } from "@/lib/types";

/**
 * Patient reference used in every queue, table and detail view: name links to
 * the patient profile, with the EMR ID underneath in monospace.
 */
export function PatientLink({
  emrId,
  name,
  sub,
  avatar = false,
}: {
  emrId: string;
  name: string;
  sub?: string;
  avatar?: boolean;
}) {
  const targetHref = emrId ? `/dashboard/patients/${encodeURIComponent(emrId)}` : "#";
  return (
    <Link
      href={targetHref}
      className="group inline-flex min-w-0 items-center gap-2.5"
    >
      {avatar && <InitialsChip name={name} />}
      <span className="min-w-0">
        <span className="block truncate font-medium text-ink group-hover:text-brand-700 group-hover:underline group-hover:underline-offset-2">
          {name}
        </span>
        <span className="block truncate font-mono text-[0.6875rem] text-ink-faint">
          {sub ?? emrId}
        </span>
      </span>
    </Link>
  );
}

/** Initials avatar. Falls back to the trailing segment of the EMR ID. */
export function InitialsChip({
  name,
  emrId,
  size = "md",
}: {
  name?: string;
  emrId?: string;
  size?: "sm" | "md" | "lg";
}) {
  const label = name
    ? name
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part.charAt(0))
        .join("")
        .toUpperCase()
    : (emrId?.split("/").pop() ?? "?").slice(0, 2).toUpperCase();

  const dims =
    size === "lg"
      ? "size-12 text-sm"
      : size === "sm"
        ? "size-7 text-[0.625rem]"
        : "size-9 text-xs";

  return (
    <span
      aria-hidden="true"
      className={`grid shrink-0 place-items-center rounded-full bg-brand-50 font-semibold text-brand-700 ring-1 ring-inset ring-brand-200 ${dims}`}
    >
      {label}
    </span>
  );
}

/** Patient name + EMR ID + the attributes a clinician scans first. */
export function PatientCell({ patient }: { patient: Patient }) {
  return (
    <PatientLink
      emrId={patient.emrId}
      name={`${patient.firstName} ${patient.lastName}`}
      avatar
    />
  );
}