"use client";

import { useState } from "react";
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
import { calculateEws, ewsBand } from "@/lib/ews";
import {
  ageFrom,
  daysBetween,
  formatDate,
  formatDateTime,
  formatMoney,
} from "@/lib/format";
import type {
  Admission,
  AntenatalEnrollment,
  Bed,
  BillLine,
  Claim,
  ClinicalTask,
  Encounter,
  ImagingRequest,
  LabRequest,
  MarEntry,
  MedicalHistoryEntry,
  Patient,
  PatientDocument,
  PhysiotherapySession,
  Prescription,
  ProcedureRequest,
  SpecialEvent,
  VitalReading,
} from "@/lib/types";

import {
  AllergyModal,
  CollectVitalsModal,
  EditPatientModal,
  PayOutstandingModal,
} from "@/components/dashboard/patient-action-modals";
import {
  AddMarModal,
  AddMedicalHistoryModal,
  AntenatalEnrollmentModal,
  BookPhysiotherapyModal,
  NewImagingRequestModal,
  NewLabRequestModal,
  NewPrescriptionModal,
  RecordSpecialEventModal,
  ScheduleClinicalTaskModal,
  StartPatientEncounterModal,
  UploadDocumentModal,
} from "@/components/dashboard/patient-profile-modals";

const TODAY = new Date().toISOString().slice(0, 10);

export interface PatientProfileProps {
  patient: Patient;
  tab: string;
  encounters: Encounter[];
  vitals: VitalReading[];
  clinicalTasks: ClinicalTask[];
  specialEvents: SpecialEvent[];
  marEntries: MarEntry[];
  labs: LabRequest[];
  imaging: ImagingRequest[];
  prescriptions: Prescription[];
  billLines: BillLine[];
  claims: Claim[];
  medicalHistory: MedicalHistoryEntry[];
  antenatal: AntenatalEnrollment | null;
  physiotherapy: PhysiotherapySession[];
  documents: PatientDocument[];
  beds: Bed[];
  admissions: Admission[];
  procedures: ProcedureRequest[];
}

/** Dispatches to the tab content with real data and interactive modals. */
export function PatientProfile(props: PatientProfileProps) {
  const { tab } = props;

  // Global modal state accessible across tabs
  const [openEncounterModal, setOpenEncounterModal] = useState(false);
  const [openVitalsModal, setOpenVitalsModal] = useState(false);
  const [openTaskModal, setOpenTaskModal] = useState(false);
  const [openEventModal, setOpenEventModal] = useState(false);
  const [openMarModal, setOpenMarModal] = useState(false);
  const [openLabModal, setOpenLabModal] = useState(false);
  const [openImagingModal, setOpenImagingModal] = useState(false);
  const [openRxModal, setOpenRxModal] = useState(false);
  const [openHistoryModal, setOpenHistoryModal] = useState(false);
  const [openAllergenModal, setOpenAllergenModal] = useState(false);
  const [openAntenatalModal, setOpenAntenatalModal] = useState(false);
  const [openPhysioModal, setOpenPhysioModal] = useState(false);
  const [openDocumentModal, setOpenDocumentModal] = useState(false);
  const [openEditPatientModal, setOpenEditPatientModal] = useState(false);
  const [openPaymentModal, setOpenPaymentModal] = useState(false);

  return (
    <>
      {(() => {
        switch (tab) {
          case "encounters":
            return (
              <EncountersTab
                {...props}
                onStartEncounter={() => setOpenEncounterModal(true)}
              />
            );
          case "vitals":
            return (
              <VitalsTab
                {...props}
                onRecordVitals={() => setOpenVitalsModal(true)}
              />
            );
          case "clinical-tasks":
            return (
              <ClinicalTasksTab
                {...props}
                onScheduleTask={() => setOpenTaskModal(true)}
                onRecordEvent={() => setOpenEventModal(true)}
              />
            );
          case "mar":
            return (
              <MarTab
                {...props}
                onAddMar={() => setOpenMarModal(true)}
              />
            );
          case "lab":
            return (
              <LabTab
                {...props}
                onNewLab={() => setOpenLabModal(true)}
              />
            );
          case "imaging":
            return (
              <ImagingTab
                {...props}
                onNewImaging={() => setOpenImagingModal(true)}
              />
            );
          case "regimen":
            return (
              <RegimenTab
                {...props}
                onNewPrescription={() => setOpenRxModal(true)}
              />
            );
          case "billing":
            return (
              <BillingTab
                {...props}
                onPayBalance={() => setOpenPaymentModal(true)}
              />
            );
          case "history":
            return (
              <HistoryTab
                {...props}
                onAddCondition={() => setOpenHistoryModal(true)}
              />
            );
          case "allergens":
            return (
              <AllergensTab
                {...props}
                onAddAllergen={() => setOpenAllergenModal(true)}
              />
            );
          case "antenatal":
            return (
              <AntenatalTab
                {...props}
                onEnrollOrUpdate={() => setOpenAntenatalModal(true)}
              />
            );
          case "physiotherapy":
            return (
              <PhysiotherapyTab
                {...props}
                onBookSession={() => setOpenPhysioModal(true)}
              />
            );
          case "documents":
            return (
              <DocumentsTab
                {...props}
                onUploadDocument={() => setOpenDocumentModal(true)}
              />
            );
          default:
            return (
              <OverviewTab
                {...props}
                onStartEncounter={() => setOpenEncounterModal(true)}
                onRecordVitals={() => setOpenVitalsModal(true)}
                onEditDetails={() => setOpenEditPatientModal(true)}
              />
            );
        }
      })()}

      {/* Interactive Modals */}
      <StartPatientEncounterModal
        open={openEncounterModal}
        onClose={() => setOpenEncounterModal(false)}
        patient={props.patient}
      />
      <CollectVitalsModal
        open={openVitalsModal}
        onClose={() => setOpenVitalsModal(false)}
        patient={props.patient}
      />
      <ScheduleClinicalTaskModal
        open={openTaskModal}
        onClose={() => setOpenTaskModal(false)}
        patient={props.patient}
      />
      <RecordSpecialEventModal
        open={openEventModal}
        onClose={() => setOpenEventModal(false)}
        patient={props.patient}
      />
      <AddMarModal
        open={openMarModal}
        onClose={() => setOpenMarModal(false)}
        patient={props.patient}
      />
      <NewLabRequestModal
        open={openLabModal}
        onClose={() => setOpenLabModal(false)}
        patient={props.patient}
      />
      <NewImagingRequestModal
        open={openImagingModal}
        onClose={() => setOpenImagingModal(false)}
        patient={props.patient}
      />
      <NewPrescriptionModal
        open={openRxModal}
        onClose={() => setOpenRxModal(false)}
        patient={props.patient}
      />
      <AddMedicalHistoryModal
        open={openHistoryModal}
        onClose={() => setOpenHistoryModal(false)}
        patient={props.patient}
      />
      <AllergyModal
        open={openAllergenModal}
        onClose={() => setOpenAllergenModal(false)}
        patient={props.patient}
      />
      <AntenatalEnrollmentModal
        open={openAntenatalModal}
        onClose={() => setOpenAntenatalModal(false)}
        patient={props.patient}
      />
      <BookPhysiotherapyModal
        open={openPhysioModal}
        onClose={() => setOpenPhysioModal(false)}
        patient={props.patient}
      />
      <UploadDocumentModal
        open={openDocumentModal}
        onClose={() => setOpenDocumentModal(false)}
        patient={props.patient}
      />
      <EditPatientModal
        open={openEditPatientModal}
        onClose={() => setOpenEditPatientModal(false)}
        patient={props.patient}
      />
      <PayOutstandingModal
        open={openPaymentModal}
        onClose={() => setOpenPaymentModal(false)}
        patient={props.patient}
      />
    </>
  );
}

const Stack = ({ children }: { children: React.ReactNode }) => (
  <div className="space-y-6">{children}</div>
);

function NoRecords({
  what,
  action,
  onAction,
}: {
  what: string;
  action?: string;
  onAction?: () => void;
}) {
  return (
    <Panel>
      <div className="flex flex-col items-center justify-center p-12 text-center">
        <EmptyState title={`No ${what} recorded`} />
        {action && onAction && (
          <div className="mt-4">
            <button
              type="button"
              onClick={onAction}
              className={buttonClasses("primary", "sm")}
            >
              {action}
            </button>
          </div>
        )}
      </div>
    </Panel>
  );
}

/* ───────────────────────────────────────────────────────────── 1. OVERVIEW */

function OverviewTab({
  patient,
  beds,
  admissions,
  vitals,
  prescriptions,
  labs,
  imaging,
  procedures,
  billLines,
  encounters,
  onStartEncounter,
  onRecordVitals,
  onEditDetails,
}: PatientProfileProps & {
  onStartEncounter: () => void;
  onRecordVitals: () => void;
  onEditDetails: () => void;
}) {
  const bed = beds[0];
  const latest = vitals[0];
  const ews = latest ? ewsBand(safeEwsScore(latest)) : null;
  const openRx = prescriptions.filter((p) => p.state === "Open");
  const unbilled = billLines.filter((l) => !l.billed);
  const outstanding = unbilled.reduce((sum, line) => sum + line.amount, 0);

  return (
    <Stack>
      <Panel>
        <PanelHeader
          title="Demographics and contact"
          action={
            <button
              type="button"
              onClick={onEditDetails}
              className={buttonClasses("secondary", "sm")}
            >
              Edit demographics
            </button>
          }
        />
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
          {bed || admissions.length > 0 ? (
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
          <PanelHeader
            title="Latest observations"
            description="Most recent vitals reading."
            action={
              <button
                type="button"
                onClick={onRecordVitals}
                className={buttonClasses("secondary", "sm")}
              >
                Record
              </button>
            }
          />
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
              <div className="py-2 text-center">
                <EmptyState title="No observations recorded" />
                <button
                  type="button"
                  onClick={onRecordVitals}
                  className={`mt-3 ${buttonClasses("primary", "sm")}`}
                >
                  Record first reading
                </button>
              </div>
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
                count: labs.filter(
                  (l) => l.state !== "Approved" && l.state !== "Cancelled",
                ).length,
                href: "?tab=lab",
              },
              {
                label: "Imaging requests open",
                count: imaging.filter(
                  (i) => i.state === "Open request" || i.state === "Awaiting",
                ).length,
                href: "?tab=imaging",
              },
              {
                label: "Procedures not concluded",
                count: procedures.filter(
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
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onStartEncounter}
                  className={buttonClasses("primary", "sm")}
                >
                  Start encounter
                </button>
                <Link
                  href="?tab=encounters"
                  className="text-[0.8125rem] font-medium text-brand-700 underline-offset-2 hover:underline ml-2"
                >
                  View all
                </Link>
              </div>
            }
          />
          {encounters.length === 0 ? (
            <div className="py-6 text-center">
              <EmptyState title="No encounters recorded" />
              <button
                type="button"
                onClick={onStartEncounter}
                className={`mt-3 ${buttonClasses("primary", "sm")}`}
              >
                Open first encounter
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-line">
              {encounters.slice(0, 4).map((encounter) => (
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

/* ─────────────────────────────────────────────────────────── 2. ENCOUNTERS */

function EncountersTab({
  encounters,
  onStartEncounter,
}: PatientProfileProps & { onStartEncounter: () => void }) {
  if (encounters.length === 0) {
    return (
      <NoRecords
        what="encounters"
        action="Start first encounter"
        onAction={onStartEncounter}
      />
    );
  }

  return (
    <Stack>
      <Panel>
        <PanelHeader
          title="Medical encounters"
          count={encounters.length}
          description="Charting progress against the eleven-step clerking process."
          action={
            <button
              type="button"
              onClick={onStartEncounter}
              className={buttonClasses("primary", "sm")}
            >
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
              {encounters.map((encounter) => (
                <tr key={encounter.id} className="hover:bg-canvas-alt/60">
                  <TdId>{encounter.id}</TdId>
                  <Td className="text-ink-soft">
                    <span className="block">{encounter.clinic}</span>
                    <span className="block text-[0.75rem] text-ink-faint">
                      {formatDateTime(encounter.scheduledAt)}
                    </span>
                  </Td>
                  <Td className="whitespace-nowrap text-ink-soft">
                    {encounter.clinician || "Not assigned"}
                  </Td>
                  <Td className="whitespace-nowrap text-ink-faint">{encounter.type}</Td>
                  <Td>
                    {encounter.signedOff ? (
                      <span className="text-[0.75rem] text-success-700 font-medium">
                        Signed &amp; closed
                      </span>
                    ) : encounter.currentStep ? (
                      <span className="text-[0.75rem] text-ink-soft font-medium">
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

/* ─────────────────────────────────────────────────────────────── 3. VITALS */

function safeEwsScore(reading: VitalReading): number {
  try {
    return calculateEws(reading);
  } catch {
    return 0;
  }
}

function VitalGrid({ latest }: { latest: VitalReading }) {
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

function VitalsTab({
  vitals,
  onRecordVitals,
}: PatientProfileProps & { onRecordVitals: () => void }) {
  if (vitals.length === 0) {
    return (
      <NoRecords
        what="observations"
        action="Record first vitals reading"
        onAction={onRecordVitals}
      />
    );
  }

  return (
    <Stack>
      <Panel>
        <PanelHeader
          title="Vital signs and early warning score"
          count={vitals.length}
          description="Respiratory rate, oxygen saturation, temperature, blood pressure, pulse and AVPU response."
          action={
            <button
              type="button"
              onClick={onRecordVitals}
              className={buttonClasses("primary", "sm")}
            >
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
              {vitals.map((reading) => {
                const band = ewsBand(safeEwsScore(reading));
                return (
                  <tr key={reading.id} className="hover:bg-canvas-alt/60">
                    <Td className="whitespace-nowrap text-ink-soft">
                      {formatDateTime(reading.recordedAt)}
                    </Td>
                    <Td align="right" className="tabular-nums font-mono">
                      {reading.respiratoryRate}
                    </Td>
                    <Td
                      align="right"
                      className={`tabular-nums font-mono ${
                        reading.oxygenSaturation <= 93 ? "font-medium text-warn-700" : ""
                      }`}
                    >
                      {reading.oxygenSaturation}%
                    </Td>
                    <Td
                      align="right"
                      className={`tabular-nums font-mono ${
                        reading.temperature >= 38.1 || reading.temperature <= 35
                          ? "font-medium text-warn-700"
                          : ""
                      }`}
                    >
                      {reading.temperature} °C
                    </Td>
                    <Td align="right" className="tabular-nums font-mono">
                      {reading.systolic}/{reading.diastolic}
                    </Td>
                    <Td
                      align="right"
                      className={`tabular-nums font-mono ${
                        reading.pulse > 110 || reading.pulse <= 50
                          ? "font-medium text-warn-700"
                          : ""
                      }`}
                    >
                      {reading.pulse}
                    </Td>
                    <Td>{reading.avpu}</Td>
                    <Td>
                      <StatusBadge status={band.label}>{`${band.score}`}</StatusBadge>
                    </Td>
                    <Td className="whitespace-nowrap text-ink-faint">
                      {reading.recordedBy || "Staff"}
                    </Td>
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

/* ─────────────────────────────────────────────────────── 4. CLINICAL TASKS */

function ClinicalTasksTab({
  clinicalTasks,
  specialEvents,
  onScheduleTask,
  onRecordEvent,
}: PatientProfileProps & {
  onScheduleTask: () => void;
  onRecordEvent: () => void;
}) {
  if (clinicalTasks.length === 0 && specialEvents.length === 0) {
    return (
      <Panel>
        <div className="flex flex-col items-center justify-center p-12 text-center">
          <EmptyState title="No clinical tasks or special events recorded" />
          <div className="mt-4 flex gap-3">
            <button
              type="button"
              onClick={onScheduleTask}
              className={buttonClasses("primary", "sm")}
            >
              Schedule task
            </button>
            <button
              type="button"
              onClick={onRecordEvent}
              className={buttonClasses("secondary", "sm")}
            >
              Record special event
            </button>
          </div>
        </div>
      </Panel>
    );
  }

  return (
    <Stack>
      <Panel>
        <PanelHeader
          title="Clinical tasks"
          count={clinicalTasks.length}
          description="Observation tasks scheduled by category, interval and task count."
          action={
            <button
              type="button"
              onClick={onScheduleTask}
              className={buttonClasses("primary", "sm")}
            >
              Schedule task
            </button>
          }
        />
        {clinicalTasks.length === 0 ? (
          <div className="py-8 text-center text-ink-faint text-[0.8125rem]">
            No clinical tasks currently scheduled.
          </div>
        ) : (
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
                {clinicalTasks.map((task) => (
                  <tr key={task.id} className="hover:bg-canvas-alt/60">
                    <Td className="font-medium text-ink">{task.category}</Td>
                    <Td className="text-ink-soft">{task.interval}</Td>
                    <Td align="right" className="tabular-nums text-ink-soft font-mono">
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
        )}
      </Panel>

      <Panel>
        <PanelHeader
          title="Special events"
          count={specialEvents.length}
          description="Nursing observations recorded outside the scheduled task list."
          action={
            <button
              type="button"
              onClick={onRecordEvent}
              className={buttonClasses("secondary", "sm")}
            >
              Record special event
            </button>
          }
        />
        {specialEvents.length === 0 ? (
          <div className="py-8 text-center text-ink-faint text-[0.8125rem]">
            No special events recorded.
          </div>
        ) : (
          <ul className="divide-y divide-line">
            {specialEvents.map((event) => (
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

/* ───────────────────────────────────────────────────────────── 5. MAR */

function MarTab({
  marEntries,
  onAddMar,
}: PatientProfileProps & { onAddMar: () => void }) {
  if (marEntries.length === 0) {
    return (
      <NoRecords
        what="medication administration records"
        action="Add first MAR entry"
        onAction={onAddMar}
      />
    );
  }

  return (
    <Stack>
      <Panel>
        <PanelHeader
          title="Medication administration record"
          count={marEntries.length}
          description="Each dose is marked administered or not administered; as-needed drugs can be repeated."
          action={
            <button
              type="button"
              onClick={onAddMar}
              className={buttonClasses("primary", "sm")}
            >
              Add MAR entry
            </button>
          }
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
              {marEntries.map((entry) => (
                <tr key={entry.id} className="hover:bg-canvas-alt/60">
                  <Td className="font-medium text-ink">
                    {entry.drug} {entry.strength}
                    {entry.prn && (
                      <span className="ml-1.5 inline-block rounded bg-canvas-alt px-1 py-0.5 text-[0.6875rem] font-normal text-ink-faint ring-1 ring-inset ring-line">
                        PRN
                      </span>
                    )}
                  </Td>
                  <Td className="whitespace-nowrap text-ink-soft">{entry.route}</Td>
                  <Td className="whitespace-nowrap text-ink-soft">{entry.frequency}</Td>
                  <Td className="whitespace-nowrap text-ink-faint">
                    {formatDateTime(entry.dueAt)}
                  </Td>
                  <Td align="right" className="tabular-nums font-mono text-ink-soft">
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

/* ───────────────────────────────────────────────────────────── 6. LAB */

function LabTab({
  labs,
  onNewLab,
}: PatientProfileProps & { onNewLab: () => void }) {
  if (labs.length === 0) {
    return (
      <NoRecords
        what="laboratory requests"
        action="New lab request"
        onAction={onNewLab}
      />
    );
  }

  return (
    <Stack>
      <div className="flex justify-end">
        <button
          type="button"
          onClick={onNewLab}
          className={buttonClasses("primary", "sm")}
        >
          New lab request
        </button>
      </div>

      {labs.map((request) => (
        <Panel key={request.id}>
          <PanelHeader
            title={
              <span className="flex flex-wrap items-center gap-2">
                {request.testName}
                {request.panel && (
                  <span className="text-[0.8125rem] font-normal text-ink-faint">
                    ({request.panel})
                  </span>
                )}
              </span>
            }
            action={
              <div className="flex items-center gap-2">
                <StatusBadge status={request.priority} />
                <StatusBadge status={request.state} />
              </div>
            }
            description={`${request.id} · ${request.businessUnit} · ordered ${formatDateTime(
              request.requestedAt,
            )} via ${request.orderedVia}`}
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
                        <Td align="right" className="font-medium tabular-nums font-mono text-ink">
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

/* ───────────────────────────────────────────────────────── 7. IMAGING */

function ImagingTab({
  imaging,
  onNewImaging,
}: PatientProfileProps & { onNewImaging: () => void }) {
  if (imaging.length === 0) {
    return (
      <NoRecords
        what="imaging requests"
        action="New imaging request"
        onAction={onNewImaging}
      />
    );
  }

  return (
    <Stack>
      <div className="flex justify-end">
        <button
          type="button"
          onClick={onNewImaging}
          className={buttonClasses("primary", "sm")}
        >
          New imaging request
        </button>
      </div>

      {imaging.map((request) => (
        <Panel key={request.id}>
          <PanelHeader
            title={request.investigation}
            action={<StatusBadge status={request.state} />}
            description={`${request.id} · ${request.businessUnit} · requested ${formatDateTime(
              request.requestedAt,
            )} via ${request.orderedVia}`}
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

/* ───────────────────────────────────────────────────────── 8. REGIMEN */

function RegimenTab({
  prescriptions,
  onNewPrescription,
}: PatientProfileProps & { onNewPrescription: () => void }) {
  if (prescriptions.length === 0) {
    return (
      <NoRecords
        what="prescriptions"
        action="Write first prescription"
        onAction={onNewPrescription}
      />
    );
  }

  return (
    <Stack>
      <div className="flex justify-end">
        <button
          type="button"
          onClick={onNewPrescription}
          className={buttonClasses("primary", "sm")}
        >
          New prescription
        </button>
      </div>

      {prescriptions.map((prescription) => (
        <Panel key={prescription.id}>
          <PanelHeader
            title={
              <span className="flex flex-wrap items-center gap-2">
                {prescription.lines[0]?.generic ?? "Prescription"}
                <StatusBadge status={prescription.state} />
                <StatusBadge status={prescription.origin} />
              </span>
            }
            description={`${prescription.id} · ${prescription.businessUnit} · written ${formatDateTime(
              prescription.writtenAt,
            )} via ${prescription.writtenVia}`}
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
                      <Td align="right" className="tabular-nums font-mono text-ink-soft">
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

/* ───────────────────────────────────────────────────────── 9. BILLING */

function BillingTab({
  patient,
  billLines,
  claims,
  onPayBalance,
}: PatientProfileProps & { onPayBalance: () => void }) {
  const unbilled = billLines.filter((l) => !l.billed);
  const creditUsed = patient.outstandingBalance;
  const creditAvailable = Math.max(0, patient.creditLimit - patient.outstandingBalance);

  return (
    <Stack>
      <Panel>
        <PanelHeader
          title="Billing profile"
          description={patient.billingProfile === "Insurance" ? "Insurance scheme" : "Private"}
          action={
            creditUsed > 0 && (
              <button
                type="button"
                onClick={onPayBalance}
                className={buttonClasses("primary", "sm")}
              >
                Pay balance
              </button>
            )
          }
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
                    <Td align="right" className="tabular-nums font-mono text-ink">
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
                    <Td align="right" className="tabular-nums font-mono text-ink-soft">
                      {claim.lines}
                    </Td>
                    <Td align="right" className="tabular-nums font-mono text-ink">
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

/* ───────────────────────────────────────────────── 10. MEDICAL HISTORY */

function HistoryTab({
  medicalHistory,
  onAddCondition,
}: PatientProfileProps & { onAddCondition: () => void }) {
  if (medicalHistory.length === 0) {
    return (
      <NoRecords
        what="medical history"
        action="Add condition"
        onAction={onAddCondition}
      />
    );
  }

  return (
    <Stack>
      <Panel>
        <PanelHeader
          title="Medical history"
          count={medicalHistory.length}
          description="Conditions recorded on the patient's history, with onset and current status."
          action={
            <button
              type="button"
              onClick={onAddCondition}
              className={buttonClasses("primary", "sm")}
            >
              Add condition
            </button>
          }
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
              {medicalHistory.map((entry) => (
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

/* ─────────────────────────────────────────────────────── 11. ALLERGENS */

function AllergensTab({
  patient,
  onAddAllergen,
}: PatientProfileProps & { onAddAllergen: () => void }) {
  if (patient.allergens.length === 0) {
    return (
      <NoRecords
        what="allergens"
        action="Add allergen"
        onAction={onAddAllergen}
      />
    );
  }

  return (
    <Stack>
      <Panel>
        <PanelHeader
          title="Allergens"
          count={patient.allergens.length}
          description="Surfaced as an alert when a prescription is written or dispensed."
          action={
            <button
              type="button"
              onClick={onAddAllergen}
              className={buttonClasses("primary", "sm")}
            >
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

/* ─────────────────────────────────────────────────────── 12. ANTENATAL */

function gestationNote(lmp: string, at: string): string {
  const days = daysBetween(lmp.slice(0, 10), at.slice(0, 10));
  if (days < 0) return "—";
  const weeks = Math.floor(days / 7);
  return `${weeks} weeks ${days % 7} days`;
}

function AntenatalTab({
  antenatal,
  onEnrollOrUpdate,
}: PatientProfileProps & { onEnrollOrUpdate: () => void }) {
  if (!antenatal) {
    return (
      <NoRecords
        what="antenatal record"
        action="Enroll in antenatal care"
        onAction={onEnrollOrUpdate}
      />
    );
  }

  return (
    <Stack>
      <Panel>
        <PanelHeader
          title="Antenatal record"
          description={`Booked ${formatDate(antenatal.bookedAt)} · ${antenatal.reason.toLowerCase()} booking`}
          action={
            <div className="flex items-center gap-2">
              {antenatal.reason === "Complication" ? (
                <StatusBadge status="High risk">Complication</StatusBadge>
              ) : (
                <StatusBadge status="Low risk">Routine</StatusBadge>
              )}
              <button
                type="button"
                onClick={onEnrollOrUpdate}
                className={buttonClasses("secondary", "sm")}
              >
                Update
              </button>
            </div>
          }
        />
        <div className="px-5 py-4">
          <DefinitionList
            columns={3}
            items={[
              { label: "Obstetrician", value: antenatal.obstetrician },
              { label: "LMP", value: antenatal.lmp ? formatDate(antenatal.lmp) : "Not recorded" },
              { label: "LMP source", value: antenatal.lmpSource },
              { label: "Expected delivery date", value: formatDate(antenatal.edd) },
              {
                label: "Gestation at booking",
                value: antenatal.lmp ? gestationNote(antenatal.lmp, antenatal.bookedAt) : "—",
              },
              { label: "Package", value: antenatal.packagePlan ?? "—" },
              { label: "Baby’s father", value: antenatal.fatherName },
              { label: "Father’s phone", value: antenatal.fatherPhone },
              { label: "Father’s blood group", value: antenatal.fatherBloodGroup ?? "—" },
              { label: "Gravida", value: antenatal.gravida ?? "—" },
              { label: "Para", value: antenatal.para ?? "—" },
              { label: "Miscarriages", value: antenatal.miscarriages ?? "—" },
            ]}
          />
          {antenatal.complicationNote && (
            <p className="mt-4 rounded-lg bg-warn-50 px-3 py-2 text-[0.8125rem] leading-5 text-warn-700 ring-1 ring-inset ring-warn-200">
              {antenatal.complicationNote}
            </p>
          )}
        </div>
      </Panel>
    </Stack>
  );
}

/* ────────────────────────────────────────────────── 13. PHYSIOTHERAPY */

function PhysiotherapyTab({
  physiotherapy,
  onBookSession,
}: PatientProfileProps & { onBookSession: () => void }) {
  if (physiotherapy.length === 0) {
    return (
      <NoRecords
        what="physiotherapy sessions"
        action="Book first session"
        onAction={onBookSession}
      />
    );
  }

  return (
    <Stack>
      <Panel>
        <PanelHeader
          title="Physiotherapy"
          count={physiotherapy.length}
          description="Booked sessions and sessions remaining."
          action={
            <button
              type="button"
              onClick={onBookSession}
              className={buttonClasses("primary", "sm")}
            >
              Book session
            </button>
          }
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
              {physiotherapy.map((session) => (
                <tr key={session.id}>
                  <TdId>{session.id}</TdId>
                  <Td className="whitespace-nowrap text-ink-soft">
                    {formatDateTime(session.bookedAt)}
                  </Td>
                  <Td align="right" className="tabular-nums font-mono text-ink">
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

/* ─────────────────────────────────────────────────────── 14. DOCUMENTS */

function DocumentsTab({
  documents,
  onUploadDocument,
}: PatientProfileProps & { onUploadDocument: () => void }) {
  if (documents.length === 0) {
    return (
      <NoRecords
        what="documents"
        action="New attachment"
        onAction={onUploadDocument}
      />
    );
  }

  return (
    <Stack>
      <Panel>
        <PanelHeader
          title="Documents"
          count={documents.length}
          description="Attachments filed against the patient, by document category."
          action={
            <button
              type="button"
              onClick={onUploadDocument}
              className={buttonClasses("primary", "sm")}
            >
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
              {documents.map((doc) => (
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
                  <Td align="right" className="tabular-nums font-mono text-ink-soft">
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
