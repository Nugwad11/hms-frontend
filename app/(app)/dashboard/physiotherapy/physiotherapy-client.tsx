"use client";

import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { buttonClasses } from "@/components/ui/button";
import { PageHeader, MetaPair } from "@/components/dashboard/page-header";
import { PatientLink } from "@/components/dashboard/patient-cell";
import { EmptyState, Panel, PanelHeader, Td, Th } from "@/components/ui/panel";
import { Meter } from "@/components/dashboard/queue";
import {
  Activity,
  Alert,
  ArrowRight,
  Calendar,
  Check,
  Clock,
  Close,
  ListChecks,
  Plus,
  Search,
  Sparkle,
  Stethoscope,
} from "@/components/ui/icons";
import { daysBetween, formatDate, formatDateTime } from "@/lib/format";
import { apiFetch } from "@/lib/api";
import type { PhysiotherapySession } from "@/lib/types";
import type { PatientRef } from "@/lib/patients";

interface PhysiotherapyClientProps {
  initialSessions: PhysiotherapySession[];
}

export function PhysiotherapyClient({ initialSessions }: PhysiotherapyClientProps) {
  const [sessions, setSessions] = useState<PhysiotherapySession[]>(initialSessions);

  // Filters & Search
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState<"all" | "active" | "upcoming" | "completed">("all");

  // Modals
  const [registerModalOpen, setRegisterModalOpen] = useState(false);
  const [recordSessionModal, setRecordSessionModal] = useState<PhysiotherapySession | null>(null);
  const [addSessionsModal, setAddSessionsModal] = useState<PhysiotherapySession | null>(null);
  const [deletingSessionId, setDeletingSessionId] = useState<string | null>(null);

  // Toast feedback
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" } | null>(null);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 4000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  // Form states for New Registration
  const [patientQuery, setPatientQuery] = useState("");
  const [patientResults, setPatientResults] = useState<PatientRef[]>([]);
  const [selectedPatient, setSelectedPatient] = useState<{ emrId: string; name: string } | null>(null);
  const [isSearchingPatient, setIsSearchingPatient] = useState(false);
  const [sessionsCount, setSessionsCount] = useState(5);
  const [bookedAt, setBookedAt] = useState(() => new Date().toISOString().slice(0, 16));
  const [notes, setNotes] = useState("");
  const [isSubmittingRegister, setIsSubmittingRegister] = useState(false);

  // Form states for Recording a Session Attendance
  const [attendanceNote, setAttendanceNote] = useState("");
  const [isSubmittingAttendance, setIsSubmittingAttendance] = useState(false);

  // Form states for Adding Sessions
  const [topUpCount, setTopUpCount] = useState(3);
  const [isSubmittingTopUp, setIsSubmittingTopUp] = useState(false);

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
  const todayStart = new Date(`${today}T00:00:00.000Z`).getTime();

  // Metrics
  const totalRegistrations = sessions.length;
  const activePlans = sessions.filter((s) => s.sessionsAvailable > 0);
  const completedPlans = sessions.filter((s) => s.sessionsAvailable === 0);
  const upcomingSessions = sessions.filter((s) => new Date(s.bookedAt).getTime() >= todayStart);
  const totalAvailableSessions = sessions.reduce((sum, s) => sum + s.sessionsAvailable, 0);

  // Filtered List
  const filteredSessions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return sessions.filter((s) => {
      // Tab filter
      if (activeTab === "active" && s.sessionsAvailable === 0) return false;
      if (activeTab === "completed" && s.sessionsAvailable > 0) return false;
      if (activeTab === "upcoming" && new Date(s.bookedAt).getTime() < todayStart) return false;

      // Text search
      const haystack = [s.id, s.patientName, s.patientEmrId, s.notes ?? "", s.outcome ?? ""]
        .join(" ")
        .toLowerCase();
      return !q || haystack.includes(q);
    });
  }, [sessions, activeTab, searchQuery, todayStart]);

  // Handler: Create Registration
  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedPatient && !patientQuery.trim()) {
      setToast({ message: "Please select a patient or enter an EMR ID.", type: "error" });
      return;
    }

    const patientTarget = selectedPatient ? selectedPatient.emrId : patientQuery.trim();
    setIsSubmittingRegister(true);
    try {
      const created = await apiFetch<PhysiotherapySession>("/physiotherapy", {
        method: "POST",
        body: {
          patient: patientTarget,
          sessionsAvailable: sessionsCount,
          bookedAt: bookedAt ? new Date(bookedAt).toISOString() : new Date().toISOString(),
          notes: notes.trim() || undefined,
        },
      });

      setSessions((prev) => [created, ...prev]);
      setToast({
        message: `Registered ${created.patientName} for ${created.sessionsAvailable} physiotherapy sessions (${created.id}).`,
        type: "success",
      });
      setRegisterModalOpen(false);

      // Reset form
      setSelectedPatient(null);
      setPatientQuery("");
      setSessionsCount(5);
      setNotes("");
    } catch (err) {
      setToast({
        message: err instanceof Error ? err.message : "Failed to register physiotherapy session.",
        type: "error",
      });
    } finally {
      setIsSubmittingRegister(false);
    }
  }

  // Handler: Record Attendance (Deduct 1 session)
  async function handleRecordAttendance(e: React.FormEvent) {
    e.preventDefault();
    if (!recordSessionModal) return;

    setIsSubmittingAttendance(true);
    try {
      const updated = await apiFetch<PhysiotherapySession>(`/physiotherapy/${recordSessionModal.id}`, {
        method: "PATCH",
        body: {
          deductSession: true,
          sessionNote: attendanceNote.trim() || undefined,
        },
      });

      setSessions((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
      setToast({
        message: `Session recorded for ${updated.patientName}. ${updated.sessionsAvailable} sessions remain.`,
        type: "success",
      });
      setRecordSessionModal(null);
      setAttendanceNote("");
    } catch (err) {
      setToast({
        message: err instanceof Error ? err.message : "Failed to record session.",
        type: "error",
      });
    } finally {
      setIsSubmittingAttendance(false);
    }
  }

  // Handler: Add Sessions (Top-Up)
  async function handleTopUp(e: React.FormEvent) {
    e.preventDefault();
    if (!addSessionsModal) return;

    setIsSubmittingTopUp(true);
    try {
      const updated = await apiFetch<PhysiotherapySession>(`/physiotherapy/${addSessionsModal.id}`, {
        method: "PATCH",
        body: {
          addSessions: topUpCount,
        },
      });

      setSessions((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
      setToast({
        message: `Added ${topUpCount} sessions to ${updated.patientName}'s plan (total: ${updated.sessionsAvailable}).`,
        type: "success",
      });
      setAddSessionsModal(null);
    } catch (err) {
      setToast({
        message: err instanceof Error ? err.message : "Failed to add sessions.",
        type: "error",
      });
    } finally {
      setIsSubmittingTopUp(false);
    }
  }

  // Handler: Discharge Patient (Home Programme)
  async function handleDischarge(session: PhysiotherapySession) {
    try {
      const updated = await apiFetch<PhysiotherapySession>(`/physiotherapy/${session.id}`, {
        method: "PATCH",
        body: {
          discharge: true,
        },
      });

      setSessions((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
      setToast({
        message: `${session.patientName} discharged with home exercise programme.`,
        type: "success",
      });
    } catch (err) {
      setToast({ message: "Failed to discharge patient.", type: "error" });
    }
  }

  // Handler: Delete Registration
  async function handleDelete(id: string) {
    try {
      await apiFetch<void>(`/physiotherapy/${id}`, { method: "DELETE" });
      setSessions((prev) => prev.filter((s) => s.id !== id));
      setToast({ message: "Physiotherapy registration deleted.", type: "success" });
      setDeletingSessionId(null);
    } catch (err) {
      setToast({ message: "Failed to delete registration.", type: "error" });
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
        eyebrow="Physiotherapy · Rehabilitation"
        title="Physiotherapy sessions"
        description="Registrations track the rehabilitation sessions remaining on each patient's plan. A count of zero indicates completion and discharge with a home programme."
        meta={
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
            <MetaPair label="Registrations">{totalRegistrations}</MetaPair>
            <MetaPair label="Active Plans">{activePlans.length}</MetaPair>
            <MetaPair label="Available Sessions">{totalAvailableSessions}</MetaPair>
            <MetaPair label="Discharged / Completed">{completedPlans.length}</MetaPair>
          </div>
        }
        actions={
          <button
            type="button"
            onClick={() => setRegisterModalOpen(true)}
            className={buttonClasses("primary", "sm")}
          >
            <Plus className="mr-1.5 size-4" />
            New physiotherapy registration
          </button>
        }
      />

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-line bg-canvas p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-ink-soft">
              Active Plans
            </span>
            <div className="rounded-lg bg-brand-50 p-2 text-brand-700">
              <Activity className="size-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold tracking-tight text-ink">{activePlans.length}</span>
            <span className="text-xs text-ink-faint">patients undergoing rehab</span>
          </div>
          <p className="mt-1 text-xs text-ink-soft">With available sessions remaining</p>
        </div>

        <div className="rounded-xl border border-line bg-canvas p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-ink-soft">
              Available Sessions Pool
            </span>
            <div className="rounded-lg bg-emerald-50 p-2 text-emerald-700">
              <ListChecks className="size-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold tracking-tight text-emerald-700">
              {totalAvailableSessions}
            </span>
            <span className="text-xs text-ink-faint">sessions unspent</span>
          </div>
          <p className="mt-1 text-xs text-ink-soft">Across all active treatment packages</p>
        </div>

        <div className="rounded-xl border border-line bg-canvas p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-ink-soft">
              Upcoming Scheduled
            </span>
            <div className="rounded-lg bg-blue-50 p-2 text-blue-700">
              <Calendar className="size-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold tracking-tight text-ink">{upcomingSessions.length}</span>
            <span className="text-xs text-ink-faint">booked today or future</span>
          </div>
          <p className="mt-1 text-xs text-ink-soft">Scheduled for active clinical delivery</p>
        </div>

        <div className="rounded-xl border border-line bg-canvas p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-ink-soft">
              Completed / Discharged
            </span>
            <div className="rounded-lg bg-canvas-alt p-2 text-ink-soft">
              <Check className="size-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold tracking-tight text-ink">{completedPlans.length}</span>
            <span className="text-xs text-ink-faint">completed cycles</span>
          </div>
          <p className="mt-1 text-xs text-ink-soft">Discharged with home programme</p>
        </div>
      </div>

      {/* Main Table Panel */}
      <Panel>
        <PanelHeader
          title="Physiotherapy Patient Worklist"
          count={filteredSessions.length}
          description="Manage active rehabilitation packages, record attendance, top up sessions, or discharge."
          action={
            <div className="inline-flex rounded-lg border border-line bg-canvas p-0.5 text-xs">
              {[
                { id: "all", label: "All Registrations" },
                { id: "active", label: `Active (${activePlans.length})` },
                { id: "upcoming", label: `Upcoming (${upcomingSessions.length})` },
                { id: "completed", label: `Completed (${completedPlans.length})` },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`rounded-md px-3 py-1 font-medium transition-colors ${
                    activeTab === tab.id
                      ? "bg-ink text-canvas font-semibold shadow-sm"
                      : "text-ink-soft hover:bg-canvas-alt"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          }
        />

        {/* Filter and Search Bar */}
        <div className="flex flex-col gap-3 border-b border-line bg-canvas-alt/30 px-5 py-3.5 md:flex-row md:items-center md:justify-between">
          <div className="relative w-full max-w-sm">
            <Search className="absolute left-2.5 top-2.5 size-4 text-ink-faint" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search patient, EMR, PT ID, notes..."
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

          <div className="text-xs text-ink-soft">
            Showing <strong className="text-ink">{filteredSessions.length}</strong> of {sessions.length} registrations
          </div>
        </div>

        {/* Table Content */}
        {filteredSessions.length === 0 ? (
          <EmptyState
            title="No physiotherapy registrations found"
            description={
              searchQuery || activeTab !== "all"
                ? "Try adjusting your query or resetting the filter."
                : "No physiotherapy registrations recorded yet."
            }
            action={
              <button
                type="button"
                onClick={() => setRegisterModalOpen(true)}
                className={buttonClasses("primary", "sm")}
              >
                <Plus className="mr-1.5 size-4" />
                Register first patient
              </button>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[58rem] border-collapse text-left text-[0.8125rem]">
              <thead>
                <tr>
                  <Th>Registration ID</Th>
                  <Th>Patient &amp; EMR ID</Th>
                  <Th>Booked Date</Th>
                  <Th className="min-w-[11rem]">Sessions Remaining</Th>
                  <Th>Clinical Notes &amp; Plan</Th>
                  <Th>Status</Th>
                  <Th className="text-right">Actions</Th>
                </tr>
              </thead>
              <tbody>
                {filteredSessions.map((session) => {
                  const isDischarged = session.sessionsAvailable === 0;
                  const isUpcoming = new Date(session.bookedAt).getTime() >= todayStart;

                  return (
                    <tr
                      key={session.id}
                      className={`transition-colors hover:bg-canvas-alt/60 ${
                        isDischarged ? "opacity-75" : ""
                      }`}
                    >
                      <Td className="whitespace-nowrap font-mono font-bold text-ink">
                        {session.id}
                      </Td>
                      <Td>
                        <PatientLink emrId={session.patientEmrId} name={session.patientName} />
                      </Td>
                      <Td className="whitespace-nowrap font-mono text-xs text-ink-soft">
                        {formatDateTime(session.bookedAt)}
                      </Td>
                      <Td className="min-w-[11rem]">
                        <div className="mb-1 flex items-baseline justify-between text-[0.75rem]">
                          <span className="font-semibold text-ink">
                            {session.sessionsAvailable} session{session.sessionsAvailable === 1 ? "" : "s"} left
                          </span>
                          {session.sessionsUsed !== undefined && session.sessionsUsed > 0 && (
                            <span className="text-[0.6875rem] text-ink-faint">
                              ({session.sessionsUsed} used)
                            </span>
                          )}
                        </div>
                        <Meter
                          value={session.sessionsAvailable}
                          max={Math.max(session.sessionsAvailable, 10)}
                          tone={
                            isDischarged
                              ? "neutral"
                              : session.sessionsAvailable <= 2
                              ? "warn"
                              : "brand"
                          }
                        />
                      </Td>
                      <Td className="max-w-[18rem]">
                        <p className="line-clamp-2 text-xs text-ink-soft">
                          {session.notes ?? "—"}
                        </p>
                        {session.outcome && (
                          <span className="mt-1 inline-block rounded bg-canvas-alt px-1.5 py-0.5 text-[0.6875rem] font-medium text-ink-faint">
                            Outcome: {session.outcome}
                          </span>
                        )}
                      </Td>
                      <Td>
                        {isDischarged ? (
                          <span className="rounded bg-canvas-alt px-2 py-0.5 text-xs font-semibold text-ink-faint">
                            Discharged
                          </span>
                        ) : isUpcoming ? (
                          <span className="rounded bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-800">
                            Active / Scheduled
                          </span>
                        ) : (
                          <span className="rounded bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-800">
                            In Treatment
                          </span>
                        )}
                      </Td>
                      <Td className="text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          {session.sessionsAvailable > 0 ? (
                            <button
                              type="button"
                              onClick={() => {
                                setRecordSessionModal(session);
                                setAttendanceNote("");
                              }}
                              className={buttonClasses("primary", "sm")}
                              title="Conduct session and deduct 1 from plan"
                            >
                              Record Session
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                setAddSessionsModal(session);
                                setTopUpCount(3);
                              }}
                              className={buttonClasses("secondary", "sm")}
                              title="Renew or top up sessions"
                            >
                              Renew Plan
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => {
                              setAddSessionsModal(session);
                              setTopUpCount(3);
                            }}
                            className={buttonClasses("ghost", "sm")}
                            title="Top up sessions"
                          >
                            + Sessions
                          </button>

                          {session.sessionsAvailable > 0 && (
                            <button
                              type="button"
                              onClick={() => handleDischarge(session)}
                              className={buttonClasses("ghost", "sm")}
                              title="Discharge with home programme"
                            >
                              Discharge
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => setDeletingSessionId(session.id)}
                            className="rounded p-1 text-ink-faint hover:bg-danger-50 hover:text-danger-700"
                            title="Delete registration"
                          >
                            <Close className="size-3.5" />
                          </button>
                        </div>
                      </Td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      {/* ------------------------------------------------------------- MODAL 1: New Registration */}
      {registerModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 backdrop-blur-[2px] p-4">
          <div className="w-full max-w-lg rounded-xl border border-line bg-canvas shadow-2xl animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-line px-6 py-4">
              <div>
                <h3 className="text-base font-semibold text-ink flex items-center gap-2">
                  <Activity className="size-5 text-brand-600" />
                  New Physiotherapy Registration
                </h3>
                <p className="text-xs text-ink-soft">
                  Enroll patient into a rehabilitation package with session quota tracking.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRegisterModalOpen(false)}
                className="rounded-lg p-1 text-ink-faint hover:bg-canvas-alt hover:text-ink"
              >
                <Close className="size-5" />
              </button>
            </div>

            <form onSubmit={handleRegister} className="space-y-4 px-6 py-5">
              {/* Patient Selector */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-ink-soft mb-1.5">
                  Target Patient <span className="text-danger-600">*</span>
                </label>
                {selectedPatient ? (
                  <div className="flex items-center justify-between rounded-lg border border-brand-200 bg-brand-50/50 px-3.5 py-2.5">
                    <div className="flex items-center gap-2.5">
                      <div className="flex size-7 items-center justify-center rounded-full bg-brand-600 text-canvas text-xs font-bold">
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

              {/* Sessions Count Presets */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-ink-soft mb-1.5">
                  Sessions Quota <span className="text-danger-600">*</span>
                </label>
                <div className="flex items-center gap-2">
                  {[3, 5, 8, 10, 12].map((count) => (
                    <button
                      key={count}
                      type="button"
                      onClick={() => setSessionsCount(count)}
                      className={`flex-1 rounded-md border py-2 text-xs font-semibold transition-colors ${
                        sessionsCount === count
                          ? "border-ink bg-ink text-canvas"
                          : "border-line bg-canvas text-ink-soft hover:bg-canvas-alt"
                      }`}
                    >
                      {count}x
                    </button>
                  ))}
                  <input
                    type="number"
                    min={1}
                    max={50}
                    value={sessionsCount}
                    onChange={(e) => setSessionsCount(parseInt(e.target.value) || 1)}
                    className="w-16 rounded-md border border-line bg-canvas px-2 py-2 text-center text-xs font-mono text-ink"
                  />
                </div>
              </div>

              {/* Start Date */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-ink-soft mb-1.5">
                  Booked / Start Date &amp; Time
                </label>
                <input
                  type="datetime-local"
                  value={bookedAt}
                  onChange={(e) => setBookedAt(e.target.value)}
                  className="w-full rounded-md border border-line bg-canvas px-3 py-2 text-xs text-ink outline-none"
                />
              </div>

              {/* Treatment Focus / Notes */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-ink-soft mb-1.5">
                  Clinical Diagnosis &amp; Rehabilitation Goals
                </label>
                <textarea
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="e.g. Post-operative knee ROM. Continue active quadriceps strengthening and gait training..."
                  className="w-full rounded-md border border-line bg-canvas px-3 py-2 text-xs text-ink outline-none"
                />
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-end gap-2 border-t border-line pt-4">
                <button
                  type="button"
                  onClick={() => setRegisterModalOpen(false)}
                  className={buttonClasses("secondary", "sm")}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingRegister}
                  className={buttonClasses("primary", "sm")}
                >
                  {isSubmittingRegister ? "Registering..." : "Create Registration"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- MODAL 2: Record Session Attendance */}
      {recordSessionModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 backdrop-blur-[2px] p-4">
          <div className="w-full max-w-md rounded-xl border border-line bg-canvas shadow-2xl animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-line px-6 py-4">
              <div>
                <h3 className="text-base font-semibold text-ink">Record Session Attendance</h3>
                <p className="text-xs text-ink-soft">
                  Deduct 1 session from plan for {recordSessionModal.patientName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRecordSessionModal(null)}
                className="rounded-lg p-1 text-ink-faint hover:bg-canvas-alt hover:text-ink"
              >
                <Close className="size-5" />
              </button>
            </div>

            <form onSubmit={handleRecordAttendance} className="space-y-4 px-6 py-5">
              <div className="rounded-lg border border-line bg-canvas-alt/40 p-3">
                <div className="flex items-center justify-between text-xs font-semibold text-ink">
                  <span>{recordSessionModal.patientName}</span>
                  <span className="font-mono text-brand-700">{recordSessionModal.id}</span>
                </div>
                <div className="mt-1 flex items-center justify-between text-xs text-ink-soft">
                  <span>Current balance:</span>
                  <span className="font-bold text-ink">{recordSessionModal.sessionsAvailable} sessions</span>
                </div>
                <div className="mt-1 flex items-center justify-between text-xs text-emerald-700 font-medium">
                  <span>After this session:</span>
                  <span className="font-bold">{recordSessionModal.sessionsAvailable - 1} sessions remain</span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-ink-soft mb-1.5">
                  Session Treatment Notes
                </label>
                <textarea
                  rows={3}
                  value={attendanceNote}
                  onChange={(e) => setAttendanceNote(e.target.value)}
                  placeholder="Describe exercises performed, patient tolerance, range of motion changes, or home exercises prescribed..."
                  className="w-full rounded-md border border-line bg-canvas px-3 py-2 text-xs text-ink outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 border-t border-line pt-4">
                <button
                  type="button"
                  onClick={() => setRecordSessionModal(null)}
                  className={buttonClasses("secondary", "sm")}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingAttendance}
                  className={buttonClasses("primary", "sm")}
                >
                  {isSubmittingAttendance ? "Saving..." : "Confirm & Deduct 1 Session"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- MODAL 3: Add / Top-up Sessions */}
      {addSessionsModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 backdrop-blur-[2px] p-4">
          <div className="w-full max-w-md rounded-xl border border-line bg-canvas shadow-2xl animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-line px-6 py-4">
              <div>
                <h3 className="text-base font-semibold text-ink">Top-Up Sessions</h3>
                <p className="text-xs text-ink-soft">
                  Add more sessions to {addSessionsModal.patientName}&apos;s rehabilitation plan.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAddSessionsModal(null)}
                className="rounded-lg p-1 text-ink-faint hover:bg-canvas-alt hover:text-ink"
              >
                <Close className="size-5" />
              </button>
            </div>

            <form onSubmit={handleTopUp} className="space-y-4 px-6 py-5">
              <div className="rounded-lg border border-line bg-canvas-alt/40 p-3 text-xs">
                <div className="flex items-center justify-between font-semibold text-ink">
                  <span>Current available sessions:</span>
                  <span className="font-bold">{addSessionsModal.sessionsAvailable}</span>
                </div>
                <div className="mt-1 flex items-center justify-between text-brand-700 font-semibold">
                  <span>New balance after top-up:</span>
                  <span>{addSessionsModal.sessionsAvailable + topUpCount} sessions</span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-ink-soft mb-1.5">
                  Number of Sessions to Add
                </label>
                <div className="flex items-center gap-2">
                  {[2, 3, 5, 8, 10].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setTopUpCount(n)}
                      className={`flex-1 rounded-md border py-2 text-xs font-semibold transition-colors ${
                        topUpCount === n
                          ? "border-brand-600 bg-brand-50 text-brand-900 ring-1 ring-brand-600"
                          : "border-line bg-canvas text-ink-soft hover:bg-canvas-alt"
                      }`}
                    >
                      +{n}
                    </button>
                  ))}
                  <input
                    type="number"
                    min={1}
                    max={30}
                    value={topUpCount}
                    onChange={(e) => setTopUpCount(parseInt(e.target.value) || 1)}
                    className="w-16 rounded-md border border-line bg-canvas px-2 py-2 text-center text-xs font-mono text-ink"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 border-t border-line pt-4">
                <button
                  type="button"
                  onClick={() => setAddSessionsModal(null)}
                  className={buttonClasses("secondary", "sm")}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingTopUp}
                  className={buttonClasses("primary", "sm")}
                >
                  {isSubmittingTopUp ? "Adding..." : `Add +${topUpCount} Sessions`}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- MODAL 4: Delete Confirmation */}
      {deletingSessionId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 backdrop-blur-[2px] p-4">
          <div className="w-full max-w-md rounded-xl border border-line bg-canvas p-6 shadow-2xl">
            <h3 className="text-base font-semibold text-ink">Delete Physiotherapy Registration?</h3>
            <p className="mt-2 text-xs text-ink-soft">
              This will remove this physiotherapy registration and its remaining session quota from the facility system.
            </p>
            <div className="mt-5 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeletingSessionId(null)}
                className={buttonClasses("secondary", "sm")}
              >
                Keep Record
              </button>
              <button
                type="button"
                onClick={() => handleDelete(deletingSessionId)}
                className="rounded-md bg-danger-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-danger-700"
              >
                Yes, Delete Registration
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
