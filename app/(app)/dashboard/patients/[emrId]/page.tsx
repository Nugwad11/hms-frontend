import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { StatusBadge } from "@/components/ui/badge";
import { PatientProfile } from "./profile";
import { PatientHeaderActions } from "./header-actions";
import {
  getPatient,
  getPatientAdmissions,
  getPatientAntenatal,
  getPatientBeds,
  getPatientBillLines,
  getPatientClaims,
  getPatientClinicalTasks,
  getPatientDocuments,
  getPatientEncounters,
  getPatientImaging,
  getPatientLabs,
  getPatientMar,
  getPatientMedicalHistory,
  getPatientPhysiotherapy,
  getPatientPrescriptions,
  getPatientProcedures,
  getPatientSpecialEvents,
  getPatientVitals,
} from "@/lib/patients";
import { ageFrom } from "@/lib/format";

const TODAY = new Date().toISOString().slice(0, 10);

export async function generateMetadata({
  params,
}: {
  params: Promise<{ emrId: string }>;
}): Promise<Metadata> {
  const { emrId } = await params;
  const patient = await getPatient(decodeURIComponent(emrId));
  if (!patient) return { title: "Patient not found" };
  return { title: `${patient.firstName} ${patient.lastName} · ${patient.emrId}` };
}

/**
 * Patient profile. Tab names follow the patient profile tabs named across the
 * module manuals; the active tab is carried in `?tab=` so any tab is linkable.
 */
export default async function PatientProfilePage({
  params,
  searchParams,
}: {
  params: Promise<{ emrId: string }>;
  searchParams: Promise<{ tab?: string }>;
}) {
  const { emrId } = await params;
  const { tab } = await searchParams;

  const decoded = decodeURIComponent(emrId);

  const [
    patient,
    encounters,
    vitals,
    clinicalTasks,
    specialEvents,
    marEntries,
    labs,
    imaging,
    prescriptions,
    billLines,
    claims,
    medicalHistory,
    antenatal,
    physiotherapy,
    documents,
    beds,
    admissions,
    procedures,
  ] = await Promise.all([
    getPatient(decoded),
    getPatientEncounters(decoded),
    getPatientVitals(decoded),
    getPatientClinicalTasks(decoded),
    getPatientSpecialEvents(decoded),
    getPatientMar(decoded),
    getPatientLabs(decoded),
    getPatientImaging(decoded),
    getPatientPrescriptions(decoded),
    getPatientBillLines(decoded),
    getPatientClaims(decoded),
    getPatientMedicalHistory(decoded),
    getPatientAntenatal(decoded),
    getPatientPhysiotherapy(decoded),
    getPatientDocuments(decoded),
    getPatientBeds(decoded),
    getPatientAdmissions(decoded),
    getPatientProcedures(decoded),
  ]);

  if (!patient) notFound();

  const base = `/dashboard/patients/${encodeURIComponent(decoded)}`;

  const tabs = [
    { label: "Overview", href: base },
    { label: "Encounters", href: `${base}?tab=encounters` },
    { label: "Vitals", href: `${base}?tab=vitals` },
    { label: "Clinical Tasks", href: `${base}?tab=clinical-tasks` },
    { label: "MAR", href: `${base}?tab=mar` },
    { label: "Laboratory", href: `${base}?tab=lab` },
    { label: "Imaging", href: `${base}?tab=imaging` },
    { label: "Regimen", href: `${base}?tab=regimen` },
    { label: "Billing Profile", href: `${base}?tab=billing` },
    { label: "Medical History", href: `${base}?tab=history` },
    { label: "Allergens", href: `${base}?tab=allergens` },
    { label: "Antenatal", href: `${base}?tab=antenatal` },
    { label: "Physiotherapy", href: `${base}?tab=physiotherapy` },
    { label: "Documents", href: `${base}?tab=documents` },
  ];

  const active = tab && tabs.some((t) => t.href === `${base}?tab=${tab}`) ? `${base}?tab=${tab}` : base;

  return (
    <div className="mx-auto max-w-[100rem] space-y-6">
      {/* ------------------------------------------------------- identity */}
      <div className="flex flex-col gap-6 border-b border-line pb-6 lg:flex-row lg:items-start lg:justify-between">
        <div className="flex min-w-0 items-start gap-4">
          <span
            aria-hidden="true"
            className="grid size-14 shrink-0 place-items-center rounded-full bg-brand-50 text-base font-semibold text-brand-700 ring-1 ring-inset ring-brand-200"
          >
            {patient.firstName.charAt(0)}
            {patient.lastName.charAt(0)}
          </span>
          <div className="min-w-0">
            <h1 className="text-2xl font-semibold tracking-[-0.02em] text-ink">
              {patient.firstName} {patient.lastName}
            </h1>
            <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[0.8125rem] text-ink-faint">
              <span>{patient.emrId}</span>
              <span aria-hidden="true">·</span>
              <span className="font-sans">
                {ageFrom(patient.dateOfBirth, TODAY)} yrs · {patient.sex}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-sans">{patient.bloodGroup}</span>
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <StatusBadge status={patient.billingProfile} />
              {patient.allergens.length > 0 && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-danger-50 px-2 py-0.5 text-[0.6875rem] font-medium text-danger-700 ring-1 ring-inset ring-danger-200">
                  {patient.allergens.length} allergen
                  {patient.allergens.length === 1 ? "" : "s"} recorded
                </span>
              )}
            </div>
          </div>
        </div>

        <PatientHeaderActions patient={patient} />
      </div>

      {/* ------------------------------------------------------------ tabs */}
      <div className="overflow-x-auto">
        <nav
          aria-label="Patient record sections"
          className="-mb-px flex min-w-max gap-1 border-b border-line"
        >
          {tabs.map((item) => {
            const isActive = item.href === active;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isActive ? "page" : undefined}
                className={`-mb-px flex items-center gap-1.5 border-b-2 px-3 py-2.5 text-[0.8125rem] font-medium transition-colors ${
                  isActive
                    ? "border-brand-600 text-ink"
                    : "border-transparent text-ink-faint hover:border-line-strong hover:text-ink"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>

      <PatientProfile
        patient={patient}
        tab={tab ?? "overview"}
        encounters={encounters}
        vitals={vitals}
        clinicalTasks={clinicalTasks}
        specialEvents={specialEvents}
        marEntries={marEntries}
        labs={labs}
        imaging={imaging}
        prescriptions={prescriptions}
        billLines={billLines}
        claims={claims}
        medicalHistory={medicalHistory}
        antenatal={antenatal}
        physiotherapy={physiotherapy}
        documents={documents}
        beds={beds}
        admissions={admissions}
        procedures={procedures}
      />
    </div>
  );
}
