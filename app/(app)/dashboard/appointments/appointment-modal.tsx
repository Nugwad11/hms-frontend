"use client";

import { type MouseEvent, useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { buttonClasses } from "@/components/ui/button";
import { PatientEmrSearchInput } from "@/components/dashboard/patient-emr-search-input";

export interface DepartmentOption {
  id: string;
  name: string;
}

export function AppointmentModal({
  open,
  departments,
  defaultStartsAt,
  action,
}: {
  open: boolean;
  departments: DepartmentOption[];
  defaultStartsAt: string;
  action: (formData: FormData) => void | Promise<void>;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const router = useRouter();
  const [patientEmrId, setPatientEmrId] = useState("");

  const close = useCallback(() => {
    router.replace("/dashboard/appointments");
  }, [router]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    else if (!open && dialog.open) dialog.close();
  }, [open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    dialog.addEventListener("cancel", close);
    return () => dialog.removeEventListener("cancel", close);
  }, [close]);

  const handleBackdropClick = useCallback(
    (event: MouseEvent<HTMLDialogElement>) => {
      if (event.target === dialogRef.current) close();
    },
    [close],
  );

  return (
    <dialog
      ref={dialogRef}
      onClick={handleBackdropClick}
      aria-labelledby="new-appointment-title"
      className="m-auto max-h-[90dvh] w-full max-w-2xl overflow-hidden rounded-2xl bg-canvas shadow-xl backdrop:bg-ink/40 backdrop:backdrop-blur-[2px] open:flex open:flex-col"
    >
      <div className="flex shrink-0 items-start justify-between border-b border-line px-6 py-5">
        <div>
          <h2 id="new-appointment-title" className="text-[1.0625rem] font-semibold text-ink">
            New appointment
          </h2>
          <p className="mt-0.5 text-[0.8125rem] text-ink-soft">
            Create a booking for a patient and keep the schedule aligned with the clinic day.
          </p>
        </div>
        <button
          type="button"
          onClick={close}
          aria-label="Close"
          className="ml-4 mt-0.5 rounded-full p-1.5 text-ink-faint transition-colors hover:bg-canvas-alt hover:text-ink"
        >
          <svg viewBox="0 0 20 20" fill="currentColor" className="size-5">
            <path d="M6.28 5.22a.75.75 0 0 0-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 1 0 1.06 1.06L10 11.06l3.72 3.72a.75.75 0 1 0 1.06-1.06L11.06 10l3.72-3.72a.75.75 0 0 0-1.06-1.06L10 8.94 6.28 5.22Z" />
          </svg>
        </button>
      </div>

      <form action={action} className="min-h-0 flex-1 overflow-y-auto">
        <div className="grid gap-4 px-6 py-5 md:grid-cols-2">
          <label className="space-y-2 text-sm text-ink-soft">
            <span>Patient EMR ID</span>
            <PatientEmrSearchInput
              id="appointment-patient-emr-id"
              name="patientEmrId"
              value={patientEmrId}
              onChange={setPatientEmrId}
              required
            />
          </label>
          <label className="space-y-2 text-sm text-ink-soft">
            <span>Department</span>
            <select
              name="department"
              defaultValue=""
              className="w-full rounded-md border border-line bg-canvas px-3 py-2 text-ink"
              required
            >
              <option value="" disabled>
                {departments.length ? "Select a department" : "No departments available"}
              </option>
              {departments.map((department) => (
                <option key={department.id} value={department.name}>
                  {department.name}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-2 text-sm text-ink-soft">
            <span>Appointment type</span>
            <select
              name="appointmentType"
              defaultValue="Follow up visit"
              className="w-full rounded-md border border-line bg-canvas px-3 py-2 text-ink"
            >
              <option>Regular visit</option>
              <option>Follow up visit</option>
              <option>Investigation review</option>
            </select>
          </label>
          <label className="space-y-2 text-sm text-ink-soft">
            <span>State</span>
            <select
              name="state"
              defaultValue="Confirmed"
              className="w-full rounded-md border border-line bg-canvas px-3 py-2 text-ink"
            >
              <option>Confirmed</option>
              <option>Unconfirmed</option>
              <option>Missed</option>
            </select>
          </label>
          <label className="space-y-2 text-sm text-ink-soft">
            <span>Starts at</span>
            <input
              name="startsAt"
              type="datetime-local"
              defaultValue={defaultStartsAt}
              className="w-full rounded-md border border-line bg-canvas px-3 py-2 text-ink"
              required
            />
          </label>
          <label className="space-y-2 text-sm text-ink-soft">
            <span>Duration (minutes)</span>
            <input
              name="durationMinutes"
              type="number"
              min={5}
              max={480}
              defaultValue={20}
              className="w-full rounded-md border border-line bg-canvas px-3 py-2 text-ink"
            />
          </label>
          <label className="flex items-center gap-2 text-sm text-ink-soft md:col-span-2">
            <input name="walkIn" type="checkbox" />
            Walk-in patient
          </label>
        </div>
        <div className="flex justify-end border-t border-line px-6 py-4">
          <button type="submit" className={buttonClasses("primary", "sm")}>
            Save appointment
          </button>
        </div>
      </form>
    </dialog>
  );
}
