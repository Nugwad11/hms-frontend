"use client";

import { useState } from "react";
import { buttonClasses } from "@/components/ui/button";
import { Print } from "@/components/ui/icons";
import type { Patient } from "@/lib/types";
import { EditPatientModal } from "@/components/dashboard/patient-action-modals";

export function PatientHeaderActions({ patient }: { patient: Patient }) {
  const [openEdit, setOpenEdit] = useState(false);

  return (
    <>
      <div className="flex shrink-0 flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => window.print()}
          className={buttonClasses("secondary", "sm")}
        >
          <Print className="size-4" />
          Print summary
        </button>
        <button
          type="button"
          onClick={() => setOpenEdit(true)}
          className={buttonClasses("primary", "sm")}
        >
          Update details
        </button>
      </div>

      <EditPatientModal
        open={openEdit}
        onClose={() => setOpenEdit(false)}
        patient={patient}
      />
    </>
  );
}
