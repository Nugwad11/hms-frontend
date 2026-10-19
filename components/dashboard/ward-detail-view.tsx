"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Badge, type Tone } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { EmptyState, Panel, PanelHeader } from "@/components/ui/panel";
import { formatDateTime } from "@/lib/format";
import { AddBedButton, BedModal } from "@/components/dashboard/bed-modal";
import { WardModal } from "@/components/dashboard/ward-modal";
import { AdmitToBedModal } from "@/components/dashboard/admit-to-bed-modal";
import { DischargePatientModal } from "@/components/dashboard/discharge-patient-modal";
import {
  deleteBed,
  updateBed,
  type BedStatus,
  type DetailedBed,
  type WardDetails,
} from "@/lib/wards";

const STATUS_CONFIG: Record<
  BedStatus,
  {
    label: string;
    badgeTone: Tone;
    cardBorder: string;
    bgAccent: string;
    textAccent: string;
  }
> = {
  Available: {
    label: "Available",
    badgeTone: "success",
    cardBorder: "border-emerald-200 hover:border-emerald-400",
    bgAccent: "bg-emerald-50 text-emerald-800",
    textAccent: "text-emerald-700",
  },
  Occupied: {
    label: "Occupied",
    badgeTone: "brand",
    cardBorder: "border-purple-200 hover:border-purple-400",
    bgAccent: "bg-purple-50 text-purple-800",
    textAccent: "text-purple-700",
  },
  Cleaning: {
    label: "Cleaning",
    badgeTone: "warn",
    cardBorder: "border-amber-200 hover:border-amber-400",
    bgAccent: "bg-amber-50 text-amber-800",
    textAccent: "text-amber-700",
  },
  Reserved: {
    label: "Reserved",
    badgeTone: "neutral",
    cardBorder: "border-sky-200 hover:border-sky-400",
    bgAccent: "bg-sky-50 text-sky-800",
    textAccent: "text-sky-700",
  },
};

export function WardDetailView({ initialWard }: { initialWard: WardDetails }) {
  const router = useRouter();
  const [ward, setWard] = useState<WardDetails>(initialWard);
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [search, setSearch] = useState("");

  // Modals state
  const [isEditWardOpen, setIsEditWardOpen] = useState(false);
  const [editingBed, setEditingBed] = useState<DetailedBed | null>(null);
  const [admittingBed, setAdmittingBed] = useState<DetailedBed | null>(null);
  const [dischargingBed, setDischargingBed] = useState<DetailedBed | null>(null);

  const [busyBedId, setBusyBedId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const beds = ward.beds;

  const counts = {
    all: beds.length,
    Available: beds.filter((b) => b.status === "Available").length,
    Occupied: beds.filter((b) => b.status === "Occupied").length,
    Cleaning: beds.filter((b) => b.status === "Cleaning").length,
    Reserved: beds.filter((b) => b.status === "Reserved").length,
  };

  const filteredBeds = beds.filter((b) => {
    const matchesFilter = statusFilter === "all" || b.status === statusFilter;
    const haystack = `${b.label} ${b.patientName ?? ""} ${b.patientEmrId ?? ""} ${b.diagnosis ?? ""}`.toLowerCase();
    const matchesSearch = haystack.includes(search.toLowerCase());
    return matchesFilter && matchesSearch;
  });

  const availableBeds = beds.filter((b) => b.status === "Available");

  const handleMarkAvailable = async (bed: DetailedBed) => {
    setBusyBedId(bed.id);
    setActionError(null);
    try {
      const updated = await updateBed(bed.id, { status: "Available" });
      setWard((prev) => ({
        ...prev,
        beds: prev.beds.map((b) => (b.id === updated.id ? updated : b)),
      }));
      router.refresh();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Failed to update bed status.");
    } finally {
      setBusyBedId(null);
    }
  };

  const handleDeleteBed = async (bed: DetailedBed) => {
    if (bed.status === "Occupied" || bed.patientEmrId) {
      alert("Cannot delete an occupied bed with an active patient admission.");
      return;
    }

    if (!confirm(`Are you sure you want to delete bed "${bed.label}"?`)) {
      return;
    }

    setBusyBedId(bed.id);
    setActionError(null);
    try {
      await deleteBed(bed.id);
      setWard((prev) => ({
        ...prev,
        bedCount: prev.bedCount - 1,
        beds: prev.beds.filter((b) => b.id !== bed.id),
      }));
      router.refresh();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Failed to delete bed.");
    } finally {
      setBusyBedId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Breadcrumb & Action bar */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2 text-sm text-ink-soft">
          <Link
            href="/dashboard/wards"
            className="flex items-center gap-1 font-medium text-ink hover:text-brand-600 transition-colors"
          >
            <svg viewBox="0 0 20 20" fill="currentColor" className="size-4">
              <path
                fillRule="evenodd"
                d="M17 10a.75.75 0 0 1-.75.75H5.612l4.158 3.96a.75.75 0 1 1-1.04 1.08l-5.5-5.25a.75.75 0 0 1 0-1.08l5.5-5.25a.75.75 0 1 1 1.04 1.08L5.612 9.25H16.25A.75.75 0 0 1 17 10Z"
                clipRule="evenodd"
              />
            </svg>
            All Wards
          </Link>
          <span className="text-line-input">/</span>
          <span className="font-semibold text-ink">{ward.name}</span>
          <span className="rounded bg-brand-50 px-1.5 py-0.5 font-mono text-xs font-semibold text-brand-700">
            {ward.code}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setIsEditWardOpen(true)}
            className={buttonClasses("secondary", "sm")}
          >
            Edit ward settings
          </button>
          <AddBedButton
            wardId={ward.id}
            wardCode={ward.code}
            wardDailyCharge={ward.dailyCharge}
            existingBeds={ward.beds}
          />
        </div>
      </div>

      {actionError && (
        <div className="rounded-xl border border-danger-200 bg-danger-50 p-4 text-[0.875rem] text-danger-700">
          {actionError}
        </div>
      )}

      {/* Ward Info Summary Panel */}
      <div className="grid grid-cols-1 gap-4 rounded-2xl border border-line bg-canvas p-5 shadow-sm sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <span className="text-xs font-medium uppercase tracking-wider text-ink-faint">
            Attached Department
          </span>
          <p className="mt-1 text-[0.9375rem] font-semibold text-ink">
            {ward.departmentName ?? "Not attached"}
          </p>
        </div>
        <div>
          <span className="text-xs font-medium uppercase tracking-wider text-ink-faint">
            Daily Bed Charge
          </span>
          <p className="mt-1 text-[0.9375rem] font-semibold tabular-nums text-ink">
            ₦{ward.dailyCharge.toLocaleString()} <span className="text-xs font-normal text-ink-faint">/ 24 hrs</span>
          </p>
        </div>
        <div>
          <span className="text-xs font-medium uppercase tracking-wider text-ink-faint">
            Bed Capacity & Occupancy
          </span>
          <p className="mt-1 text-[0.9375rem] font-semibold tabular-nums text-ink">
            {counts.Occupied} of {counts.all} occupied (
            {counts.all > 0 ? Math.round((counts.Occupied / counts.all) * 100) : 0}%)
          </p>
        </div>
        <div>
          <span className="text-xs font-medium uppercase tracking-wider text-ink-faint">
            Readiness
          </span>
          <p className="mt-1 text-[0.9375rem] font-semibold text-emerald-700">
            {counts.Available} available for admission
          </p>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-1.5">
          {(["all", "Available", "Occupied", "Cleaning", "Reserved"] as const).map((key) => {
            const isSelected = statusFilter === key;
            const count = counts[key];

            return (
              <button
                key={key}
                type="button"
                onClick={() => setStatusFilter(key)}
                className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
                  isSelected
                    ? "bg-ink text-canvas shadow-sm"
                    : "border border-line bg-canvas text-ink-soft hover:bg-canvas-alt hover:text-ink"
                }`}
              >
                <span>{key === "all" ? "All beds" : key}</span>
                <span
                  className={`rounded-full px-1.5 py-0.2 font-mono text-[0.6875rem] tabular-nums ${
                    isSelected ? "bg-canvas/20 text-canvas" : "bg-canvas-alt text-ink-faint"
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="relative min-w-[13rem]">
          <input
            type="text"
            placeholder="Search bed, patient or EMR..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-lg border border-line-input bg-canvas px-3 py-1.5 pl-8 text-xs text-ink placeholder:text-ink-faint focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/10"
          />
          <svg
            className="pointer-events-none absolute left-2.5 top-2 size-3.5 text-ink-faint"
            viewBox="0 0 20 20"
            fill="currentColor"
          >
            <path
              fillRule="evenodd"
              d="M9 3.5a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11ZM2 9a7 7 0 1 1 12.452 4.391l3.328 3.329a.75.75 0 1 1-1.06 1.06l-3.329-3.328A7 7 0 0 1 2 9Z"
              clipRule="evenodd"
            />
          </svg>
        </div>
      </div>

      {/* Beds Grid */}
      {filteredBeds.length === 0 ? (
        <Panel>
          <PanelHeader title="Ward Beds" />
          <EmptyState
            title="No beds found"
            description={
              beds.length === 0
                ? `No beds have been added to ${ward.name} yet. Click "Add bed" to configure your first bed.`
                : "No beds match the current filter or search criteria."
            }
            action={
              beds.length === 0 ? (
                <AddBedButton
                  wardId={ward.id}
                  wardCode={ward.code}
                  wardDailyCharge={ward.dailyCharge}
                  existingBeds={ward.beds}
                />
              ) : undefined
            }
          />
        </Panel>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {filteredBeds.map((bed) => {
            const config = STATUS_CONFIG[bed.status] ?? STATUS_CONFIG.Available;
            const isOccupied = bed.status === "Occupied";
            const isCleaning = bed.status === "Cleaning";
            const isAvailable = bed.status === "Available";
            const isBusy = busyBedId === bed.id;

            return (
              <div
                key={bed.id}
                className={`relative flex flex-col justify-between rounded-2xl border bg-canvas p-5 shadow-sm transition-all duration-200 ${config.cardBorder}`}
              >
                <div>
                  {/* Bed Header */}
                  <div className="flex min-w-0 items-start justify-between gap-3">
                    <div className="flex min-w-0 flex-1 items-center gap-2">
                      <div className="flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-canvas-alt px-1 font-mono text-xs font-bold text-ink">
                        {bed.label.replace(/^[^-]+-/, "")}
                      </div>
                      <div className="min-w-0">
                        <h3 className="break-words font-semibold leading-tight text-ink">{bed.label}</h3>
                        <p className="text-[0.75rem] text-ink-faint">
                          ₦{bed.dailyCharge.toLocaleString()} / day
                        </p>
                      </div>
                    </div>

                    <Badge className="shrink-0" tone={config.badgeTone}>
                      {bed.status}
                    </Badge>
                  </div>

                  {/* Bed Content based on state */}
                  <div className="mt-4">
                    {isOccupied ? (
                      /* Occupied Patient Card */
                      <div className="rounded-xl border border-purple-100 bg-purple-50/60 p-3.5 space-y-2.5">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <span className="text-[0.6875rem] font-semibold uppercase tracking-wider text-purple-700">
                              Patient Occupant
                            </span>
                            {/* Clickable Patient Link to /dashboard/patients/[emrId] */}
                            <Link
                              href={`/dashboard/patients/${encodeURIComponent(bed.patientEmrId ?? "")}`}
                              className="group flex items-center gap-1.5 text-[0.9375rem] font-semibold text-purple-950 hover:text-brand-600 transition-colors"
                              title="Click to view full patient EMR profile"
                            >
                              <span>{bed.patientName ?? "Unknown patient"}</span>
                              <svg
                                viewBox="0 0 20 20"
                                fill="currentColor"
                                className="size-3.5 text-purple-400 group-hover:text-brand-600 group-hover:translate-x-0.5 transition-all"
                              >
                                <path
                                  fillRule="evenodd"
                                  d="M4.25 5.5a.75.75 0 0 0-.75.75v8.5c0 .414.336.75.75.75h8.5a.75.75 0 0 0 .75-.75v-4a.75.75 0 0 1 1.5 0v4A2.25 2.25 0 0 1 12.75 17h-8.5A2.25 2.25 0 0 1 2 14.75v-8.5A2.25 2.25 0 0 1 4.25 4h4a.75.75 0 0 1 0 1.5h-4Z"
                                  clipRule="evenodd"
                                />
                                <path
                                  fillRule="evenodd"
                                  d="M6.194 12.753a.75.75 0 0 0 1.06.053L16.5 4.44v2.81a.75.75 0 0 0 1.5 0v-4.5a.75.75 0 0 0-.75-.75h-4.5a.75.75 0 0 0 0 1.5h2.553l-9.056 8.194a.75.75 0 0 0-.053 1.06Z"
                                  clipRule="evenodd"
                                />
                              </svg>
                            </Link>
                          </div>
                          <span className="font-mono text-xs font-semibold text-purple-700 bg-purple-100/80 px-2 py-0.5 rounded">
                            {bed.patientEmrId}
                          </span>
                        </div>

                        {bed.admittedAt && (
                          <div className="text-[0.75rem] text-purple-800">
                            Admitted: {formatDateTime(bed.admittedAt)}
                          </div>
                        )}

                        {bed.diagnosis && (
                          <div className="text-[0.75rem] text-purple-900">
                            <span className="font-medium">Diagnosis:</span> {bed.diagnosis}
                          </div>
                        )}

                        {bed.consultant && (
                          <div className="text-[0.75rem] text-purple-800">
                            <span className="font-medium">Doctor:</span> {bed.consultant}
                          </div>
                        )}
                      </div>
                    ) : isAvailable ? (
                      /* Available State Card */
                      <div className="rounded-xl border border-emerald-100 bg-emerald-50/50 p-3.5 text-center">
                        <div className="flex items-center justify-center gap-1.5 text-emerald-800">
                          <svg viewBox="0 0 20 20" fill="currentColor" className="size-4 text-emerald-600">
                            <path
                              fillRule="evenodd"
                              d="M10 18a8 8 0 1 0 0-16 8 8 0 0 0 0 16Zm3.857-9.809a.75.75 0 0 0-1.214-.882l-3.483 4.79-1.88-1.88a.75.75 0 1 0-1.06 1.061l2.5 2.5a.75.75 0 0 0 1.137-.089l4-5.5Z"
                              clipRule="evenodd"
                            />
                          </svg>
                          <span className="text-[0.8125rem] font-medium">Ready for Patient</span>
                        </div>
                        <p className="mt-1 text-[0.75rem] text-emerald-700">
                          Sanitised and configured for immediate admission.
                        </p>
                      </div>
                    ) : isCleaning ? (
                      /* Cleaning State Card */
                      <div className="rounded-xl border border-amber-100 bg-amber-50/50 p-3.5 text-center">
                        <div className="flex items-center justify-center gap-1.5 text-amber-800">
                          <svg viewBox="0 0 20 20" fill="currentColor" className="size-4 text-amber-600">
                            <path
                              fillRule="evenodd"
                              d="M15.312 11.424a5.5 5.5 0 0 1-9.201 2.466l-.312-.311h2.451a.75.75 0 0 0 0-1.5H4.5a.75.75 0 0 0-.75.75v3.75a.75.75 0 0 0 1.5 0v-2.199l.478.477a7 7 0 0 0 11.956-3.433.75.75 0 0 0-1.372-.4zM4.688 8.576a5.5 5.5 0 0 1 9.201-2.466l.312.311h-2.451a.75.75 0 0 0 0 1.5H15.5a.75.75 0 0 0 .75-.75V3.421a.75.75 0 0 0-1.5 0v2.199l-.478-.477A7 7 0 0 0 2.316 8.576a.75.75 0 0 0 1.372.4z"
                              clipRule="evenodd"
                            />
                          </svg>
                          <span className="text-[0.8125rem] font-medium">Cleaning in Progress</span>
                        </div>
                        <p className="mt-1 text-[0.75rem] text-amber-700">
                          Bed is being disinfected after previous discharge.
                        </p>
                      </div>
                    ) : (
                      /* Reserved State Card */
                      <div className="rounded-xl border border-sky-100 bg-sky-50/50 p-3.5 text-center">
                        <span className="text-[0.8125rem] font-medium text-sky-800">
                          Reserved Bed
                        </span>
                        <p className="mt-1 text-[0.75rem] text-sky-700">
                          Held for upcoming admission or planned transfer.
                        </p>
                      </div>
                    )}

                    {bed.notes && (
                      <p className="mt-2 text-[0.75rem] italic text-ink-soft">
                        Notes: {bed.notes}
                      </p>
                    )}
                  </div>
                </div>

                {/* Card Actions Footer */}
                <div className="mt-5 flex items-center justify-between border-t border-line/70 pt-3.5">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setEditingBed(bed)}
                      className="rounded px-2 py-1 text-xs font-medium text-ink-soft transition-colors hover:bg-canvas-alt hover:text-ink"
                    >
                      Edit
                    </button>
                    {!isOccupied && (
                      <button
                        type="button"
                        onClick={() => handleDeleteBed(bed)}
                        disabled={isBusy}
                        className="rounded px-2 py-1 text-xs font-medium text-danger-600 transition-colors hover:bg-danger-50 disabled:opacity-50"
                      >
                        Delete
                      </button>
                    )}
                  </div>

                  <div>
                    {isOccupied ? (
                      <button
                        type="button"
                        onClick={() => setDischargingBed(bed)}
                        className="inline-flex h-8 items-center justify-center rounded-lg bg-danger-600 px-3 text-xs font-medium text-white transition-colors hover:bg-danger-700"
                      >
                        Discharge patient
                      </button>
                    ) : isAvailable ? (
                      <button
                        type="button"
                        onClick={() => setAdmittingBed(bed)}
                        className="inline-flex h-8 items-center justify-center gap-1.5 rounded-lg bg-brand-600 px-3 text-xs font-medium text-white transition-colors hover:bg-brand-700"
                      >
                        <svg viewBox="0 0 20 20" fill="currentColor" className="size-3.5">
                          <path d="M10.75 4.75a.75.75 0 0 0-1.5 0v4.5h-4.5a.75.75 0 0 0 0 1.5h4.5v4.5a.75.75 0 0 0 1.5 0v-4.5h4.5a.75.75 0 0 0 0-1.5h-4.5v-4.5Z" />
                        </svg>
                        Admit patient
                      </button>
                    ) : isCleaning ? (
                      <button
                        type="button"
                        onClick={() => handleMarkAvailable(bed)}
                        disabled={isBusy}
                        className="inline-flex h-8 items-center justify-center rounded-lg border border-line-input bg-canvas px-3 text-xs font-medium text-ink transition-colors hover:bg-canvas-alt disabled:opacity-60"
                      >
                        {isBusy ? "Updating..." : "Mark available"}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleMarkAvailable(bed)}
                        disabled={isBusy}
                        className="inline-flex h-8 items-center justify-center rounded-lg border border-line-input bg-canvas px-3 text-xs font-medium text-ink transition-colors hover:bg-canvas-alt disabled:opacity-60"
                      >
                        Free reservation
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Edit Ward Modal */}
      {isEditWardOpen && (
        <WardModal
          open={isEditWardOpen}
          ward={ward}
          onClose={() => setIsEditWardOpen(false)}
          onSuccess={(updatedWard) => {
            setWard((prev) => ({
              ...prev,
              name: updatedWard.name,
              code: updatedWard.code,
              departmentId: updatedWard.departmentId,
              departmentName: updatedWard.departmentName,
              dailyCharge: updatedWard.dailyCharge,
              active: updatedWard.active,
            }));
          }}
        />
      )}

      {/* Edit Bed Modal */}
      {editingBed && (
        <BedModal
          open={Boolean(editingBed)}
          bed={editingBed}
          wardId={ward.id}
          wardCode={ward.code}
          wardDailyCharge={ward.dailyCharge}
          onClose={() => setEditingBed(null)}
          onSuccess={(updatedBed) => {
            setWard((prev) => ({
              ...prev,
              beds: prev.beds.map((b) => (b.id === updatedBed.id ? updatedBed : b)),
            }));
          }}
        />
      )}

      {/* Admit to Bed Modal */}
      {admittingBed && (
        <AdmitToBedModal
          open={Boolean(admittingBed)}
          bed={admittingBed}
          availableBeds={availableBeds}
          onClose={() => setAdmittingBed(null)}
          onSuccess={() => {
            router.refresh();
          }}
        />
      )}

      {/* Discharge Patient Modal */}
      {dischargingBed && (
        <DischargePatientModal
          open={Boolean(dischargingBed)}
          bed={dischargingBed}
          onClose={() => setDischargingBed(null)}
          onSuccess={() => {
            router.refresh();
          }}
        />
      )}
    </div>
  );
}
