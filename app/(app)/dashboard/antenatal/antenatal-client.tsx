"use client";

import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { StatusBadge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { PageHeader, MetaPair } from "@/components/dashboard/page-header";
import { PatientLink } from "@/components/dashboard/patient-cell";
import { DefinitionList, EmptyState, Panel, PanelHeader } from "@/components/ui/panel";
import {
  Activity,
  Alert,
  ArrowRight,
  Baby,
  Calendar,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronRight,
  Clock,
  Close,
  Plus,
  Search,
  User,
} from "@/components/ui/icons";
import { daysBetween, formatDate } from "@/lib/format";
import { apiFetch } from "@/lib/api";
import type { AntenatalEnrollment, AntenatalVisit } from "@/lib/types";
import type { PatientRef } from "@/lib/patients";

interface AntenatalClientProps {
  initialEnrollments: AntenatalEnrollment[];
}

export function AntenatalClient({ initialEnrollments }: AntenatalClientProps) {
  const [enrollments, setEnrollments] = useState<AntenatalEnrollment[]>(initialEnrollments);

  // Filters & Search
  const [searchQuery, setSearchQuery] = useState("");
  const [reasonFilter, setReasonFilter] = useState<"All" | "Routine" | "Complication">("All");
  const [trimesterFilter, setTrimesterFilter] = useState<string>("All");

  // Expanded visits accordion per patient
  const [expandedVisits, setExpandedVisits] = useState<Record<string, boolean>>({});

  // Modal & Toast states
  const [bookingModalOpen, setBookingModalOpen] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" } | null>(null);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 4000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  // Form states for New Antenatal Booking Modal
  const [patientQuery, setPatientQuery] = useState("");
  const [patientResults, setPatientResults] = useState<PatientRef[]>([]);
  const [selectedPatient, setSelectedPatient] = useState<{ emrId: string; name: string } | null>(null);
  const [isSearchingPatient, setIsSearchingPatient] = useState(false);

  const [bookingReason, setBookingReason] = useState<"Routine" | "Complication">("Routine");
  const [complicationNote, setComplicationNote] = useState("");
  const [obstetrician, setObstetrician] = useState("Dr. F. Lawal");
  const [lmp, setLmp] = useState("");
  const [lmpSource, setLmpSource] = useState<"Patient" | "Scan" | "Unknown">("Patient");
  const [edd, setEdd] = useState("");
  const [fatherName, setFatherName] = useState("");
  const [fatherPhone, setFatherPhone] = useState("");
  const [fatherBloodGroup, setFatherBloodGroup] = useState("");
  const [gravida, setGravida] = useState<number | undefined>(undefined);
  const [para, setPara] = useState<number | undefined>(undefined);
  const [miscarriages, setMiscarriages] = useState<number | undefined>(undefined);
  const [packagePlan, setPackagePlan] = useState("Standard ANC package");
  const [scheduleVisits, setScheduleVisits] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Auto-calculate EDD from LMP (LMP + 280 days / 40 weeks)
  useEffect(() => {
    if (lmp && lmp.length === 10) {
      try {
        const lmpDate = new Date(`${lmp}T00:00:00.000Z`);
        if (!isNaN(lmpDate.getTime())) {
          const calculatedEdd = new Date(lmpDate.getTime() + 280 * 86_400_000);
          setEdd(calculatedEdd.toISOString().slice(0, 10));
        }
      } catch {
        // ignore date parse error
      }
    }
  }, [lmp]);

  // Live Patient Search
  useEffect(() => {
    const q = patientQuery.trim();
    if (q.length < 2) {
      setPatientResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        setIsSearchingPatient(true);
        const hits = await apiFetch<PatientRef[]>(`/patients/search?q=${encodeURIComponent(q)}`);
        // Prefer female patients if known
        setPatientResults(hits);
      } catch {
        // Silent error
      } finally {
        setIsSearchingPatient(false);
      }
    }, 250);
    return () => clearTimeout(timer);
  }, [patientQuery]);

  const today = new Date().toISOString().slice(0, 10);

  // Stats calculation
  const totalEnrolled = enrollments.length;
  const complicationCount = enrollments.filter((e) => e.reason === "Complication").length;
  const routineCount = enrollments.filter((e) => e.reason === "Routine").length;

  const totalScheduledAppointments = useMemo(() => {
    return enrollments.reduce((sum, e) => sum + (e.visits?.length || 0), 0);
  }, [enrollments]);

  // Filtered list
  const filteredEnrollments = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return enrollments.filter((e) => {
      const matchesReason = reasonFilter === "All" || e.reason === reasonFilter;
      const haystack = [
        e.patientName,
        e.patientEmrId,
        e.obstetrician,
        e.fatherName,
        e.fatherPhone,
        e.reason,
        e.complicationNote ?? "",
        e.packagePlan ?? "",
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      const matchesSearch = !q || haystack.includes(q);

      // Trimester check
      let matchesTrimester = true;
      if (trimesterFilter !== "All" && e.lmp) {
        const gestationWeeks = Math.floor(daysBetween(e.lmp, today) / 7);
        if (trimesterFilter === "1st" && gestationWeeks >= 14) matchesTrimester = false;
        if (trimesterFilter === "2nd" && (gestationWeeks < 14 || gestationWeeks > 27))
          matchesTrimester = false;
        if (trimesterFilter === "3rd" && gestationWeeks < 28) matchesTrimester = false;
      }

      return matchesReason && matchesSearch && matchesTrimester;
    });
  }, [enrollments, searchQuery, reasonFilter, trimesterFilter, today]);

  function toggleVisits(emrId: string) {
    setExpandedVisits((prev) => ({
      ...prev,
      [emrId]: !prev[emrId],
    }));
  }

  async function handleCreateBooking(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedPatient && !patientQuery.trim()) {
      setToast({ message: "Please select a patient or enter an EMR ID.", type: "error" });
      return;
    }

    const patientTarget = selectedPatient ? selectedPatient.emrId : patientQuery.trim();
    setIsSubmitting(true);
    try {
      const created = await apiFetch<AntenatalEnrollment>("/antenatal", {
        method: "POST",
        body: {
          patient: patientTarget,
          reason: bookingReason,
          complicationNote: bookingReason === "Complication" ? complicationNote.trim() : undefined,
          obstetrician: obstetrician.trim(),
          lmp: lmp || undefined,
          lmpSource,
          edd: edd || undefined,
          fatherName: fatherName.trim() || "Not specified",
          fatherPhone: fatherPhone.trim() || "—",
          fatherBloodGroup: fatherBloodGroup || undefined,
          gravida,
          para,
          miscarriages,
          packagePlan,
          scheduleVisits,
        },
      });

      setEnrollments((prev) => [created, ...prev.filter((item) => item.patientEmrId !== created.patientEmrId)]);
      setExpandedVisits((prev) => ({ ...prev, [created.patientEmrId]: true }));
      setToast({
        message: `Enrolled ${created.patientName} in Antenatal Care with ${created.visits?.length || 0} scheduled visit appointments.`,
        type: "success",
      });
      setBookingModalOpen(false);

      // Reset form
      setSelectedPatient(null);
      setPatientQuery("");
      setBookingReason("Routine");
      setComplicationNote("");
      setLmp("");
      setEdd("");
      setFatherName("");
      setFatherPhone("");
      setFatherBloodGroup("");
      setGravida(undefined);
      setPara(undefined);
      setMiscarriages(undefined);
    } catch (err) {
      setToast({
        message: err instanceof Error ? err.message : "Failed to create antenatal booking.",
        type: "error",
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-[100rem] space-y-8 pb-16">
      {/* Toast Feedback */}
      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-50 flex items-center gap-3 rounded-lg border px-4 py-3 shadow-lg transition-all animate-in fade-in slide-in-from-bottom-2 ${
            toast.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-900"
              : "border-danger-200 bg-danger-50 text-danger-900"
          }`}
        >
          {toast.type === "success" ? (
            <Check className="size-5 text-emerald-600" />
          ) : (
            <Alert className="size-5 text-danger-600" />
          )}
          <span className="text-sm font-medium">{toast.message}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="ml-2 text-ink-faint hover:text-ink"
          >
            <Close className="size-4" />
          </button>
        </div>
      )}

      {/* Header */}
      <PageHeader
        eyebrow="Antenatal Care · Maternity Services"
        title="Antenatal bookings"
        description="Maternity care registration, gestational tracking, obstetric history and automated antenatal visit appointment scheduling till delivery."
        meta={
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
            <MetaPair label="Enrolled">{totalEnrolled}</MetaPair>
            <MetaPair label="Complications">
              <span className={complicationCount > 0 ? "font-semibold text-danger-700" : ""}>
                {complicationCount}
              </span>
            </MetaPair>
            <MetaPair label="Routine (Low risk)">{routineCount}</MetaPair>
            <MetaPair label="Total ANC Appointments">{totalScheduledAppointments}</MetaPair>
          </div>
        }
        actions={
          <div className="flex items-center gap-2">
            <Link
              href="/dashboard/appointments?tab=clinic"
              className={buttonClasses("secondary", "sm")}
            >
              <Calendar className="mr-1.5 size-4" />
              View All Appointments
            </Link>
            <button
              type="button"
              onClick={() => setBookingModalOpen(true)}
              className={buttonClasses("primary", "sm")}
            >
              <Plus className="mr-1.5 size-4" />
              New antenatal booking
            </button>
          </div>
        }
      />

      {/* KPI Metric Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-line bg-canvas p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-ink-soft">
              Active Pregnancies
            </span>
            <div className="rounded-lg bg-brand-50 p-2 text-brand-700">
              <Baby className="size-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold tracking-tight text-ink">{totalEnrolled}</span>
            <span className="text-xs text-ink-faint">mothers booked</span>
          </div>
          <p className="mt-1 text-xs text-ink-soft">Registered under hospital maternity care</p>
        </div>

        <div
          className={`rounded-xl border p-5 shadow-sm transition-colors ${
            complicationCount > 0
              ? "border-amber-300 bg-amber-50/40"
              : "border-line bg-canvas"
          }`}
        >
          <div className="flex items-center justify-between">
            <span
              className={`text-xs font-semibold uppercase tracking-wider ${
                complicationCount > 0 ? "text-amber-800" : "text-ink-soft"
              }`}
            >
              High-Risk / Complications
            </span>
            <div
              className={`rounded-lg p-2 ${
                complicationCount > 0 ? "bg-amber-100 text-amber-800" : "bg-canvas-alt text-ink-faint"
              }`}
            >
              <Alert className="size-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span
              className={`text-2xl font-bold tracking-tight ${
                complicationCount > 0 ? "text-amber-800" : "text-ink"
              }`}
            >
              {complicationCount}
            </span>
            <span className="text-xs text-ink-faint">specialist alert</span>
          </div>
          <p className="mt-1 text-xs text-ink-soft">Requires consultant obstetrician oversight</p>
        </div>

        <div className="rounded-xl border border-line bg-canvas p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-ink-soft">
              Scheduled ANC Visits
            </span>
            <div className="rounded-lg bg-brand-50 p-2 text-brand-700">
              <CalendarDays className="size-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold tracking-tight text-brand-700">
              {totalScheduledAppointments}
            </span>
            <span className="text-xs text-ink-faint">appointments till birth</span>
          </div>
          <p className="mt-1 text-xs text-ink-soft">Synced with hospital appointment calendar</p>
        </div>

        <div className="rounded-xl border border-line bg-canvas p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-ink-soft">
              Routine Low-Risk
            </span>
            <div className="rounded-lg bg-emerald-50 p-2 text-emerald-700">
              <Check className="size-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold tracking-tight text-emerald-700">{routineCount}</span>
            <span className="text-xs text-ink-faint">standard care</span>
          </div>
          <p className="mt-1 text-xs text-ink-soft">Midwifery &amp; routine antenatal checks</p>
        </div>
      </div>

      {/* Main Panel */}
      <Panel>
        <PanelHeader
          title={searchQuery || reasonFilter !== "All" ? "Filtered Bookings" : "All Antenatal Bookings"}
          count={filteredEnrollments.length}
          description="Obstetrician-managed maternal records with automated ANC appointment schedules."
          action={
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setReasonFilter("All")}
                className={`rounded-full border px-2.5 py-1 text-[0.6875rem] font-medium uppercase tracking-[0.08em] transition ${
                  reasonFilter === "All"
                    ? "border-brand-700 bg-brand-50 text-brand-700"
                    : "border-line bg-canvas text-ink-faint hover:border-brand-200"
                }`}
              >
                All
              </button>
              <button
                type="button"
                onClick={() => setReasonFilter("Routine")}
                className={`rounded-full border px-2.5 py-1 text-[0.6875rem] font-medium uppercase tracking-[0.08em] transition ${
                  reasonFilter === "Routine"
                    ? "border-emerald-600 bg-emerald-50 text-emerald-700 font-semibold"
                    : "border-line bg-canvas text-ink-faint hover:border-emerald-200"
                }`}
              >
                Routine
              </button>
              <button
                type="button"
                onClick={() => setReasonFilter("Complication")}
                className={`rounded-full border px-2.5 py-1 text-[0.6875rem] font-medium uppercase tracking-[0.08em] transition ${
                  reasonFilter === "Complication"
                    ? "border-rose-600 bg-rose-50 text-rose-700 font-semibold"
                    : "border-line bg-canvas text-ink-faint hover:border-rose-200"
                }`}
              >
                Complication
              </button>
            </div>
          }
        />

        {/* Filter and Search Bar */}
        <div className="flex flex-col gap-3 border-b border-line bg-canvas-alt/30 px-5 py-3.5 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-1 flex-wrap items-center gap-2.5">
            <div className="relative w-full max-w-sm">
              <Search className="absolute left-2.5 top-2.5 size-4 text-ink-faint" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search mother, EMR, obstetrician, father..."
                className="w-full rounded-md border border-line bg-canvas pl-8 pr-3 py-1.5 text-xs text-ink outline-none ring-0 focus:border-brand-500"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="absolute right-2 top-2 text-ink-faint hover:text-ink"
                >
                  <Close className="size-3.5" />
                </button>
              )}
            </div>

            <select
              value={trimesterFilter}
              onChange={(e) => setTrimesterFilter(e.target.value)}
              className="rounded-md border border-line bg-canvas px-2.5 py-1.5 text-xs text-ink outline-none"
            >
              <option value="All">All Trimesters</option>
              <option value="1st">1st Trimester (&lt; 14 weeks)</option>
              <option value="2nd">2nd Trimester (14 – 27 weeks)</option>
              <option value="3rd">3rd Trimester (28 – 40+ weeks)</option>
            </select>

            {(searchQuery || reasonFilter !== "All" || trimesterFilter !== "All") && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setReasonFilter("All");
                  setTrimesterFilter("All");
                }}
                className={buttonClasses("ghost", "sm")}
              >
                Reset filters
              </button>
            )}
          </div>

          <div className="text-xs text-ink-soft">
            Showing <strong className="text-ink">{filteredEnrollments.length}</strong> of {enrollments.length} mothers
          </div>
        </div>

        {/* Enrollments List */}
        {filteredEnrollments.length === 0 ? (
          <EmptyState
            title="No antenatal bookings match"
            description={
              searchQuery || reasonFilter !== "All" || trimesterFilter !== "All"
                ? "Try adjusting your search criteria or resetting the active filter."
                : "No antenatal enrollments are recorded for this hospital facility yet."
            }
            action={
              <button
                type="button"
                onClick={() => setBookingModalOpen(true)}
                className={buttonClasses("primary", "sm")}
              >
                <Plus className="mr-1.5 size-4" />
                Book first antenatal patient
              </button>
            }
          />
        ) : (
          <div className="divide-y divide-line">
            {filteredEnrollments.map((enrollment) => {
              const gestationAtBooking = enrollment.lmp
                ? Math.floor(daysBetween(enrollment.lmp, enrollment.bookedAt.slice(0, 10)) / 7)
                : null;
              const toEdd = daysBetween(today, enrollment.edd);
              const currentGestationWeeks = enrollment.lmp
                ? Math.floor(daysBetween(enrollment.lmp, today) / 7)
                : null;

              const isExpanded = expandedVisits[enrollment.patientEmrId] ?? true;
              const visitsList = enrollment.visits || [];

              return (
                <div key={enrollment.patientEmrId} className="p-6 transition-colors hover:bg-canvas-alt/20">
                  {/* Card Header */}
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <div className="flex flex-wrap items-center gap-2.5">
                        <h4 className="text-base font-bold text-ink">{enrollment.patientName}</h4>
                        <span className="font-mono text-xs text-brand-700 bg-brand-50 px-2 py-0.5 rounded border border-brand-200">
                          {enrollment.patientEmrId}
                        </span>
                        <StatusBadge
                          status={enrollment.reason === "Complication" ? "High risk" : "Low risk"}
                        >
                          {enrollment.reason}
                        </StatusBadge>
                        {currentGestationWeeks !== null && (
                          <span className="rounded-full bg-canvas-alt px-2.5 py-0.5 text-xs font-semibold text-ink-soft border border-line">
                            {currentGestationWeeks}w gestation
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-xs text-ink-soft">
                        Booked {formatDate(enrollment.bookedAt)} · Obstetrician:{" "}
                        <strong className="text-ink">{enrollment.obstetrician}</strong>
                        {enrollment.packagePlan && ` · Package: ${enrollment.packagePlan}`}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <Link
                        href={`/dashboard/appointments?tab=clinic`}
                        className={buttonClasses("secondary", "sm")}
                        title="View appointments schedule"
                      >
                        <Calendar className="mr-1 size-3.5" />
                        Appointments ({visitsList.length})
                      </Link>
                      <PatientLink
                        emrId={enrollment.patientEmrId}
                        name="Full Profile"
                        avatar={false}
                      />
                    </div>
                  </div>

                  {/* High Risk Complication Notice */}
                  {enrollment.complicationNote && (
                    <div className="mt-3 flex items-start gap-2 rounded-lg bg-amber-50 p-3 text-xs leading-5 text-amber-900 border border-amber-200">
                      <Alert className="mt-0.5 size-4 shrink-0 text-amber-700" />
                      <div>
                        <strong className="font-semibold">Clinical Complication Note:</strong>{" "}
                        {enrollment.complicationNote}
                      </div>
                    </div>
                  )}

                  {/* Clinical Definition Grid */}
                  <div className="mt-4 rounded-lg border border-line bg-canvas p-4">
                    <DefinitionList
                      columns={3}
                      items={[
                        {
                          label: "Last Menstrual Period (LMP)",
                          value: enrollment.lmp ? formatDate(enrollment.lmp) : "Not recorded",
                        },
                        { label: "LMP Source", value: enrollment.lmpSource },
                        {
                          label: "Expected Delivery Date (EDD)",
                          value: (
                            <span className="font-semibold text-ink">
                              {formatDate(enrollment.edd)}
                            </span>
                          ),
                        },
                        {
                          label: "Gestation at Booking",
                          value: gestationAtBooking === null ? "—" : `${gestationAtBooking} weeks`,
                        },
                        {
                          label: "Current Gestational Age",
                          value:
                            currentGestationWeeks === null ? (
                              "—"
                            ) : (
                              <span className="font-semibold text-brand-700">
                                {currentGestationWeeks} weeks
                              </span>
                            ),
                        },
                        {
                          label: "Time to Delivery",
                          value:
                            toEdd > 0
                              ? `${toEdd} days remaining`
                              : toEdd === 0
                              ? "Due today!"
                              : `${Math.abs(toEdd)} days post-term`,
                        },
                        { label: "Gravida (Total)", value: enrollment.gravida ?? "—" },
                        { label: "Para (Births)", value: enrollment.para ?? "—" },
                        { label: "Miscarriages", value: enrollment.miscarriages ?? "—" },
                        { label: "Father / Partner", value: enrollment.fatherName },
                        { label: "Father's Phone", value: enrollment.fatherPhone },
                        {
                          label: "Father's Blood Group",
                          value: enrollment.fatherBloodGroup ? (
                            <span className="font-mono font-semibold text-ink">
                              {enrollment.fatherBloodGroup}
                            </span>
                          ) : (
                            "—"
                          ),
                        },
                      ]}
                    />
                  </div>

                  {/* Scheduled Visits Schedule (Milestone appointments till birth) */}
                  <div className="mt-4 rounded-lg border border-line bg-canvas">
                    <button
                      type="button"
                      onClick={() => toggleVisits(enrollment.patientEmrId)}
                      className="flex w-full items-center justify-between px-4 py-3 text-left hover:bg-canvas-alt/50 transition-colors"
                    >
                      <div className="flex items-center gap-2">
                        <CalendarDays className="size-4 text-brand-600" />
                        <span className="text-xs font-bold uppercase tracking-wider text-ink">
                          Scheduled Antenatal Appointments Till Birth
                        </span>
                        <span className="rounded-full bg-brand-100 px-2 py-0.5 font-mono text-[0.6875rem] font-bold text-brand-800">
                          {visitsList.length} visits
                        </span>
                      </div>
                      <div className="flex items-center gap-1 text-xs text-ink-soft">
                        <span>{isExpanded ? "Hide schedule" : "Show schedule"}</span>
                        {isExpanded ? (
                          <ChevronDown className="size-4" />
                        ) : (
                          <ChevronRight className="size-4" />
                        )}
                      </div>
                    </button>

                    {isExpanded && (
                      <div className="border-t border-line px-4 py-3">
                        {visitsList.length === 0 ? (
                          <div className="py-4 text-center text-xs text-ink-soft">
                            No milestone visits recorded. When booking an antenatal mother, keep &quot;Schedule all recommended ANC milestone appointments&quot; checked.
                          </div>
                        ) : (
                          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                            {visitsList.map((visit) => {
                              const isPast = daysBetween(today, visit.scheduledDate) < 0;
                              return (
                                <div
                                  key={visit.appointmentId || `${visit.week}-${visit.visitNumber}`}
                                  className={`rounded-lg border p-3 transition-all ${
                                    isPast
                                      ? "border-line bg-canvas-alt/40"
                                      : "border-brand-200 bg-brand-50/30 hover:border-brand-300"
                                  }`}
                                >
                                  <div className="flex items-center justify-between">
                                    <span className="inline-flex size-6 items-center justify-center rounded bg-brand-600 font-mono text-[0.6875rem] font-bold text-canvas">
                                      {visit.week}w
                                    </span>
                                    <span className="font-mono text-[0.6875rem] font-semibold text-brand-700">
                                      {visit.appointmentId}
                                    </span>
                                  </div>
                                  <div className="mt-2">
                                    <p className="text-xs font-semibold text-ink line-clamp-1">
                                      {visit.title}
                                    </p>
                                    <p className="mt-0.5 text-[0.6875rem] leading-4 text-ink-soft line-clamp-2">
                                      {visit.description}
                                    </p>
                                  </div>
                                  <div className="mt-2.5 flex items-center justify-between border-t border-line/60 pt-2 text-[0.6875rem]">
                                    <span className="font-mono font-medium text-ink">
                                      {formatDate(visit.scheduledDate)}
                                    </span>
                                    <span
                                      className={`rounded px-1.5 py-0.5 font-medium ${
                                        isPast
                                          ? "bg-canvas-alt text-ink-faint"
                                          : "bg-emerald-100 text-emerald-800 font-semibold"
                                      }`}
                                    >
                                      {isPast ? "Past Visit" : "Confirmed"}
                                    </span>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Panel>

      {/* ------------------------------------------------------------- MODAL: New Antenatal Booking */}
      {bookingModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 backdrop-blur-[2px] p-4">
          <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-xl border border-line bg-canvas shadow-2xl animate-in fade-in zoom-in-95">
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-line bg-canvas px-6 py-4">
              <div>
                <h3 className="text-base font-semibold text-ink flex items-center gap-2">
                  <Baby className="size-5 text-brand-600" />
                  New Antenatal Booking
                </h3>
                <p className="text-xs text-ink-soft">
                  Register expectant mother &amp; automatically generate all ANC visit appointments till birth.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setBookingModalOpen(false)}
                className="rounded-lg p-1 text-ink-faint hover:bg-canvas-alt hover:text-ink"
              >
                <Close className="size-5" />
              </button>
            </div>

            <form onSubmit={handleCreateBooking} className="space-y-5 px-6 py-5">
              {/* Patient Selector */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-ink-soft mb-1.5">
                  Expectant Mother (Patient) <span className="text-danger-600">*</span>
                </label>
                {selectedPatient ? (
                  <div className="flex items-center justify-between rounded-lg border border-brand-200 bg-brand-50/50 px-3.5 py-2.5">
                    <div className="flex items-center gap-2.5">
                      <div className="flex size-8 items-center justify-center rounded-full bg-brand-600 text-canvas text-xs font-bold">
                        {selectedPatient.name.charAt(0)}
                      </div>
                      <div>
                        <div className="text-sm font-semibold text-ink">{selectedPatient.name}</div>
                        <div className="font-mono text-xs text-brand-700">{selectedPatient.emrId}</div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedPatient(null)}
                      className="text-xs font-medium text-ink-soft hover:text-danger-600"
                    >
                      Change Patient
                    </button>
                  </div>
                ) : (
                  <div className="relative">
                    <div className="relative">
                      <Search className="absolute left-3 top-2.5 size-4 text-ink-faint" />
                      <input
                        type="text"
                        value={patientQuery}
                        onChange={(e) => setPatientQuery(e.target.value)}
                        placeholder="Search patient name or EMR ID (e.g. EMR/16/05/0001)..."
                        className="w-full rounded-md border border-line bg-canvas pl-9 pr-3 py-2 text-sm text-ink outline-none ring-0 focus:border-brand-500"
                      />
                    </div>

                    {isSearchingPatient && (
                      <div className="mt-1 text-xs text-ink-faint">Searching hospital patients...</div>
                    )}

                    {patientResults.length > 0 && (
                      <div className="absolute z-20 mt-1 max-h-48 w-full overflow-y-auto rounded-lg border border-line bg-canvas shadow-lg">
                        {patientResults.map((p) => (
                          <button
                            key={p.emrId}
                            type="button"
                            onClick={() => {
                              setSelectedPatient({ emrId: p.emrId, name: p.name });
                              setPatientResults([]);
                              setPatientQuery("");
                            }}
                            className="flex w-full items-center justify-between border-b border-line/60 px-3.5 py-2 text-left hover:bg-canvas-alt transition-colors"
                          >
                            <div>
                              <div className="text-xs font-semibold text-ink">{p.name}</div>
                              <div className="font-mono text-[0.6875rem] text-ink-soft">{p.emrId}</div>
                            </div>
                            <span className="text-[0.6875rem] text-ink-faint">
                              {p.sex}, {p.age}y
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Booking Reason & Risk Assessment */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-ink-soft mb-1.5">
                    Booking Category / Risk Level <span className="text-danger-600">*</span>
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setBookingReason("Routine")}
                      className={`rounded-lg border p-2.5 text-center text-xs font-semibold transition-all ${
                        bookingReason === "Routine"
                          ? "border-emerald-600 bg-emerald-50 text-emerald-900 ring-1 ring-emerald-600"
                          : "border-line bg-canvas text-ink-soft hover:bg-canvas-alt"
                      }`}
                    >
                      Routine (Low Risk)
                    </button>
                    <button
                      type="button"
                      onClick={() => setBookingReason("Complication")}
                      className={`rounded-lg border p-2.5 text-center text-xs font-semibold transition-all ${
                        bookingReason === "Complication"
                          ? "border-rose-600 bg-rose-50 text-rose-900 ring-1 ring-rose-600"
                          : "border-line bg-canvas text-ink-soft hover:bg-canvas-alt"
                      }`}
                    >
                      Complication (High Risk)
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-ink-soft mb-1.5">
                    Consultant Obstetrician <span className="text-danger-600">*</span>
                  </label>
                  <input
                    type="text"
                    value={obstetrician}
                    onChange={(e) => setObstetrician(e.target.value)}
                    required
                    placeholder="e.g. Dr. F. Lawal"
                    className="w-full rounded-md border border-line bg-canvas px-3 py-2 text-sm text-ink outline-none"
                  />
                </div>
              </div>

              {/* Complication Note if High Risk */}
              {bookingReason === "Complication" && (
                <div className="rounded-lg border border-rose-200 bg-rose-50/40 p-3.5">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-rose-900 mb-1.5">
                    Complication &amp; High-Risk Factors <span className="text-danger-600">*</span>
                  </label>
                  <textarea
                    rows={2}
                    value={complicationNote}
                    onChange={(e) => setComplicationNote(e.target.value)}
                    required
                    placeholder="e.g. Previous C-section, Gestational hypertension, Twin gestation, Placenta previa standby, Rhesus negative..."
                    className="w-full rounded-md border border-rose-300 bg-canvas px-3 py-2 text-xs text-ink outline-none"
                  />
                </div>
              )}

              {/* LMP, Source, EDD Calculation */}
              <div className="rounded-lg border border-line bg-canvas-alt/30 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-ink">
                    Gestation &amp; Due Date Dates
                  </span>
                  <span className="text-[0.6875rem] text-ink-faint">
                    EDD automatically computed using Naegele&apos;s rule (LMP + 280 days)
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div>
                    <label className="block text-xs font-semibold text-ink mb-1">
                      Last Menstrual Period (LMP)
                    </label>
                    <input
                      type="date"
                      value={lmp}
                      onChange={(e) => setLmp(e.target.value)}
                      className="w-full rounded-md border border-line bg-canvas px-3 py-1.5 text-xs text-ink outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-ink mb-1">
                      LMP Confidence Source
                    </label>
                    <select
                      value={lmpSource}
                      onChange={(e) => setLmpSource(e.target.value as any)}
                      className="w-full rounded-md border border-line bg-canvas px-3 py-1.5 text-xs text-ink outline-none"
                    >
                      <option value="Patient">Patient Recall</option>
                      <option value="Scan">Early Ultrasound Dating Scan</option>
                      <option value="Unknown">Unknown / Uncertain</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-ink mb-1">
                      Expected Delivery Date (EDD) <span className="text-danger-600">*</span>
                    </label>
                    <input
                      type="date"
                      value={edd}
                      onChange={(e) => setEdd(e.target.value)}
                      required
                      className="w-full rounded-md border border-brand-300 bg-canvas px-3 py-1.5 text-xs font-semibold text-ink outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Obstetric History */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-ink-soft mb-1.5">
                  Obstetric History
                </label>
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <span className="block text-[0.6875rem] text-ink-faint mb-1">Gravida (Total)</span>
                    <input
                      type="number"
                      min={0}
                      max={20}
                      value={gravida ?? ""}
                      onChange={(e) =>
                        setGravida(e.target.value ? parseInt(e.target.value) : undefined)
                      }
                      placeholder="e.g. 2"
                      className="w-full rounded-md border border-line bg-canvas px-3 py-1.5 text-xs text-ink outline-none"
                    />
                  </div>
                  <div>
                    <span className="block text-[0.6875rem] text-ink-faint mb-1">Para (Viable Births)</span>
                    <input
                      type="number"
                      min={0}
                      max={20}
                      value={para ?? ""}
                      onChange={(e) =>
                        setPara(e.target.value ? parseInt(e.target.value) : undefined)
                      }
                      placeholder="e.g. 1"
                      className="w-full rounded-md border border-line bg-canvas px-3 py-1.5 text-xs text-ink outline-none"
                    />
                  </div>
                  <div>
                    <span className="block text-[0.6875rem] text-ink-faint mb-1">Miscarriages</span>
                    <input
                      type="number"
                      min={0}
                      max={20}
                      value={miscarriages ?? ""}
                      onChange={(e) =>
                        setMiscarriages(e.target.value ? parseInt(e.target.value) : undefined)
                      }
                      placeholder="e.g. 0"
                      className="w-full rounded-md border border-line bg-canvas px-3 py-1.5 text-xs text-ink outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Partner / Father Details */}
              <div className="rounded-lg border border-line bg-canvas p-4 space-y-3">
                <span className="block text-xs font-bold uppercase tracking-wider text-ink">
                  Partner / Father Details
                </span>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div>
                    <label className="block text-xs font-semibold text-ink mb-1">Father&apos;s Name</label>
                    <input
                      type="text"
                      value={fatherName}
                      onChange={(e) => setFatherName(e.target.value)}
                      placeholder="Full name"
                      className="w-full rounded-md border border-line bg-canvas px-3 py-1.5 text-xs text-ink outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-ink mb-1">Father&apos;s Phone</label>
                    <input
                      type="tel"
                      value={fatherPhone}
                      onChange={(e) => setFatherPhone(e.target.value)}
                      placeholder="+234 800 000 0000"
                      className="w-full rounded-md border border-line bg-canvas px-3 py-1.5 text-xs text-ink outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-ink mb-1">
                      Father&apos;s Blood Group (Rh check)
                    </label>
                    <select
                      value={fatherBloodGroup}
                      onChange={(e) => setFatherBloodGroup(e.target.value)}
                      className="w-full rounded-md border border-line bg-canvas px-3 py-1.5 text-xs text-ink outline-none"
                    >
                      <option value="">Unknown / Pending</option>
                      <option value="O+">O Rh-Positive (O+)</option>
                      <option value="O-">O Rh-Negative (O-)</option>
                      <option value="A+">A Rh-Positive (A+)</option>
                      <option value="A-">A Rh-Negative (A-)</option>
                      <option value="B+">B Rh-Positive (B+)</option>
                      <option value="B-">B Rh-Negative (B-)</option>
                      <option value="AB+">AB Rh-Positive (AB+)</option>
                      <option value="AB-">AB Rh-Negative (AB-)</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Maternity Package */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-ink-soft mb-1.5">
                  Antenatal &amp; Maternity Care Package
                </label>
                <select
                  value={packagePlan}
                  onChange={(e) => setPackagePlan(e.target.value)}
                  className="w-full rounded-md border border-line bg-canvas px-3 py-2 text-xs text-ink outline-none"
                >
                  <option value="Standard ANC package">Standard ANC package (WHO 8-contact model)</option>
                  <option value="Comprehensive Maternity Plan">Comprehensive Maternity Plan (ANC + Delivery)</option>
                  <option value="High-Risk Antenatal Care">High-Risk Antenatal Care (Consultant-led)</option>
                  <option value="Private Delivery Suite">Private Delivery Suite Package</option>
                </select>
              </div>

              {/* Automated ANC Schedule Checkbox */}
              <div className="rounded-lg border border-brand-200 bg-brand-50/50 p-4">
                <label className="flex items-start gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={scheduleVisits}
                    onChange={(e) => setScheduleVisits(e.target.checked)}
                    className="mt-0.5 rounded border-line text-brand-600 focus:ring-brand-500"
                  />
                  <div>
                    <span className="text-xs font-bold text-brand-900 block">
                      Automatically schedule all recommended ANC milestone appointments until delivery
                    </span>
                    <span className="mt-1 text-[0.6875rem] leading-4 text-brand-700 block">
                      Logs 8 clinical appointments across key gestation milestones (12w, 20w, 26w, 30w, 34w, 36w, 38w, and 40w EDD delivery standby) directly into the hospital Appointments system and on the mother&apos;s maternity chart.
                    </span>
                  </div>
                </label>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-end gap-2 border-t border-line pt-4">
                <button
                  type="button"
                  onClick={() => setBookingModalOpen(false)}
                  className={buttonClasses("secondary", "sm")}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className={buttonClasses("primary", "sm")}
                >
                  {isSubmitting ? "Enrolling..." : "Enroll & Generate Schedule"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
