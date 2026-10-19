"use client";

import { useState, useRef, useEffect, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { StatusBadge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import type { Appointment, AppointmentState } from "@/lib/types";
import {
  checkInAppointment,
  updateAppointmentStatus,
  updateAppointment,
  cancelAppointment,
} from "@/lib/appointment-actions";
import { ApiError } from "@/lib/api-problem";

function errorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    return `${error.message}${error.requestId ? ` (request ${error.requestId})` : ""}`;
  }
  return error instanceof Error ? error.message : "Failed to update appointment.";
}

const ctrl =
  "w-full rounded-lg border border-line-input bg-canvas px-3 py-2 text-[0.875rem] text-ink placeholder:text-ink-faint/80 transition-colors focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-500/10 hover:border-ink-faint disabled:bg-canvas-alt disabled:text-ink-faint";

/** Interactive status dropdown to switch between Confirmed, Unconfirmed, and Missed */
export function AppointmentStatusSelect({
  appointment,
  compact = false,
}: {
  appointment: Appointment;
  compact?: boolean;
}) {
  const router = useRouter();
  const [state, setState] = useState<AppointmentState>(appointment.state);
  const [updating, setUpdating] = useState(false);

  async function handleStateChange(newState: AppointmentState) {
    if (newState === state) return;
    setUpdating(true);
    const previous = state;
    setState(newState);

    try {
      await updateAppointmentStatus(appointment.id, newState);
      router.refresh();
    } catch (err) {
      setState(previous);
      alert(errorMessage(err));
    } finally {
      setUpdating(false);
    }
  }

  return (
    <div className="relative inline-flex items-center gap-1.5">
      <select
        value={state}
        disabled={updating}
        onChange={(e) => handleStateChange(e.target.value as AppointmentState)}
        className={`cursor-pointer rounded-full border border-line bg-canvas font-medium text-[0.75rem] transition-colors hover:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20 disabled:opacity-50 ${
          compact ? "px-2 py-0.5" : "px-2.5 py-1"
        } ${
          state === "Confirmed"
            ? "text-emerald-700 bg-emerald-50 border-emerald-200"
            : state === "Missed"
              ? "text-danger-700 bg-danger-50 border-danger-200"
              : "text-amber-700 bg-amber-50 border-amber-200"
        }`}
      >
        <option value="Confirmed">Confirmed</option>
        <option value="Unconfirmed">Unconfirmed</option>
        <option value="Missed">Missed</option>
      </select>
      {updating && <span className="text-[0.6875rem] text-ink-faint animate-pulse">saving...</span>}
    </div>
  );
}

/** Check-in button for an appointment */
export function AppointmentCheckInButton({
  appointment,
}: {
  appointment: Appointment;
}) {
  const router = useRouter();
  const [checkedIn, setCheckedIn] = useState(appointment.checkedIn);
  const [updating, setUpdating] = useState(false);

  if (checkedIn) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-2 py-0.5 text-[0.6875rem] font-medium text-brand-700 ring-1 ring-inset ring-brand-200">
        <span aria-hidden="true" className="size-1.5 rounded-full bg-brand-500" />
        Checked in
      </span>
    );
  }

  async function handleCheckIn() {
    setUpdating(true);
    try {
      await checkInAppointment(appointment.id);
      setCheckedIn(true);
      router.refresh();
    } catch (err) {
      alert(errorMessage(err));
    } finally {
      setUpdating(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleCheckIn}
      disabled={updating}
      className="inline-flex items-center gap-1 rounded-md border border-line bg-canvas px-2 py-1 text-[0.75rem] font-medium text-ink-soft hover:border-brand-500 hover:text-brand-600 transition-colors disabled:opacity-50"
      title="Mark patient as arrived and checked in"
    >
      <span className="text-brand-600">✓</span>
      {updating ? "Checking in..." : "Check in"}
    </button>
  );
}

/** Edit & Reschedule modal for an appointment */
export function EditAppointmentModal({
  appointment,
  open,
  onClose,
}: {
  appointment: Appointment;
  open: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);

  const [state, setState] = useState<AppointmentState>(appointment.state);
  const [startsAt, setStartsAt] = useState(appointment.start ? appointment.start.slice(0, 16) : "");
  const [duration, setDuration] = useState(appointment.durationMinutes || 20);
  const [department, setDepartment] = useState(appointment.department || "");
  const [notes, setNotes] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      await updateAppointment(appointment.id, {
        state,
        startsAt: startsAt ? new Date(startsAt).toISOString() : undefined,
        durationMinutes: Number(duration),
        department: department.trim() || null,
        notes: notes.trim() || null,
      });

      dialogRef.current?.close();
      onClose();
      router.refresh();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      className="backdrop:bg-black/40 backdrop:backdrop-blur-sm fixed inset-0 m-auto w-full max-w-lg rounded-2xl bg-canvas p-0 shadow-2xl ring-1 ring-black/5"
    >
      <div className="flex items-center justify-between border-b border-line px-6 py-4">
        <div>
          <h2 className="text-lg font-semibold text-ink">Update Appointment</h2>
          <p className="text-xs text-ink-faint">
            {appointment.patientName} · <span className="font-mono">{appointment.id}</span>
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg p-1.5 text-ink-faint hover:bg-canvas-alt hover:text-ink"
        >
          ✕
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4 p-6">
        {error && (
          <div className="rounded-lg border border-danger-200 bg-danger-50 p-3 text-xs text-danger-700">
            {error}
          </div>
        )}

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1.5 block text-[0.8125rem] font-medium text-ink">
              Appointment Status
            </label>
            <select
              value={state}
              onChange={(e) => setState(e.target.value as AppointmentState)}
              className={ctrl}
            >
              <option value="Confirmed">Confirmed</option>
              <option value="Unconfirmed">Unconfirmed</option>
              <option value="Missed">Missed</option>
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-[0.8125rem] font-medium text-ink">
              Duration (minutes)
            </label>
            <input
              type="number"
              min="5"
              max="480"
              step="5"
              value={duration}
              onChange={(e) => setDuration(Number(e.target.value))}
              className={ctrl}
            />
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-[0.8125rem] font-medium text-ink">
            Date & Start Time
          </label>
          <input
            type="datetime-local"
            value={startsAt}
            onChange={(e) => setStartsAt(e.target.value)}
            className={ctrl}
            required
          />
        </div>

        <div>
          <label className="mb-1.5 block text-[0.8125rem] font-medium text-ink">
            Department
          </label>
          <input
            type="text"
            value={department}
            onChange={(e) => setDepartment(e.target.value)}
            placeholder="e.g. Family Medicine, Paediatrics..."
            className={ctrl}
          />
        </div>

        <div>
          <label className="mb-1.5 block text-[0.8125rem] font-medium text-ink">
            Appointment Notes / Remarks
          </label>
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Reason for reschedule or visit notes..."
            className={ctrl}
          />
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-line pt-4">
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className={buttonClasses("secondary")}
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className={buttonClasses("primary")}
          >
            {submitting ? "Saving Changes..." : "Save Changes"}
          </button>
        </div>
      </form>
    </dialog>
  );
}

/** Complete action cell for appointment rows */
export function AppointmentRowActions({
  appointment,
}: {
  appointment: Appointment;
}) {
  const router = useRouter();
  const [editOpen, setEditOpen] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  async function handleCancel() {
    if (!confirm(`Are you sure you want to cancel the appointment for ${appointment.patientName}?`)) {
      return;
    }
    setCancelling(true);
    try {
      await cancelAppointment(appointment.id, "Cancelled from clinic queue");
      router.refresh();
    } catch (err) {
      alert(errorMessage(err));
    } finally {
      setCancelling(false);
    }
  }

  return (
    <>
      <div className="flex items-center justify-end gap-2">
        <AppointmentStatusSelect appointment={appointment} compact />
        <AppointmentCheckInButton appointment={appointment} />

        <button
          type="button"
          onClick={() => setEditOpen(true)}
          className="rounded p-1 text-ink-faint hover:bg-canvas-alt hover:text-ink transition-colors"
          title="Edit or reschedule appointment"
        >
          ✏️
        </button>

        <button
          type="button"
          onClick={handleCancel}
          disabled={cancelling}
          className="rounded p-1 text-ink-faint hover:bg-danger-50 hover:text-danger-600 transition-colors"
          title="Cancel appointment"
        >
          ✕
        </button>
      </div>

      {editOpen && (
        <EditAppointmentModal
          appointment={appointment}
          open={true}
          onClose={() => setEditOpen(false)}
        />
      )}
    </>
  );
}

/** Rebook button for Loss Follow-ups queue */
export function RebookAppointmentButton({
  appointment,
}: {
  appointment: Appointment;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  async function handleReconfirm() {
    setSubmitting(true);
    try {
      // Re-activate as Confirmed and update date to today or reschedule
      await updateAppointmentStatus(appointment.id, "Confirmed");
      router.refresh();
    } catch (err) {
      alert(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <div className="flex items-center justify-end gap-1.5">
        <button
          type="button"
          onClick={handleReconfirm}
          disabled={submitting}
          className={buttonClasses("secondary", "sm")}
          title="Reconfirm and restore appointment"
        >
          {submitting ? "Reconfirming..." : "Reconfirm"}
        </button>
        <button
          type="button"
          onClick={() => setOpen(true)}
          className={buttonClasses("primary", "sm")}
          title="Reschedule to new date and time"
        >
          Reschedule
        </button>
      </div>

      {open && (
        <EditAppointmentModal
          appointment={appointment}
          open={true}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}
