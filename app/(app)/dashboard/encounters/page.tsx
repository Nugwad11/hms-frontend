import type { Metadata } from "next";
import Link from "next/link";
import { StatusBadge } from "@/components/ui/badge";
import { PageHeader, MetaPair } from "@/components/dashboard/page-header";
import { PatientLink } from "@/components/dashboard/patient-cell";
import { EmptyState, Panel, PanelHeader, Td, Th } from "@/components/ui/panel";
import { StartEncounterButton } from "./start-encounter-button";
import type { ClinicianOption } from "@/components/dashboard/start-encounter-modal";
import { CLERKING_STEPS, type Clinic } from "@/lib/types";
import { formatDateTime, formatTime } from "@/lib/format";
import { getEncounters } from "@/lib/encounters";
import { getSession } from "@/lib/session";
import { serverApiFetch } from "@/lib/api-server";

/** Minimal shape of a row from `GET /admin/users`, for the clinician picker. */
interface StaffDirectoryUser {
  id: string;
  displayName: string;
  status: string;
  category?: { name: string } | null;
}

/**
 * Best-effort fetch: an option source the caller may lack permission for, or
 * that is simply down, degrades to an empty list rather than failing the page.
 * The primary encounter read (`getEncounters`) is deliberately not wrapped — a
 * failed read must surface, not render as "no encounters".
 */
async function optional<T>(fn: () => Promise<T>, fallback: T): Promise<T> {
  try {
    return await fn();
  } catch {
    return fallback;
  }
}

/**
 * Medical Encounters.
 *
 * Charting runs through eleven clerking steps; signing and closing on the last
 * step completes the encounter. An encounter can also be referred within this
 * facility or to another facility.
 */
export const metadata: Metadata = {
  title: "Encounters",
};

export default async function EncountersPage({
  searchParams,
}: {
  searchParams: Promise<{ state?: string; clinic?: string }>;
}) {
  const { state, clinic } = await searchParams;
  const isGopd = clinic === "gopd";

  const encounters = await getEncounters();

  const session = await getSession();
  const canWrite = (session?.permissions ?? []).includes("encounters:write");

  const [clinics, staff] = await Promise.all([
    optional(() => serverApiFetch<Clinic[]>("/clinics"), []),
    optional(() => serverApiFetch<StaffDirectoryUser[]>("/admin/users?limit=100"), []),
  ]);

  const clinicOptions = clinics.map((clinic) => clinic.name);
  const gopdClinic =
    clinicOptions.find((name) => /general outpatient|gopd/i.test(name)) ??
    "General Outpatient";
  if (isGopd && !clinicOptions.includes(gopdClinic)) clinicOptions.push(gopdClinic);
  const clinicianOptions: ClinicianOption[] = staff
    .filter((user) => user.status === "Active")
    .map((user) => ({
      id: user.id,
      name: user.category?.name
        ? `${user.displayName} (${user.category.name})`
        : user.displayName,
    }));

  const states = ["Scheduled", "Checked in", "In progress", "Completed", "Cancelled"] as const;
  const rows = encounters
    .filter((e) => !isGopd || /general outpatient|gopd/i.test(e.clinic ?? ""))
    .filter((e) => (state ? e.state === state : true))
    .sort((a, b) => {
      // Anything still open sorts first, most recent first within each group.
      const openRank = (s: string) => (s === "Completed" || s === "Cancelled" ? 1 : 0);
      const diff = openRank(a.state) - openRank(b.state);
      return diff !== 0 ? diff : b.scheduledAt.localeCompare(a.scheduledAt);
    });

  const visibleEncounters = encounters.filter((e) => !isGopd || /general outpatient|gopd/i.test(e.clinic ?? ""));
  const open = visibleEncounters.filter(
    (e) => e.state === "Scheduled" || e.state === "Checked in" || e.state === "In progress",
  );

  return (
    <div className="mx-auto max-w-[100rem] space-y-8">
      <PageHeader
        eyebrow={isGopd ? "Outpatient Care" : "Medical Encounter"}
        title={isGopd ? "GOPD" : "Encounters"}
        description={
          isGopd
            ? "General Outpatient encounters with direct access to the patient chart, observations, prescriptions and inpatient admission."
            : "Eleven-step clerking from chief complaint through to sign and close. Each encounter belongs to a patient, clinic and clinician."
        }
        meta={
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
            <MetaPair label="Open">{open.length}</MetaPair>
            <MetaPair label="Awaiting charting">
              {visibleEncounters.filter((e) => e.state === "Checked in").length}
            </MetaPair>
            <MetaPair label="In progress">
              {visibleEncounters.filter((e) => e.state === "In progress").length}
            </MetaPair>
          </div>
        }
        actions={
          <StartEncounterButton
            canWrite={canWrite}
            clinics={clinicOptions}
            clinicians={clinicianOptions}
            defaultClinic={isGopd ? gopdClinic : undefined}
          />
        }
      />

      <Panel>
        <PanelHeader
          title={isGopd ? "GOPD patient queue" : "Encounter list"}
          count={rows.length}
          description={
            isGopd
              ? "Use the patient links to review observations and prescriptions, or start an admission through Inpatient Care."
              : "Open encounters are listed first."
          }
          action={
            <div className="flex flex-wrap items-center gap-1.5">
              <FilterPill
                label="All"
                active={!state}
                href={isGopd ? "/dashboard/encounters?clinic=gopd" : "/dashboard/encounters"}
              />
              {states.map((option) => (
                <FilterPill
                  key={option}
                  label={option}
                  active={state === option}
                  href={`/dashboard/encounters?${isGopd ? "clinic=gopd&" : ""}state=${encodeURIComponent(option)}`}
                />
              ))}
            </div>
          }
        />

        {rows.length === 0 ? (
          <EmptyState title="No encounters match this filter" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[56rem] border-collapse text-left text-[0.8125rem]">
              <thead>
                <tr>
                  <Th>Encounter</Th>
                  <Th>Patient</Th>
                  <Th>Clinic</Th>
                  <Th>Clinician</Th>
                  <Th>Charting</Th>
                  <Th>Diagnosis</Th>
                  <Th>Status</Th>
                  {isGopd && <Th>Linked care</Th>}
                </tr>
              </thead>
              <tbody>
                {rows.map((encounter) => (
                  <tr key={encounter.id} className="hover:bg-canvas-alt/60">
                    <Td className="whitespace-nowrap font-mono text-[0.75rem] text-ink-soft">
                      {encounter.id}
                      <span className="mt-0.5 block font-sans text-[0.6875rem] text-ink-faint">
                        {formatDateTime(encounter.scheduledAt)}
                      </span>
                    </Td>
                    <Td>
                      <PatientLink
                        emrId={encounter.patientEmrId}
                        name={encounter.patientName}
                      />
                    </Td>
                    <Td className="text-ink-soft">
                      <span className="block">{encounter.clinic ?? "—"}</span>
                      <span className="block text-[0.75rem] text-ink-faint">
                        {encounter.type}
                      </span>
                    </Td>
                    <Td className="whitespace-nowrap text-ink-soft">
                      {encounter.clinician ?? "—"}
                    </Td>
                    <Td className="min-w-[9rem]">
                      {encounter.signedOff ? (
                        <span className="text-[0.75rem] text-success-700">
                          Signed &amp; closed
                        </span>
                      ) : encounter.currentStep ? (
                        <>
                          <span className="text-[0.75rem] text-ink-soft">
                            Step {encounter.currentStep} of {CLERKING_STEPS.length} ·{" "}
                            {CLERKING_STEPS[encounter.currentStep - 1]}
                          </span>
                          <span
                            aria-hidden="true"
                            className="mt-1.5 block h-1 w-full overflow-hidden rounded-full bg-line"
                          >
                            <span
                              className="block h-full rounded-full bg-brand-500"
                              style={{
                                width: `${((encounter.currentStep ?? 0) / CLERKING_STEPS.length) * 100}%`,
                              }}
                            />
                          </span>
                        </>
                      ) : (
                        <span className="text-[0.75rem] text-ink-faint">Not started</span>
                      )}
                    </Td>
                    <Td className="max-w-[14rem] text-ink">
                      {encounter.primaryDiagnosis ?? "—"}
                      {encounter.referredTo && (
                        <span className="mt-0.5 block text-[0.6875rem] text-ink-faint">
                          {encounter.referredTo}
                          {encounter.referredSpecialisation
                            ? ` · ${encounter.referredSpecialisation}`
                            : ""}
                        </span>
                      )}
                    </Td>
                    <Td>
                      <StatusBadge status={encounter.state} />
                    </Td>
                    {isGopd && (
                      <Td>
                        <div className="flex flex-wrap gap-2">
                          <Link
                            href={`/dashboard/patients/${encodeURIComponent(encounter.patientEmrId)}?tab=vitals`}
                            className="text-xs font-medium text-brand-700 hover:underline"
                          >
                            Vitals
                          </Link>
                          <Link
                            href={`/dashboard/patients/${encodeURIComponent(encounter.patientEmrId)}?tab=regimen`}
                            className="text-xs font-medium text-brand-700 hover:underline"
                          >
                            Prescriptions
                          </Link>
                          <Link
                            href={`/dashboard/inpatients?patient=${encodeURIComponent(encounter.patientEmrId)}`}
                            className="text-xs font-medium text-brand-700 hover:underline"
                          >
                            Admit / bed
                          </Link>
                        </div>
                      </Td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <Panel>
        <PanelHeader
          title="Clerking process"
          count={CLERKING_STEPS.length}
          description="Steps run in order. Sign and close completes the encounter."
        />
        <ol className="grid grid-cols-1 gap-px bg-line sm:grid-cols-2 lg:grid-cols-3">
          {CLERKING_STEPS.map((step, index) => (
            <li key={step} className="bg-canvas px-5 py-3">
              <p className="flex items-baseline gap-2.5">
                <span className="text-[0.75rem] font-semibold tabular-nums text-brand-700">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <span className="text-[0.8125rem] text-ink">{step}</span>
              </p>
            </li>
          ))}
        </ol>
        <p className="border-t border-line px-5 py-3 text-[0.75rem] text-ink-faint">
          An encounter can be referred within this facility or to another facility, and can be
          cancelled. Order entry for laboratory and radiology happens while charting.
        </p>
      </Panel>

      <Panel>
        <PanelHeader
          title="Latest activity"
          description="Encounters started and concluded today, in order."
        />
        <ul className="divide-y divide-line">
          {visibleEncounters
            .filter((e) => e.startedAt && e.startedAt.startsWith("2016-05-04"))
            .map((encounter) => (
              <li key={encounter.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-5 py-3">
                <span className="w-16 font-mono text-[0.75rem] tabular-nums text-ink-faint">
                  {formatTime(encounter.startedAt)}
                </span>
                <PatientLink
                  emrId={encounter.patientEmrId}
                  name={encounter.patientName}
                />
                <span className="text-[0.8125rem] text-ink-soft">{encounter.clinician ?? "—"}</span>
                {encounter.concludedAt && (
                  <span className="text-[0.75rem] text-ink-faint">
                    concluded {formatTime(encounter.concludedAt)}
                  </span>
                )}
                <span className="ml-auto">
                  <StatusBadge status={encounter.state} />
                </span>
              </li>
            ))}
        </ul>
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
      aria-current={active ? "true" : undefined}
      className={`rounded-full px-2.5 py-1 text-[0.75rem] font-medium transition-colors ${
        active ? "bg-ink text-canvas" : "bg-canvas-alt text-ink-soft hover:bg-line"
      }`}
    >
      {label}
    </Link>
  );
}
