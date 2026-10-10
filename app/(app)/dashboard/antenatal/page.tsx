import type { Metadata } from "next";
import { StatusBadge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { PageHeader, MetaPair } from "@/components/dashboard/page-header";
import { PatientLink } from "@/components/dashboard/patient-cell";
import { DefinitionList, Panel, PanelHeader } from "@/components/ui/panel";
import { daysBetween, formatDate } from "@/lib/format";
import { TODAY, antenatalEnrollments } from "@/lib/mock-data";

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

export default async function AntenatalPage() {
  const complications = antenatalEnrollments.filter((e) => e.reason === "Complication");
  const lmpUnknown = antenatalEnrollments.filter((e) => e.lmpSource === "Unknown");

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
          <button type="button" className={buttonClasses("primary", "sm")}>
            New antenatal booking
          </button>
        }
      />

      {antenatalEnrollments.map((enrollment) => {
        const gestation = enrollment.lmp
          ? Math.floor(daysBetween(enrollment.lmp, enrollment.bookedAt.slice(0, 10)) / 7)
          : null;
        const toEdd = daysBetween(TODAY, enrollment.edd);
        const nowGestation = gestation === null ? null : gestation + Math.floor(daysBetween(enrollment.bookedAt.slice(0, 10), TODAY) / 7);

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
      })}
    </div>
  );
}
