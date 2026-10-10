import Link from "next/link";
import { StatusBadge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import {
  DefinitionList,
  EmptyState,
  Panel,
  PanelHeader,
  Td,
  TdId,
  Th,
} from "@/components/ui/panel";
import { Meter } from "@/components/dashboard/queue";
import { ewsBand } from "@/lib/ews";
import {
  ageFrom,
  daysBetween,
  formatDate,
  formatDateTime,
  formatMoney,
} from "@/lib/format";
import {
  TODAY,
  admissionsFor,
  antenatalFor,
  bedFor,
  claimsFor,
  documentsFor,
  encountersFor,
  historyFor,
  imagingFor,
  labsFor,
  marFor,
  physioFor,
  prescriptionsFor,
  proceduresFor,
  specialEventsFor,
  tasksFor,
  unbilledFor,
  vitalsFor,
} from "@/lib/mock-data";
import type { Patient } from "@/lib/types";

/** Dispatches to the tab content. Each branch reads only the data it needs. */
export function PatientProfile({ patient, tab }: { patient: Patient; tab: string }) {
  switch (tab) {
    case "encounters":
      return <EncountersTab patient={patient} />;
    case "vitals":
      return <VitalsTab patient={patient} />;
    case "clinical-tasks":
      return <ClinicalTasksTab patient={patient} />;
    case "mar":
      return <MarTab patient={patient} />;
    case "lab":
      return <LabTab patient={patient} />;
    case "imaging":
      return <ImagingTab patient={patient} />;
    case "regimen":
      return <RegimenTab patient={patient} />;
    case "billing":
      return <BillingTab patient={patient} />;
    case "history":
      return <HistoryTab patient={patient} />;
    case "allergens":
      return <AllergensTab patient={patient} />;
    case "antenatal":
      return <AntenatalTab patient={patient} />;
    case "physiotherapy":
      return <PhysiotherapyTab patient={patient} />;
    case "documents":
      return <DocumentsTab patient={patient} />;
    default:
      return <OverviewTab patient={patient} />;
  }
}

const Stack = ({ children }: { children: React.ReactNode }) => (
  <div className="space-y-6">{children}</div>
);

function NoRecords({ what }: { what: string }) {
  return (
    <Panel>
      <EmptyState title={`No ${what} recorded`} />
    </Panel>
  );
}

/* ------------------------------------------------------------- overview */

function OverviewTab({ patient }: { patient: Patient }) {
  const bed = bedFor(patient.emrId);
  const latest = vitalsFor(patient.emrId)[0];
  const ews = latest ? ewsBand(scoreOf(latest)) : null;
  const openRx = prescriptionsFor(patient.emrId).filter((p) => p.state === "Open");
  const unbilled = unbilledFor(patient.emrId);
  const outstanding = unbilled.reduce((sum, line) => sum + line.amount, 0);

  return (
    <Stack>
      <Panel>
        <PanelHeader title="Demographics and contact" />
        <div className="px-5 py-4">
          <DefinitionList
            columns={3}
            items={[
              { label: "Date of birth", value: formatDate(patient.dateOfBirth) },
              { label: "Age", value: `${ageFrom(patient.dateOfBirth, TODAY)} years` },
              { label: "Sex", value: patient.sex },
              { label: "Blood group", value: patient.bloodGroup },
              { label: "Phone", value: patient.phone },
              { label: "Email", value: patient.email || "—" },
              { label: "Registered", value: formatDate(patient.registeredAt) },
              { label: "Last visit", value: patient.lastVisit ? formatDate(patient.lastVisit) : "—" },
              { label: "Insurer", value: patient.insurer ?? "Private, no insurer" },
            ]}
          />
        </div>
      </Panel>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Panel className="lg:col-span-2">
          <PanelHeader
            title="Current episode"
            description="Admission, bed assignment and responsible consultant."
          />
          {bed || admissionsFor(patient.emrId).length > 0 ? (
            <div className="px-5 py-4">
              <DefinitionList
                items={[
                  {
                    label: "Status",
                    value: bed ? "Admitted" : "Admitted, awaiting a bed",
                  },
                  {
                    label: "Ward / bed",
                    value: bed ? `${bed.ward} · ${bed.label}` : "Not yet assigned",
                  },
                  {
                    label: "Admitted",
                    value: bed?.admittedAt ? formatDateTime(bed.admittedAt) : "—",
                  },
                  { label: "Consultant", value: bed?.consultant ?? "—" },
                  {
                    label: "Length of stay",
                    value: bed?.admittedAt
                      ? `${Math.max(0, daysBetween(bed.admittedAt.slice(0, 10), TODAY))} day(s)`
                      : "—",
                  },
                ]}
              />
            </div>
          ) : (
            <EmptyState title="Not currently admitted" />
          )}
        </Panel>

        <Panel>
          <PanelHeader title="Latest observations" description="Most recent vitals reading." />
          <div className="px-5 py-4">
            {latest && ews ? (
              <>
                <div className="mb-4 flex items-center justify-between gap-3">
                  <span className="text-[0.8125rem] text-ink-soft">Early Warning Score</span>
                  <StatusBadge status={ews.label}>{`${ews.score} · ${ews.label}`}</StatusBadge>
                </div>
                <VitalGrid latest={latest} />
                <p className="mt-4 text-[0.75rem] text-ink-faint">
                  Recorded {formatDateTime(latest.recordedAt)} by {latest.recordedBy}.
                </p>
              </>
            ) : (
              <EmptyState title="No observations recorded" />
            )}
          </div>
        </Panel>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Panel>
          <PanelHeader title="Open items" />
          <ul className="divide-y divide-line">
            {[
              { label: "Prescriptions to fill", count: openRx.length, href: "?tab=regimen" },
              {
                label: "Laboratory requests open",
                count: labsFor(patient.emrId).filter(
                  (l) => l.state !== "Approved" && l.state !== "Cancelled",
                ).length,
                href: "?tab=lab",
              },
              {
                label: "Imaging requests open",
                count: imagingFor(patient.emrId).filter(
                  (i) => i.state === "Open request" || i.state === "Awaiting",
                ).length,
                href: "?tab=imaging",
              },
              {
                label: "Procedures not concluded",
                count: proceduresFor(patient.emrId).filter(
                  (p) => p.status === "Open" || p.status === "Started",
                ).length,
                href: "?tab=encounters",
              },
              { label: "Unbilled services", count: unbilled.length, href: "?tab=billing" },
            ].map((row) => (
              <li key={row.label}>
                <Link
                  href={row.href}
                  className="flex items-center justify-between gap-3 px-5 py-2.5 text-[0.8125rem] transition-colors hover:bg-canvas-alt"
                >
                  <span className="text-ink-soft">{row.label}</span>
                  <span
                    className={`tabular-nums ${
                      row.count > 0 ? "font-medium text-ink" : "text-ink-faint"
                    }`}
                  >
                    {row.count}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          {unbilled.length > 0 && (
            <p className="border-t border-line px-5 py-3 text-[0.75rem] text-ink-faint">
              Unbilled value {formatMoney(outstanding)} across {unbilled.length} service
              {unbilled.length === 1 ? "" : "s"}.
            </p>
          )}
        </Panel>

        <Panel className="lg:col-span-2">
          <PanelHeader
            title="Recent encounters"
            description="Latest clinical contacts."
            action={
              <Link
                href="?tab=encounters"
                className="text-[0.8125rem] font-medium text-brand-700 underline-offset-2 hover:underline"
              >
                View all
              </Link>
            }
          />
          {encountersFor(patient.emrId).length === 0 ? (
            <EmptyState title="No encounters recorded" />
          ) : (
            <ul className="divide-y divide-line">
              {encountersFor(patient.emrId)
                .slice(0, 4)
                .map((encounter) => (
                  <li
                    key={encounter.id}
                    className="flex flex-wrap items-center gap-x-4 gap-y-1 px-5 py-3"
                  >
                    <span className="font-mono text-[0.75rem] text-ink-faint">
                      {encounter.id}
                    </span>
                    <span className="text-[0.8125rem] text-ink-soft">
                      {encounter.clinician} · {encounter.clinic}
                    </span>
                    {encounter.primaryDiagnosis && (
                      <span className="text-[0.8125rem] text-ink">{encounter.primaryDiagnosis}</span>
                    )}
                    <span className="ml-auto flex items-center gap-2">
                      <span className="text-[0.75rem] text-ink-faint">
                        {formatDate(encounter.scheduledAt)}
                      </span>
                      <StatusBadge status={encounter.state} />
                    </span>
                  </li>
                ))}
            </ul>
          )}
        </Panel>
      </div>
    </Stack>
  );
}

/* ----------------------------------------------------------- encounters */

function EncountersTab({ patient }: { patient: Patient }) {
  const rows = encountersFor(patient.emrId);
  if (rows.length === 0) return <NoRecords what="encounters" />;

  return (
    <Stack>
      <Panel>
        <PanelHeader
          title="Medical encounters"
          count={rows.length}
          description="Charting progress against the eleven-step clerking process."
          action={
            <button type="button" className={buttonClasses("primary", "sm")}>
              Start encounter
            </button>
          }
        />
        <div className="overflow-x-auto">
          <table className="w-full min-w-[52rem] border-collapse text-left text-[0.8125rem]">
            <thead>
              <tr>
                <Th>Encounter</Th>
                <Th>Clinic</Th>
                <Th>Clinician</Th>
                <Th>Type</Th>
                <Th>Charting</Th>
                <Th>Diagnosis</Th>
                <Th>State</Th>
              </tr>
            </thead>
            <tbody>
              {rows.map((encounter) => (
                <tr key={encounter.id} className="hover:bg-canvas-alt/60">
                  <TdId>{encounter.id}</TdId>
                  <Td className="text-ink-soft">
                    <span className="block">{encounter.clinic}</span>
                    <span className="block text-[0.75rem] text-ink-faint">
                      {formatDateTime(encounter.scheduledAt)}
                    </span>
                  </Td>
                  <Td className="whitespace-nowrap text-ink-soft">{encounter.clinician}</Td>
                  <Td className="whitespace-nowrap text-ink-faint">{encounter.type}</Td>
                  <Td>
                    {encounter.signedOff ? (
                      <span className="text-[0.75rem] text-success-700">Signed &amp; closed</span>
                    ) : encounter.currentStep ? (
                      <span className="text-[0.75rem] text-ink-soft">
                        Step {encounter.currentStep} of 11
                      </span>
                    ) : (
                      <span className="text-[0.75rem] text-ink-faint">Not started</span>
                    )}
                  </Td>
                  <Td className="text-ink">{encounter.primaryDiagnosis ?? "—"}</Td>
                  <Td>
                    <StatusBadge status={encounter.state} />
                  </Td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
    </Stack>
  );
}

/* ---------------------------------------------------------------- vitals */

function scoreOf(reading: {
  respiratoryRate: number;
  oxygenSaturation: number;
  temperature: number;
  systolic: number;
  diastolic: number;
  pulse: number;
  avpu: "A" | "V" | "P" | "U";
}): number {
  return (
    (reading.respiratoryRate <= 8
      ? 3
      : reading.respiratoryRate <= 11
        ? 1
        : reading.respiratoryRate <= 20
          ? 0
          : reading.respiratoryRate <= 24
            ? 2
            : 3) +
    (reading.oxygenSaturation <= 91 ? 3 : reading.oxygenSaturation <= 93 ? 2 : reading.oxygenSaturation <= 95 ? 1 : 0) +
    (reading.systolic <= 90 ? 3 : reading.systolic <= 100 ? 2 : reading.systolic <= 110 ? 1 : reading.systolic <= 219 ? 0 : 3) +
    (reading.pulse <= 40 ? 3 : reading.pulse <= 50 ? 1 : reading.pulse <= 90 ? 0 : reading.pulse <= 110 ? 1 : reading.pulse <= 130 ? 2 : 3) +
    (reading.temperature <= 35 ? 3 : reading.temperature <= 36 ? 1 : reading.temperature <= 38 ? 0 : reading.temperature <= 39 ? 1 : 2) +
    (reading.avpu === "A" ? 0 : 3)
  );
}

function VitalGrid({
  latest,
}: {
  latest: {
    respiratoryRate: number;
    oxygenSaturation: number;
    temperature: number;
    systolic: number;
    diastolic: number;
    pulse: number;
    avpu: string;
  };
}) {
  const items = [
    { label: "Respiratory rate", value: `${latest.respiratoryRate} /min` },
    { label: "Oxygen saturation", value: `${latest.oxygenSaturation}%` },
    { label: "Temperature", value: `${latest.temperature} °C` },
    { label: "Blood pressure", value: `${latest.systolic}/${latest.diastolic} mmHg` },
    { label: "Pulse / heart rate", value: `${latest.pulse} /min` },
    { label: "AVPU", value: latest.avpu },
  ];

  return (
    <dl className="grid grid-cols-2 gap-x-4 gap-y-3">
      {items.map((item) => (
        <div key={item.label}>
          <dt className="text-[0.6875rem] font-medium uppercase tracking-[0.08em] text-ink-faint">
            {item.label}
          </dt>
          <dd className="mt-0.5 text-[0.9375rem] font-medium tabular-nums text-ink">
            {item.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function VitalsTab({ patient }: { patient: Patient }) {
  const rows = vitalsFor(patient.emrId);
  if (rows.length === 0) return <NoRecords what="observations" />;

  return (
    <Stack>
      <Panel>
        <PanelHeader
          title="Vital signs and early warning score"
          count={rows.length}
          description="Respiratory rate, oxygen saturation, temperature, blood pressure, pulse and AVPU response."
          action={
            <button type="button" className={buttonClasses("primary", "sm")}>
              New reading
            </button>
          }
        />
        <div className="overflow-x-auto">
          <table className="w-full min-w-[52rem] border-collapse text-left text-[0.8125rem]">
            <thead>
              <tr>
                <Th>Recorded</Th>
                <Th align="right">Resp. rate</Th>
                <Th align="right">SpO₂</Th>
                <Th align="right">Temp</Th>
                <Th align="right">Blood pressure</Th>
                <Th align="right">Pulse</Th>
                <Th>AVPU</Th>
                <Th>EWS</Th>
                <Th>By</Th>
              </tr>
            </thead>
            <tbody>
              {rows.map((reading) => {
                const band = ewsBand(scoreOf(reading));
                return (
                  <tr key={reading.id} className="hover:bg-canvas-alt/60">
                    <Td className="whitespace-nowrap text-ink-soft">
                      {formatDateTime(reading.recordedAt)}
                    </Td>
                    <Td align="right" className="tabular-nums">{reading.respiratoryRate}</Td>
                    <Td
                      align="right"
                      className={`tabular-nums ${
                        reading.oxygenSaturation <= 93 ? "font-medium text-warn-700" : ""
                      }`}
                    >
                      {reading.oxygenSaturation}%
                    </Td>
                    <Td
                      align="right"
                      className={`tabular-nums ${
                        reading.temperature >= 38.1 || reading.temperature <= 35
                          ? "font-medium text-warn-700"
                          : ""
                      }`}
                    >
                      {reading.temperature} °C
                    </Td>
                    <Td align="right" className="tabular-nums">
                      {reading.systolic}/{reading.diastolic}
                    </Td>
                    <Td
                      align="right"
                      className={`tabular-nums ${
                        reading.pulse > 110 || reading.pulse <= 50 ? "font-medium text-warn-700" : ""
                      }`}
                    >
                      {reading.pulse}
                    </Td>
                    <Td>{reading.avpu}</Td>
                    <Td>
                      <StatusBadge status={band.label}>{`${band.score}`}</StatusBadge>
                    </Td>
                    <Td className="whitespace-nowrap text-ink-faint">{reading.recordedBy}</Td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Panel>
    </Stack>
  );
}

/* ------------------------------------------------------- clinical tasks */

function ClinicalTasksTab({ patient }: { patient: Patient }) {
  const rows = tasksFor(patient.emrId);
  const events = specialEventsFor(patient.emrId);
  if (rows.length === 0 && events.length === 0) {
    return <NoRecords what="clinical tasks or special events" />;
  }

  return (
    <Stack>
      {rows.length > 0 && (
        <Panel>
          <PanelHeader
            title="Clinical tasks"
            count={rows.length}
            description="Observation tasks scheduled by category, interval and task count."
            action={
              <button type="button" className={buttonClasses("primary", "sm")}>
                Schedule task
              </button>
            }
          />
          <div className="overflow-x-auto">
            <table className="w-full min-w-[48rem] border-collapse text-left text-[0.8125rem]">
              <thead>
                <tr>
                  <Th>Category</Th>
                  <Th>Interval</Th>
                  <Th align="right">Tasks</Th>
                  <Th>Progress</Th>
                  <Th>Last reading</Th>
                  <Th>Start</Th>
                  <Th>Status</Th>
                </tr>
              </thead>
              <tbody>
                {rows.map((task) => (
                  <tr key={task.id} className="hover:bg-canvas-alt/60">
                    <Td className="font-medium text-ink">{task.category}</Td>
                    <Td className="text-ink-soft">{task.interval}</Td>
                    <Td align="right" className="tabular-nums text-ink-soft">
                      {task.completedCount}/{task.taskCount}
                    </Td>
                    <Td className="min-w-[8rem]">
                      <Meter
                        value={task.completedCount}
                        max={task.taskCount}
                        tone={task.status === "Overdue" ? "danger" : "brand"}
                      />
                    </Td>
                    <Td className="whitespace-nowrap text-ink-soft">{task.lastReading ?? "—"}</Td>
                    <Td className="whitespace-nowrap text-ink-faint">
                      {formatDateTime(task.startTime)}
                    </Td>
                    <Td>
                      <StatusBadge status={task.status} />
                    </Td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      )}

      <Panel>
        <PanelHeader
          title="Special events"
          count={events.length}
          description="Nursing observations recorded outside the scheduled task list."
        />
        {events.length === 0 ? (
          <NoRecords what="special events" />
        ) : (
          <ul className="divide-y divide-line">
            {events.map((event) => (
              <li key={event.id} className="px-5 py-3.5">
                <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                  <p className="text-[0.8125rem] font-medium text-ink">{event.title}</p>
                  <p className="text-[0.75rem] text-ink-faint">
                    {formatDateTime(event.at)} · {event.recordedBy}
                  </p>
                </div>
                <p className="mt-1 text-[0.8125rem] leading-5 text-ink-soft">{event.details}</p>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </Stack>
  );
}

/* ------------------------------------------------------------------- MAR */

function MarTab({ patient }: { patient: Patient }) {
  const rows = marFor(patient.emrId);
  if (rows.length === 0) return <NoRecords what="medication administration records" />;

  return (
    <Stack>
      <Panel>
        <PanelHeader
          title="Medication administration record"
          count={rows.length}
          description="Each dose is marked administered or not administered; as-needed drugs can be repeated."
        />
        <div className="overflow-x-auto">
          <table className="w-full min-w-[48rem] border-collapse text-left text-[0.8125rem]">
            <thead>
              <tr>
                <Th>Drug</Th>
                <Th>Route</Th>
                <Th>Frequency</Th>
                <Th>Due</Th>
                <Th align="right">Times given</Th>
                <Th>Dose given</Th>
                <Th>Status</Th>
                <Th>Comment</Th>
              </tr>
            </thead>
            <tbody>
              {rows.map((entry) => (
                <tr key={entry.id} className="hover:bg-canvas-alt/60">
                  <Td className="font-medium text-ink">
                    {entry.drug} {entry.strength}
                    {entry.prn && (
                      <span className="ml-1.5 text-[0.6875rem] font-normal text-ink-faint">
                        PRN
                      </span>
                    )}
                  </Td>
                  <Td className="whitespace-nowrap text-ink-soft">{entry.route}</Td>
                  <Td className="whitespace-nowrap text-ink-soft">{entry.frequency}</Td>
                  <Td className="whitespace-nowrap text-ink-faint">
                    {formatDateTime(entry.dueAt)}
                  </Td>
                  <Td align="right" className="tabular-nums text-ink-soft">
                    {entry.timesGiven}
                  </Td>
                  <Td className="text-ink">{entry.doseGiven ?? "—"}</Td>
                  <Td>
                    <StatusBadge status={entry.status} />
                  </Td>
                  <Td className="max-w-[16rem] text-ink-faint">{entry.comment ?? "—"}</Td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
    </Stack>
  );
}

/* ------------------------------------------------------------- laboratory */

function LabTab({ patient }: { patient: Patient }) {
  const rows = labsFor(patient.emrId);
  if (rows.length === 0) return <NoRecords what="laboratory requests" />;

  return (
    <Stack>
      {rows.map((request) => (
        <Panel key={request.id}>
          <PanelHeader
            title={
              <span className="flex flex-wrap items-center gap-2">
                {request.testName}
                {request.panel && (
                  <span className="text-[0.8125rem] font-normal text-ink-faint">{request.panel}</span>
                )}
              </span>
            }
            action={
              <>
                <StatusBadge status={request.priority} />
                <StatusBadge status={request.state} />
              </>
            }
            description={`${request.id} · ${request.businessUnit} · ordered ${formatDateTime(request.requestedAt)} via ${request.orderedVia}`}
          />

          <div className="px-5 py-4">
            <DefinitionList
              columns={3}
              items={[
                {
                  label: "Specimen taken",
                  value: request.specimen
                    ? `${formatDateTime(request.specimen.takenAt)} by ${request.specimen.takenBy}`
                    : "Not yet taken",
                },
                {
                  label: "Received",
                  value: request.receivedAt ? formatDateTime(request.receivedAt) : "—",
                },
                {
                  label: "Approved",
                  value: request.approvedAt ? formatDateTime(request.approvedAt) : "—",
                },
              ]}
            />

            {request.rejectedReason && (
              <p className="mt-4 rounded-lg bg-danger-50 px-3 py-2 text-[0.8125rem] text-danger-700 ring-1 ring-inset ring-danger-200">
                Rejected — {request.rejectedReason}
              </p>
            )}

            {request.result && request.result.length > 0 && (
              <div className="mt-5 overflow-x-auto">
                <table className="w-full min-w-[32rem] border-collapse text-left text-[0.8125rem]">
                  <thead>
                    <tr>
                      <Th>Test</Th>
                      <Th align="right">Result</Th>
                      <Th>Unit</Th>
                      <Th>Reference range</Th>
                      <Th>Flag</Th>
                    </tr>
                  </thead>
                  <tbody>
                    {request.result.map((line) => (
                      <tr key={line.test}>
                        <Td className="text-ink">{line.test}</Td>
                        <Td align="right" className="font-medium tabular-nums text-ink">
                          {line.value}
                        </Td>
                        <Td className="text-ink-soft">{line.unit || "—"}</Td>
                        <Td className="text-ink-faint">{line.referenceRange}</Td>
                        <Td>
                          <StatusBadge status={line.flag ?? "Normal"} />
                        </Td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </Panel>
      ))}
    </Stack>
  );
}

/* --------------------------------------------------------------- imaging */

function ImagingTab({ patient }: { patient: Patient }) {
  const rows = imagingFor(patient.emrId);
  if (rows.length === 0) return <NoRecords what="imaging requests" />;

  return (
    <Stack>
      {rows.map((request) => (
        <Panel key={request.id}>
          <PanelHeader
            title={request.investigation}
            action={<StatusBadge status={request.state} />}
            description={`${request.id} · ${request.businessUnit} · requested ${formatDateTime(request.requestedAt)} via ${request.orderedVia}`}
          />
          <div className="px-5 py-4">
            <DefinitionList
              columns={2}
              items={[
                {
                  label: "Captured",
                  value: request.capturedAt ? formatDateTime(request.capturedAt) : "Not captured",
                },
                {
                  label: "Approved",
                  value: request.approvedAt ? formatDateTime(request.approvedAt) : "—",
                },
              ]}
            />

            {request.reportNotes && (
              <div className="mt-5">
                <p className="text-[0.6875rem] font-medium uppercase tracking-[0.09em] text-ink-faint">
                  Report notes
                </p>
                <p className="mt-1.5 text-[0.875rem] leading-6 text-ink">
                  {request.reportNotes}
                </p>
              </div>
            )}

            {request.rejectedReason && (
              <p className="mt-4 rounded-lg bg-danger-50 px-3 py-2 text-[0.8125rem] text-danger-700 ring-1 ring-inset ring-danger-200">
                Rejected — {request.rejectedReason}
              </p>
            )}
          </div>
        </Panel>
      ))}
    </Stack>
  );
}

/* --------------------------------------------------------------- regimen */

function RegimenTab({ patient }: { patient: Patient }) {
  const rows = prescriptionsFor(patient.emrId);
  if (rows.length === 0) return <NoRecords what="prescriptions" />;

  return (
    <Stack>
      {rows.map((prescription) => (
        <Panel key={prescription.id}>
          <PanelHeader
            title={
              <span className="flex flex-wrap items-center gap-2">
                {prescription.lines[0]?.generic ?? "Prescription"}
                <StatusBadge status={prescription.state} />
                <StatusBadge status={prescription.origin} />
              </span>
            }
            description={`${prescription.id} · ${prescription.businessUnit} · written ${formatDateTime(prescription.writtenAt)} via ${prescription.writtenVia}`}
          />

          <div className="px-5 py-4">
            {prescription.allergyAlert && (
              <p className="mb-4 rounded-lg bg-danger-50 px-3 py-2 text-[0.8125rem] text-danger-700 ring-1 ring-inset ring-danger-200">
                Allergy alert — {prescription.allergyAlert}
              </p>
            )}

            <div className="overflow-x-auto">
              <table className="w-full min-w-[36rem] border-collapse text-left text-[0.8125rem]">
                <thead>
                  <tr>
                    <Th>Generic</Th>
                    <Th>Brand</Th>
                    <Th>Strength</Th>
                    <Th>Frequency</Th>
                    <Th>Dose</Th>
                    <Th align="right">Days</Th>
                    <Th>Refillable</Th>
                  </tr>
                </thead>
                <tbody>
                  {prescription.lines.map((line) => (
                    <tr key={line.id}>
                      <Td className="font-medium text-ink">{line.generic}</Td>
                      <Td className="text-ink-soft">{line.brand}</Td>
                      <Td className="whitespace-nowrap text-ink-soft">{line.strength}</Td>
                      <Td className="whitespace-nowrap text-ink-soft">{line.frequency}</Td>
                      <Td className="text-ink">{line.dose ?? "—"}</Td>
                      <Td align="right" className="tabular-nums text-ink-soft">
                        {line.durationDays}
                      </Td>
                      <Td className="text-ink-faint">{line.refillable ? "Yes" : "No"}</Td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {prescription.substitution && (
              <p className="mt-4 rounded-lg bg-warn-50 px-3 py-2 text-[0.8125rem] text-warn-700 ring-1 ring-inset ring-warn-200">
                Substituted {prescription.substitution.from} with{" "}
                {prescription.substitution.to} — {prescription.substitution.reason} (
                {formatDateTime(prescription.substitution.at)}).
              </p>
            )}

            {prescription.lines.some((line) => line.note) && (
              <ul className="mt-4 space-y-1">
                {prescription.lines
                  .filter((line) => line.note)
                  .map((line) => (
                    <li key={line.id} className="text-[0.8125rem] text-ink-faint">
                      <span className="font-medium text-ink-soft">{line.generic}:</span> {line.note}
                    </li>
                  ))}
              </ul>
            )}
          </div>
        </Panel>
      ))}
    </Stack>
  );
}

/* --------------------------------------------------------------- billing */

function BillingTab({ patient }: { patient: Patient }) {
  const claims = claimsFor(patient.emrId);
  const unbilled = unbilledFor(patient.emrId);
  const creditUsed = patient.outstandingBalance;
  const creditAvailable = Math.max(0, patient.creditLimit - patient.outstandingBalance);

  return (
    <Stack>
      <Panel>
        <PanelHeader
          title="Billing profile"
          description={patient.billingProfile === "Insurance" ? "Insurance scheme" : "Private"}
        />
        <div className="px-5 py-4">
          <DefinitionList
            columns={3}
            items={[
              { label: "Profile type", value: patient.billingProfile },
              { label: "Insurer", value: patient.insurer ?? "—" },
              { label: "Policy number", value: patient.policyNumber ?? "—" },
              {
                label: "Outstanding balance",
                value: creditUsed === 0 ? "—" : formatMoney(creditUsed),
              },
              {
                label: "Credit limit",
                value: patient.creditLimit === 0 ? "None" : formatMoney(patient.creditLimit),
              },
              {
                label: "Credit available",
                value: patient.creditLimit === 0 ? "—" : formatMoney(creditAvailable),
              },
            ]}
          />
        </div>
      </Panel>

      <Panel>
        <PanelHeader
          title="Unbilled services"
          count={unbilled.length}
          description="Lab, procedure and radiology work ordered but not yet billed."
          action={
            <Link href="/dashboard/billing?tab=Unbilled" className={buttonClasses("secondary", "sm")}>
              Open billing
            </Link>
          }
        />
        {unbilled.length === 0 ? (
          <EmptyState title="No unbilled services" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[40rem] border-collapse text-left text-[0.8125rem]">
              <thead>
                <tr>
                  <Th>Service</Th>
                  <Th>Service centre</Th>
                  <Th>Ordered</Th>
                  <Th align="right">Amount</Th>
                </tr>
              </thead>
              <tbody>
                {unbilled.map((line) => (
                  <tr key={line.id}>
                    <Td className="text-ink">{line.description}</Td>
                    <Td className="text-ink-soft">{line.serviceCentre}</Td>
                    <Td className="whitespace-nowrap text-ink-faint">
                      {formatDateTime(line.orderedAt)}
                    </Td>
                    <Td align="right" className="tabular-nums text-ink">
                      {formatMoney(line.amount)}
                    </Td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <Panel>
        <PanelHeader
          title="Invoice / claims"
          count={claims.length}
          description="Claim status runs Draft → Open → Paid."
        />
        {claims.length === 0 ? (
          <EmptyState title="No claims raised" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[40rem] border-collapse text-left text-[0.8125rem]">
              <thead>
                <tr>
                  <Th>Claim</Th>
                  <Th>Insurer</Th>
                  <Th>Raised</Th>
                  <Th align="right">Lines</Th>
                  <Th align="right">Amount</Th>
                  <Th>Status</Th>
                </tr>
              </thead>
              <tbody>
                {claims.map((claim) => (
                  <tr key={claim.id}>
                    <TdId>{claim.id}</TdId>
                    <Td className="text-ink-soft">{claim.insurer}</Td>
                    <Td className="whitespace-nowrap text-ink-faint">
                      {formatDate(claim.raisedAt)}
                    </Td>
                    <Td align="right" className="tabular-nums text-ink-soft">
                      {claim.lines}
                    </Td>
                    <Td align="right" className="tabular-nums text-ink">
                      {formatMoney(claim.amount)}
                    </Td>
                    <Td>
                      <StatusBadge status={claim.state} />
                    </Td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </Stack>
  );
}

/* ------------------------------------------------------- medical history */

function HistoryTab({ patient }: { patient: Patient }) {
  const rows = historyFor(patient.emrId);
  if (rows.length === 0) return <NoRecords what="medical history" />;

  return (
    <Stack>
      <Panel>
        <PanelHeader
          title="Medical history"
          count={rows.length}
          description="Conditions recorded on the patient's history, with onset and current status."
        />
        <div className="overflow-x-auto">
          <table className="w-full min-w-[40rem] border-collapse text-left text-[0.8125rem]">
            <thead>
              <tr>
                <Th>Condition</Th>
                <Th>Since</Th>
                <Th>Status</Th>
                <Th>Notes</Th>
              </tr>
            </thead>
            <tbody>
              {rows.map((entry) => (
                <tr key={entry.id} className="hover:bg-canvas-alt/60">
                  <Td className="font-medium text-ink">{entry.condition}</Td>
                  <Td className="whitespace-nowrap text-ink-soft">{formatDate(entry.since)}</Td>
                  <Td>
                    <StatusBadge status={entry.status} />
                  </Td>
                  <Td className="max-w-[24rem] text-ink-faint">{entry.notes ?? "—"}</Td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>

      </Stack>
  );
}

/* ------------------------------------------------------------- allergens */

function AllergensTab({ patient }: { patient: Patient }) {
  if (patient.allergens.length === 0) {
    return <NoRecords what="allergens" />;
  }

  return (
    <Stack>
      <Panel>
        <PanelHeader
          title="Allergens"
          count={patient.allergens.length}
          description="Surfaced as an alert when a prescription is written or dispensed."
          action={
            <button type="button" className={buttonClasses("primary", "sm")}>
              Add allergen
            </button>
          }
        />
        <div className="overflow-x-auto">
          <table className="w-full min-w-[40rem] border-collapse text-left text-[0.8125rem]">
            <thead>
              <tr>
                <Th>Allergen</Th>
                <Th>Category</Th>
                <Th>Reaction</Th>
                <Th>Severity</Th>
                <Th>Recorded</Th>
              </tr>
            </thead>
            <tbody>
              {patient.allergens.map((allergen) => (
                <tr key={allergen.id} className="hover:bg-canvas-alt/60">
                  <Td className="font-medium text-ink">{allergen.allergen}</Td>
                  <Td className="text-ink-soft">{allergen.category}</Td>
                  <Td className="text-ink">{allergen.reaction}</Td>
                  <Td>
                    <span
                      className={`inline-flex items-center rounded-full px-2 py-0.5 text-[0.6875rem] font-medium ring-1 ring-inset ${
                        allergen.severity === "Severe"
                          ? "bg-danger-50 text-danger-700 ring-danger-200"
                          : allergen.severity === "Moderate"
                            ? "bg-warn-50 text-warn-700 ring-warn-200"
                            : "bg-canvas-alt text-ink-soft ring-line-strong/70"
                      }`}
                    >
                      {allergen.severity}
                    </span>
                  </Td>
                  <Td className="whitespace-nowrap text-ink-faint">
                    {formatDate(allergen.recordedAt)}
                  </Td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
    </Stack>
  );
}

/* -------------------------------------------------------------- antenatal */

function AntenatalTab({ patient }: { patient: Patient }) {
  const enrollment = antenatalFor(patient.emrId);
  if (!enrollment) return <NoRecords what="antenatal record" />;

  return (
    <Stack>
      <Panel>
        <PanelHeader
          title="Antenatal record"
          description={`Booked ${formatDate(enrollment.bookedAt)} · ${enrollment.reason.toLowerCase()} booking`}
          action={
            enrollment.reason === "Complication" ? (
              <StatusBadge status="High risk">Complication</StatusBadge>
            ) : (
              <StatusBadge status="Low risk">Routine</StatusBadge>
            )
          }
        />
        <div className="px-5 py-4">
          <DefinitionList
            columns={3}
            items={[
              { label: "Obstetrician", value: enrollment.obstetrician },
              { label: "LMP", value: enrollment.lmp ? formatDate(enrollment.lmp) : "Not recorded" },
              { label: "LMP source", value: enrollment.lmpSource },
              { label: "Expected delivery date", value: formatDate(enrollment.edd) },
              {
                label: "Gestation at booking",
                value: enrollment.lmp ? gestationNote(enrollment.lmp, enrollment.bookedAt) : "—",
              },
              { label: "Package", value: enrollment.packagePlan ?? "—" },
              { label: "Baby’s father", value: enrollment.fatherName },
              { label: "Father’s phone", value: enrollment.fatherPhone },
              { label: "Father’s blood group", value: enrollment.fatherBloodGroup ?? "—" },
              { label: "Gravida", value: enrollment.gravida ?? "—" },
              { label: "Para", value: enrollment.para ?? "—" },
              { label: "Miscarriages", value: enrollment.miscarriages ?? "—" },
            ]}
          />
          {enrollment.complicationNote && (
            <p className="mt-4 rounded-lg bg-warn-50 px-3 py-2 text-[0.8125rem] leading-5 text-warn-700 ring-1 ring-inset ring-warn-200">
              {enrollment.complicationNote}
            </p>
          )}
        </div>
      </Panel>
    </Stack>
  );
}

function gestationNote(lmp: string, at: string): string {
  const days = daysBetween(lmp.slice(0, 10), at.slice(0, 10));
  if (days < 0) return "—";
  const weeks = Math.floor(days / 7);
  return `${weeks} weeks ${days % 7} days`;
}

/* --------------------------------------------------------- physiotherapy */

function PhysiotherapyTab({ patient }: { patient: Patient }) {
  const rows = physioFor(patient.emrId);
  if (rows.length === 0) return <NoRecords what="physiotherapy sessions" />;

  return (
    <Stack>
      <Panel>
        <PanelHeader
          title="Physiotherapy"
          count={rows.length}
          description="Booked sessions and sessions remaining."
        />
        <div className="overflow-x-auto">
          <table className="w-full min-w-[40rem] border-collapse text-left text-[0.8125rem]">
            <thead>
              <tr>
                <Th>Registration</Th>
                <Th>Booked</Th>
                <Th align="right">Sessions available</Th>
                <Th>Notes</Th>
              </tr>
            </thead>
            <tbody>
              {rows.map((session) => (
                <tr key={session.id}>
                  <TdId>{session.id}</TdId>
                  <Td className="whitespace-nowrap text-ink-soft">
                    {formatDateTime(session.bookedAt)}
                  </Td>
                  <Td align="right" className="tabular-nums text-ink">
                    {session.sessionsAvailable}
                  </Td>
                  <Td className="max-w-[24rem] text-ink-faint">{session.notes ?? "—"}</Td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
    </Stack>
  );
}

/* ------------------------------------------------------------- documents */

function DocumentsTab({ patient }: { patient: Patient }) {
  const rows = documentsFor(patient.emrId);
  if (rows.length === 0) return <NoRecords what="documents" />;

  return (
    <Stack>
      <Panel>
        <PanelHeader
          title="Documents"
          count={rows.length}
          description="Attachments filed against the patient, by document category."
          action={
            <button type="button" className={buttonClasses("primary", "sm")}>
              New attachment
            </button>
          }
        />
        <div className="overflow-x-auto">
          <table className="w-full min-w-[40rem] border-collapse text-left text-[0.8125rem]">
            <thead>
              <tr>
                <Th>Document</Th>
                <Th>Category</Th>
                <Th>Uploaded</Th>
                <Th align="right">Size</Th>
              </tr>
            </thead>
            <tbody>
              {rows.map((doc) => (
                <tr key={doc.id} className="hover:bg-canvas-alt/60">
                  <Td>
                    <span className="block font-medium text-ink">{doc.title}</span>
                    <span className="block font-mono text-[0.6875rem] text-ink-faint">
                      {doc.fileName}
                    </span>
                  </Td>
                  <Td className="text-ink-soft">{doc.category}</Td>
                  <Td className="whitespace-nowrap text-ink-faint">
                    {formatDateTime(doc.uploadedAt)} · {doc.uploadedBy}
                  </Td>
                  <Td align="right" className="tabular-nums text-ink-soft">
                    {doc.sizeKb} KB
                  </Td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
    </Stack>
  );
}
