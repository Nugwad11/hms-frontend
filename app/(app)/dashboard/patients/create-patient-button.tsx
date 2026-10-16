"use client";

import { useState } from "react";
import { CreatePatientModal } from "@/components/dashboard/create-patient-modal";
import { buttonClasses } from "@/components/ui/button";

export function CreatePatientButton() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={buttonClasses("primary", "sm")}
      >
        Create patient
      </button>
      <CreatePatientModal open={open} onClose={() => setOpen(false)} />
    </>
  );
}
