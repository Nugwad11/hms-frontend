import type { Metadata } from "next";
import Link from "next/link";
import { StatusBadge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { PatientCell } from "@/components/dashboard/patient-cell";
import { PageHeader, MetaPair } from "@/components/dashboard/page-header";
import { EmptyState, Panel, PanelHeader, Td, Th } from "@/components/ui/panel";
import { ageFrom, formatDate, formatMoney, formatNumber } from "@/lib/format";
import { getPatients } from "@/lib/patients";
import type { Patient } from "@/lib/types";
import { PatientSearchForm } from "./search-form";
import { CreatePatientButton } from "./create-patient-button";
import { PatientRowActions } from "@/components/dashboard/patient-action-modals";

/**
 * Find and Create Module.
 *
 * Search runs over EMR ID, name and phone number and lists every possible
 * match so a user can confirm an existing record before a duplicate is created.
 */
export const metadata: Metadata = {
  title: "Patients",
};

export default async function PatientsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;
  const query = (q ?? "").trim();
  const patients = await getPatients();
  const matches = query ? patients.filter((patient) => matchesQuery(patient, query)) : patients;

  return (
    <div className="mx-auto max-w-[100rem] space-y-8">
      <PageHeader
        eyebrow="Find and Create Module"
        title="Patient registry"
        description="Search on EMR ID, name or phone number. Every possible match is returned so an existing record can be confirmed before a new one is created."
        meta={
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
            <MetaPair label="Registered">{formatNumber(patients.length)}</MetaPair>
            <MetaPair label="Insurance">
              {formatNumber(patients.filter((p) => p.billingProfile === "Insurance").length)}
            </MetaPair>
            <MetaPair label="Private">
              {formatNumber(patients.filter((p) => p.billingProfile === "Private").length)}
            </MetaPair>
          </div>
        }
        actions={<CreatePatientButton />}
      />
      <div className="flex flex-wrap items-center gap-3">
        <PatientSearchForm query={query} />
        {query && (
          <Link href="/dashboard/patients" className={buttonClasses("secondary", "sm")}>
            Clear
          </Link>
        )}
      </div>

      <Panel>
        <PanelHeader
          title={query ? `Possible matches for “${query}”` : "All patients"}
          count={matches.length}
          description={
            query
              ? "Confirm an existing record before creating a new one."
              : "Showing the most recently registered first."
          }
        />

        {matches.length === 0 ? (
          <EmptyState
            title="No matching patient"
            description={`Nothing in the registry matches “${query}”. Check the EMR ID, name or phone number, or create a new record.`}
            action={<CreatePatientButton />}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[52rem] border-collapse text-left text-[0.8125rem]">
              <thead>
                <tr>
                  <Th>Patient</Th>
                  <Th>Age / Sex</Th>
                  <Th>Contact</Th>
                  <Th>Billing profile</Th>
                  <Th>Allergens</Th>
                  <Th>Last visit</Th>
                  <Th align="right">Outstanding</Th>
                  <Th align="right">Actions</Th>
                </tr>
              </thead>
              <tbody>
                {matches.map((patient) => (
                  <tr key={patient.emrId} className="hover:bg-canvas-alt/60">
                    <Td>
                      <PatientCell patient={patient} />
                    </Td>
                    <Td className="whitespace-nowrap text-ink-soft">
                      {ageFrom(patient.dateOfBirth, new Date().toISOString().slice(0, 10))} yrs · {patient.sex}
                    </Td>
                    <Td className="text-ink-soft">
                      <span className="block whitespace-nowrap">{patient.phone ?? "—"}</span>
                      {patient.email && (
                        <span className="block truncate text-[0.75rem] text-ink-faint">
                          {patient.email}
                        </span>
                      )}
                    </Td>
                    <Td>
                      <StatusBadge status={patient.billingProfile} />
                      {patient.insurer && (
                        <span className="mt-1 block text-[0.6875rem] text-ink-faint">
                          {patient.insurer}
                        </span>
                      )}
                    </Td>
                    <Td>
                      {patient.allergens.length === 0 ? (
                        <span className="text-[0.75rem] text-ink-faint">None recorded</span>
                      ) : (
                        <span className="text-[0.75rem] text-danger-700">
                          {patient.allergens.map((a) => a.allergen).join(", ")}
                        </span>
                      )}
                    </Td>
                    <Td className="whitespace-nowrap text-ink-faint">
                      {patient.lastVisit ? formatDate(patient.lastVisit) : "—"}
                    </Td>
                    <Td align="right" className="whitespace-nowrap tabular-nums text-ink">
                      {patient.outstandingBalance === 0
                        ? "—"
                        : formatMoney(patient.outstandingBalance)}
                    </Td>
                    <Td align="right">
                      <PatientRowActions patient={patient} />
                    </Td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </div>
  );
}

function matchesQuery(patient: Patient, query: string): boolean {
  const q = query.toLowerCase();
  const name = `${patient.firstName} ${patient.lastName}`.toLowerCase();
  const phoneDigits = (patient.phone ?? "").replace(/\s/g, "");
  const queryDigits = q.replace(/\s/g, "");

  return (
    patient.emrId.toLowerCase().includes(q) ||
    name.includes(q) ||
    patient.lastName.toLowerCase().startsWith(q) ||
    phoneDigits.includes(queryDigits)
  );
}

