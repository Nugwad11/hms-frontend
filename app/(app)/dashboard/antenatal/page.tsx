import type { Metadata } from "next";
import Link from "next/link";
import { StatusBadge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { PageHeader, MetaPair } from "@/components/dashboard/page-header";
import { PatientLink } from "@/components/dashboard/patient-cell";
import { DefinitionList, EmptyState, Panel, PanelHeader } from "@/components/ui/panel";
import { daysBetween, formatDate } from "@/lib/format";
import { getAntenatalEnrollments } from "@/lib/antenatal";

/**
 * Antenatal.
 *
 * Booking records the reason (routine or complication), the obstetrician, the
 * last menstrual period and where that date came from, which together give the
 * expected delivery date. Gravida, para and previous pregnancies are captured
 * at booking.
 */
export const metadata: Metadata = {
  title: "Antenatal",
};

export default async function AntenatalPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; reason?: string }>;
}) {
  const { q, reason } = await searchParams;
  const query = (q ?? "").trim().toLowerCase();
  const reasonFilter = reason === "Routine" || reason === "Complication" ? reason : "All";
  const antenatalEnrollments = await getAntenatalEnrollments();

  const filtered = antenatalEnrollments.filter((enrollment) => {
    const matchesReason = reasonFilter === "All" || enrollment.reason === reasonFilter;
    const haystack = [
      enrollment.patientName,
      enrollment.patientEmrId,
      enrollment.obstetrician,
      enrollment.fatherName,
      enrollment.fatherPhone,
      enrollment.reason,
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();

    const matchesQuery = !query || haystack.includes(query);
    return matchesReason && matchesQuery;
  });

  const complications = antenatalEnrollments.filter((e) => e.reason === "Complication");
  const lmpUnknown = antenatalEnrollments.filter((e) => e.lmpSource === "Unknown");
  const today = new Date().toISOString().slice(0, 10);

  return (
    <div className="mx-auto max-w-[100rem] space-y-8">
      <PageHeader
        eyebrow="Antenatal"
        title="Antenatal bookings"
        description="Bookings capture the reason, obstetrician, last menstrual period and its source, the father's details, obstetric history and the enrollment package."
        meta={
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
            <MetaPair label="Enrolled">{antenatalEnrollments.length}</MetaPair>
            <MetaPair label="Complications">{complications.length}</MetaPair>
            <MetaPair label="LMP unknown">{lmpUnknown.length}</MetaPair>
          </div>
        }
        actions={
          <Link href="/dashboard/patients?q=" className={buttonClasses("primary", "sm")}>
            New antenatal booking
          </Link>
        }
      />

      <Panel>
        <PanelHeader
          title={query || reasonFilter !== "All" ? "Filtered bookings" : "All bookings"}
          count={filtered.length}
          description="Search by patient, EMR, obstetrician or father details. Filter by booking risk level."
        />

        <div className="flex flex-col gap-3 border-b border-line px-4 pb-4 pt-2 md:flex-row md:items-center md:justify-between">
          <form method="get" className="flex w-full max-w-md gap-2">
            <input
              name="q"
              defaultValue={query}
              placeholder="Search bookings"
              className="w-full rounded-md border border-line bg-canvas px-3 py-2 text-sm text-ink outline-none ring-0"
            />
            {reasonFilter !== "All" && <input type="hidden" name="reason" value={reasonFilter} />}
            <button type="submit" className={buttonClasses("secondary", "sm")}>
              Search
            </button>
          </form>

          <div className="flex flex-wrap items-center gap-1.5">
            <FilterPill label="All" href="/dashboard/antenatal" active={reasonFilter === "All"} />
            <FilterPill
              label="Routine"
              href="/dashboard/antenatal?reason=Routine"
              active={reasonFilter === "Routine"}
            />
            <FilterPill
              label="Complication"
              href="/dashboard/antenatal?reason=Complication"
              active={reasonFilter === "Complication"}
            />
            {(query || reasonFilter !== "All") && (
              <Link href="/dashboard/antenatal" className={buttonClasses("ghost", "sm")}>
                Clear
              </Link>
            )}
          </div>
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            title="No antenatal bookings match"
            description={
              query || reasonFilter !== "All"
                ? "Try another search term or clear the active filter."
                : "No antenatal enrollments exist for this facility yet."
            }
            action={
              <Link href="/dashboard/antenatal" className={buttonClasses("primary", "sm")}>
                Reset view
              </Link>
            }
          />
        ) : (
          filtered.map((enrollment) => {
            const gestation = enrollment.lmp
              ? Math.floor(daysBetween(enrollment.lmp, enrollment.bookedAt.slice(0, 10)) / 7)
              : null;
            const toEdd = daysBetween(today, enrollment.edd);
            const nowGestation =
              gestation === null
                ? null
                : gestation + Math.floor(daysBetween(enrollment.bookedAt.slice(0, 10), today) / 7);

            return (
              <Panel key={enrollment.patientEmrId}>
                <PanelHeader
                  title={
                    <span className="flex flex-wrap items-center gap-2">
                      {enrollment.patientName}
                      <StatusBadge
                        status={enrollment.reason === "Complication" ? "High risk" : "Low risk"}
                      >
                        {enrollment.reason}
                      </StatusBadge>
                    </span>
                  }
                  description={`Booked ${formatDate(enrollment.bookedAt)} · ${enrollment.obstetrician}`}
                  action={
                    <PatientLink emrId={enrollment.patientEmrId} name="Open profile" avatar={false} />
                  }
                />
                <div className="px-5 py-4">
                  <DefinitionList
                    columns={3}
                    items={[
                      {
                        label: "Last menstrual period",
                        value: enrollment.lmp ? formatDate(enrollment.lmp) : "Not recorded",
                      },
                      { label: "LMP source", value: enrollment.lmpSource },
                      { label: "Expected delivery date", value: formatDate(enrollment.edd) },
                      {
                        label: "Gestation at booking",
                        value: gestation === null ? "—" : `${gestation} weeks`,
                      },
                      {
                        label: "Gestation now",
                        value: nowGestation === null ? "—" : `${nowGestation} weeks`,
                      },
                      {
                        label: "Time to expected date",
                        value: toEdd >= 0 ? `${toEdd} days` : "Past expected date",
                      },
                      { label: "Gravida", value: enrollment.gravida ?? "—" },
                      { label: "Para", value: enrollment.para ?? "—" },
                      { label: "Miscarriages", value: enrollment.miscarriages ?? "—" },
                      { label: "Baby's father", value: enrollment.fatherName },
                      { label: "Father's phone", value: enrollment.fatherPhone },
                      { label: "Father's blood group", value: enrollment.fatherBloodGroup ?? "—" },
                      { label: "Package", value: enrollment.packagePlan ?? "—" },
                    ]}
                  />

                  {enrollment.complicationNote && (
                    <p className="mt-4 rounded-lg bg-warn-50 px-3 py-2 text-[0.8125rem] leading-5 text-warn-700 ring-1 ring-inset ring-warn-200">
                      {enrollment.complicationNote}
                    </p>
                  )}
                </div>
              </Panel>
            );
          })
        )}
      </Panel>
    </div>
  );
}

function FilterPill({
  label,
  href,
  active,
}: {
  label: string;
  href: string;
  active: boolean;
}) {
  return (
    <Link
      href={href}
      className={[
        "rounded-full border px-2.5 py-1 text-[0.6875rem] font-medium uppercase tracking-[0.08em] transition",
        active
          ? "border-brand-700 bg-brand-50 text-brand-700"
          : "border-line bg-canvas text-ink-faint hover:border-brand-200 hover:text-brand-700",
      ].join(" ")}
    >
      {label}
    </Link>
  );
}
