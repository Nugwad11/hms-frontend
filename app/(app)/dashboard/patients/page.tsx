import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { StatusBadge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { PatientCell } from "@/components/dashboard/patient-cell";
import { PageHeader, MetaPair } from "@/components/dashboard/page-header";
import { EmptyState, Panel, PanelHeader, Td, Th } from "@/components/ui/panel";
import { ageFrom, formatDate, formatMoney, formatNumber } from "@/lib/format";
import { serverApiFetch } from "@/lib/api-server";
import { getPatients } from "@/lib/patients";
import type { Patient } from "@/lib/types";
import { PatientSearchForm } from "./search-form";

async function createPatientAction(formData: FormData) {
  "use server";

  const payload = {
    firstName: String(formData.get("firstName") ?? "").trim(),
    lastName: String(formData.get("lastName") ?? "").trim(),
    dateOfBirth: String(formData.get("dateOfBirth") ?? ""),
    sex: String(formData.get("sex") ?? "Male"),
    phone: String(formData.get("phone") ?? "").trim() || null,
    email: String(formData.get("email") ?? "").trim() || null,
    bloodGroup: String(formData.get("bloodGroup") ?? "").trim() || null,
    billingProfile: String(formData.get("billingProfile") ?? "Private"),
    insurer: String(formData.get("insurer") ?? "").trim() || null,
    policyNumber: String(formData.get("policyNumber") ?? "").trim() || null,
    creditLimit: Number(formData.get("creditLimit") ?? 0),
  };

  const patient = await serverApiFetch<Patient>("/patients", {
    method: "POST",
    body: payload,
  });

  redirect(`/dashboard/patients/${encodeURIComponent(patient.emrId)}`);
}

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
  searchParams: Promise<{ q?: string; new?: string }>;
}) {
  const { q, new: showNew } = await searchParams;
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
        actions={
          <Link href="/dashboard/patients?new=1" className={buttonClasses("primary", "sm")}>
            Create patient
          </Link>
        }
      />

      {showNew === "1" && (
        <Panel>
          <PanelHeader
            title="New patient"
            description="Register a patient in the hospital system and open the live EMR record immediately after saving."
          />
          <form action={createPatientAction} className="grid gap-4 md:grid-cols-2">
            <label className="space-y-2 text-sm text-ink-soft">
              <span>First name</span>
              <input name="firstName" required className="w-full rounded-md border border-line bg-canvas px-3 py-2 text-ink" />
            </label>
            <label className="space-y-2 text-sm text-ink-soft">
              <span>Last name</span>
              <input name="lastName" required className="w-full rounded-md border border-line bg-canvas px-3 py-2 text-ink" />
            </label>
            <label className="space-y-2 text-sm text-ink-soft">
              <span>Date of birth</span>
              <input name="dateOfBirth" type="date" required className="w-full rounded-md border border-line bg-canvas px-3 py-2 text-ink" />
            </label>
            <label className="space-y-2 text-sm text-ink-soft">
              <span>Sex</span>
              <select name="sex" defaultValue="Male" className="w-full rounded-md border border-line bg-canvas px-3 py-2 text-ink">
                <option>Male</option>
                <option>Female</option>
              </select>
            </label>
            <label className="space-y-2 text-sm text-ink-soft">
              <span>Phone</span>
              <input name="phone" className="w-full rounded-md border border-line bg-canvas px-3 py-2 text-ink" />
            </label>
            <label className="space-y-2 text-sm text-ink-soft">
              <span>Email</span>
              <input name="email" type="email" className="w-full rounded-md border border-line bg-canvas px-3 py-2 text-ink" />
            </label>
            <label className="space-y-2 text-sm text-ink-soft">
              <span>Blood group</span>
              <input name="bloodGroup" className="w-full rounded-md border border-line bg-canvas px-3 py-2 text-ink" />
            </label>
            <label className="space-y-2 text-sm text-ink-soft">
              <span>Billing profile</span>
              <select name="billingProfile" defaultValue="Private" className="w-full rounded-md border border-line bg-canvas px-3 py-2 text-ink">
                <option>Private</option>
                <option>Insurance</option>
              </select>
            </label>
            <label className="space-y-2 text-sm text-ink-soft">
              <span>Insurer</span>
              <input name="insurer" className="w-full rounded-md border border-line bg-canvas px-3 py-2 text-ink" />
            </label>
            <label className="space-y-2 text-sm text-ink-soft">
              <span>Policy number</span>
              <input name="policyNumber" className="w-full rounded-md border border-line bg-canvas px-3 py-2 text-ink" />
            </label>
            <label className="space-y-2 text-sm text-ink-soft">
              <span>Credit limit</span>
              <input type="number" min={0} step={0.01} defaultValue={0} name="creditLimit" className="w-full rounded-md border border-line bg-canvas px-3 py-2 text-ink" />
            </label>
            <div className="md:col-span-2 flex justify-end gap-2">
              <Link href="/dashboard/patients" className={buttonClasses("secondary", "sm")}>
                Cancel
              </Link>
              <button type="submit" className={buttonClasses("primary", "sm")}>
                Save patient
              </button>
            </div>
          </form>
        </Panel>
      )}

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
            action={
              <Link href="/dashboard/patients?new=1" className={buttonClasses("primary", "sm")}>
                Create patient
              </Link>
            }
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
