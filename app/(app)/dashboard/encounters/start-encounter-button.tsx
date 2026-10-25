"use client";

import { useState } from "react";
import { buttonClasses } from "@/components/ui/button";
import {
  StartEncounterModal,
  type ClinicianOption,
} from "@/components/dashboard/start-encounter-modal";

/**
 * StartEncounterButton — the page header action.
 *
 * Owns the open/close state for {@link StartEncounterModal}. The button is
 * disabled (rather than hidden) without `encounters:write`, so the action stays
 * discoverable and the reason is on the tooltip.
 */
export function StartEncounterButton({
  canWrite,
  clinics,
  clinicians,
  defaultClinic,
}: {
  canWrite: boolean;
  clinics: string[];
  clinicians: ClinicianOption[];
  defaultClinic?: string;
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        disabled={!canWrite}
        title={canWrite ? undefined : "You do not have permission to start an encounter."}
        className={buttonClasses("primary", "sm")}
      >
        Start encounter
      </button>
      {canWrite && (
        <StartEncounterModal
          open={open}
          onClose={() => setOpen(false)}
          clinics={clinics}
          clinicians={clinicians}
          defaultClinic={defaultClinic}
        />
      )}
    </>
  );
}
