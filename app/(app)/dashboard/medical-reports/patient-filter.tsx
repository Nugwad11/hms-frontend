"use client";

import Link from "next/link";
import { useState } from "react";
import { PatientEmrSearchInput } from "@/components/dashboard/patient-emr-search-input";
import { buttonClasses } from "@/components/ui/button";

export function MedicalReportsPatientFilter({
  patient,
  state,
}: {
  patient: string;
  state?: string;
}) {
  const [query, setQuery] = useState(patient);
  const resetHref = state
    ? `/dashboard/medical-reports?state=${encodeURIComponent(state)}`
    : "/dashboard/medical-reports";

  return (
    <form
      method="get"
      className="flex flex-col gap-3 rounded-xl border border-line bg-canvas p-4 sm:flex-row sm:items-end"
    >
      {state && <input type="hidden" name="state" value={state} />}
      <div className="w-full max-w-lg space-y-1.5">
        <label
          htmlFor="medical-reports-patient-filter"
          className="block text-[0.8125rem] font-medium text-ink"
        >
          Find requests by patient
        </label>
        <PatientEmrSearchInput
          id="medical-reports-patient-filter"
          name="patient"
          value={query}
          onChange={setQuery}
          placeholder="Search patient name, EMR ID or phone"
        />
      </div>
      <div className="flex gap-2">
        <button type="submit" className={buttonClasses("primary", "sm")}>
          Find requests
        </button>
        {patient && (
          <Link href={resetHref} className={buttonClasses("secondary", "sm")}>
            Clear
          </Link>
        )}
      </div>
    </form>
  );
}
