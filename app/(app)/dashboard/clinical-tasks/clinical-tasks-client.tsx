"use client";

import { useId, useMemo, useState, useEffect } from "react";
import Link from "next/link";
import { StatusBadge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { PageHeader, MetaPair } from "@/components/dashboard/page-header";
import { PatientLink } from "@/components/dashboard/patient-cell";
import { Meter } from "@/components/dashboard/queue";
import { EmptyState, Panel, PanelHeader, Td, Th } from "@/components/ui/panel";
import {
  Activity,
  Alert,
  ArrowRight,
  Check,
  Clock,
  Close,
  Droplet,
  FileText,
  ListChecks,
  Pill,
  Plus,
  Search,
  Sparkle,
  Stethoscope,
  TrendingUp,
  User,
  UserSearch,
} from "@/components/ui/icons";
import { formatDateTime } from "@/lib/format";
import { apiFetch } from "@/lib/api";
import { PatientEmrSearchInput } from "@/components/dashboard/patient-emr-search-input";
import type { ClinicalTask, ClinicalTaskCategory, SpecialEvent } from "@/lib/types";
import type { PatientRef } from "@/lib/patients";

interface ClinicalTasksClientProps {
  initialTasks: ClinicalTask[];
  initialSpecialEvents: SpecialEvent[];
}

const CATEGORY_OPTIONS: { label: ClinicalTaskCategory; interval: string; minutes: number }[] = [
  { label: "Blood pressure", interval: "4 hourly", minutes: 240 },
  { label: "Temperature", interval: "4 hourly", minutes: 240 },
  { label: "Pulse", interval: "4 hourly", minutes: 240 },
  { label: "Respiratory rate", interval: "4 hourly", minutes: 240 },
  { label: "Oxygen saturation", interval: "4 hourly", minutes: 240 },
  { label: "Medication", interval: "8 hourly", minutes: 480 },
  { label: "Fluid balance", interval: "6 hourly", minutes: 360 },
  { label: "Weight", interval: "Daily (24 hourly)", minutes: 1440 },
];

const INTERVAL_PRESETS = [
  { label: "15 minutely", minutes: 15 },
  { label: "30 minutely", minutes: 30 },
  { label: "1 hourly", minutes: 60 },
  { label: "2 hourly", minutes: 120 },
  { label: "4 hourly", minutes: 240 },
  { label: "6 hourly", minutes: 360 },
  { label: "8 hourly", minutes: 480 },
  { label: "12 hourly", minutes: 720 },
  { label: "Daily (24 hourly)", minutes: 1440 },
];

function getCategoryIcon(cat: ClinicalTaskCategory) {
  switch (cat) {
    case "Blood pressure":
      return <Activity className="size-3.5 text-rose-600" />;
    case "Pulse":
      return <TrendingUp className="size-3.5 text-red-600" />;
    case "Temperature":
      return <Clock className="size-3.5 text-amber-600" />;
    case "Oxygen saturation":
    case "Respiratory rate":
      return <Sparkle className="size-3.5 text-cyan-600" />;
    case "Medication":
      return <Pill className="size-3.5 text-purple-600" />;
    case "Fluid balance":
      return <Droplet className="size-3.5 text-blue-600" />;
    default:
      return <Stethoscope className="size-3.5 text-emerald-600" />;
  }
}

export function ClinicalTasksClient({
  initialTasks,
  initialSpecialEvents,
}: ClinicalTasksClientProps) {
  const [tasks, setTasks] = useState<ClinicalTask[]>(initialTasks);
  const [specialEvents, setSpecialEvents] = useState<SpecialEvent[]>(initialSpecialEvents);

  // Filters & Search
  const [statusFilter, setStatusFilter] = useState<"All" | "Overdue" | "Due" | "Completed">("All");
  const [categoryFilter, setCategoryFilter] = useState<string>("");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [sortBy, setSortBy] = useState<"priority" | "startTime" | "progress">("priority");

  // Modals
  const [scheduleModalOpen, setScheduleModalOpen] = useState(false);
  const [recordingTask, setRecordingTask] = useState<ClinicalTask | null>(null);
  const [eventModalOpen, setEventModalOpen] = useState(false);
  const [deletingTaskId, setDeletingTaskId] = useState<string | null>(null);

  // Toast feedback
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" } | null>(null);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 4000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  // Form states for Schedule Task
  const [patientQuery, setPatientQuery] = useState("");
  const [patientResults, setPatientResults] = useState<PatientRef[]>([]);
  const [selectedPatient, setSelectedPatient] = useState<{ emrId: string; name: string } | null>(null);
  const [isSearchingPatient, setIsSearchingPatient] = useState(false);
  const [category, setCategory] = useState<ClinicalTaskCategory>("Blood pressure");
  const [interval, setInterval] = useState("4 hourly");
  const [intervalMinutes, setIntervalMinutes] = useState(240);
  const [taskCount, setTaskCount] = useState(4);
  const [startsAt, setStartsAt] = useState(() => new Date().toISOString().slice(0, 16));
  const [taskStatus, setTaskStatus] = useState<"Due" | "Overdue">("Due");
  const [isSubmittingTask, setIsSubmittingTask] = useState(false);

  // Form states for Quick Record Reading
  const [readingValue, setReadingValue] = useState("");
  const [systolic, setSystolic] = useState("");
  const [diastolic, setDiastolic] = useState("");
  const [advanceCount, setAdvanceCount] = useState(true);
  const [isSubmittingReading, setIsSubmittingReading] = useState(false);

  // Form states for Special Event
  const [eventTitle, setEventTitle] = useState("");
  const [eventDetails, setEventDetails] = useState("");
  const [eventPatientEmr, setEventPatientEmr] = useState("");
  const [eventAt, setEventAt] = useState(() => new Date().toISOString().slice(0, 16));
  const [isSubmittingEvent, setIsSubmittingEvent] = useState(false);

  // Patient live search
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
      } catch (err) {
        // Fallback: silent search error
      } finally {
        setIsSearchingPatient(false);
      }
    }, 250);
    return () => clearTimeout(timer);
  }, [patientQuery]);

  // Counts
  const totalCount = tasks.length;
  const overdueCount = tasks.filter((t) => t.status === "Overdue").length;
  const dueCount = tasks.filter((t) => t.status === "Due").length;
  const completedCount = tasks.filter((t) => t.status === "Completed").length;
  const overallProgress =
    totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  // Filtered and sorted tasks
  const filteredTasks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return tasks
      .filter((task) => {
        const matchesStatus = statusFilter === "All" || task.status === statusFilter;
        const matchesCategory = !categoryFilter || task.category === categoryFilter;
        const haystack = [
          task.patientEmrId,
          task.patientName ?? "",
          task.category,
          task.interval,
          task.status,
          task.lastReading ?? "",
        ]
          .join(" ")
          .toLowerCase();
        const matchesSearch = !q || haystack.includes(q);
        return matchesStatus && matchesCategory && matchesSearch;
      })
      .sort((a, b) => {
        if (sortBy === "priority") {
          const rank = (s: string) => (s === "Overdue" ? 0 : s === "Due" ? 1 : 2);
          const diff = rank(a.status) - rank(b.status);
          return diff !== 0 ? diff : b.startTime.localeCompare(a.startTime);
        } else if (sortBy === "startTime") {
          return b.startTime.localeCompare(a.startTime);
        } else {
          const pctA = a.taskCount > 0 ? a.completedCount / a.taskCount : 0;
          const pctB = b.taskCount > 0 ? b.completedCount / b.taskCount : 0;
          return pctA - pctB;
        }
      });
  }, [tasks, statusFilter, categoryFilter, searchQuery, sortBy]);

  // Handlers
  async function handleCreateTask(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedPatient && !patientQuery.trim()) {
      setToast({ message: "Please select a patient or enter an EMR ID.", type: "error" });
      return;
    }

    const patientTarget = selectedPatient ? selectedPatient.emrId : patientQuery.trim();
    setIsSubmittingTask(true);
    try {
      const created = await apiFetch<ClinicalTask>("/clinical-tasks", {
        method: "POST",
        body: {
          patient: patientTarget,
          category,
          interval,
          intervalMinutes,
          taskCount,
          startsAt: startsAt ? new Date(startsAt).toISOString() : new Date().toISOString(),
          status: taskStatus,
        },
      });

      setTasks((prev) => [created, ...prev]);
      setToast({ message: `Scheduled ${category} observation for ${created.patientName || created.patientEmrId}`, type: "success" });
      setScheduleModalOpen(false);

      // Reset form
      setPatientQuery("");
      setSelectedPatient(null);
      setCategory("Blood pressure");
      setInterval("4 hourly");
      setIntervalMinutes(240);
      setTaskCount(4);
    } catch (err) {
      setToast({
        message: err instanceof Error ? err.message : "Failed to schedule clinical task.",
        type: "error",
      });
    } finally {
      setIsSubmittingTask(false);
    }
  }

  function openQuickRecord(task: ClinicalTask) {
    setRecordingTask(task);
    setReadingValue("");
    setSystolic("");
    setDiastolic("");
    setAdvanceCount(true);
  }

  async function handleRecordReading(e: React.FormEvent) {
    e.preventDefault();
    if (!recordingTask) return;

    let computedReading = readingValue.trim();
    if (recordingTask.category === "Blood pressure" && systolic && diastolic) {
      computedReading = `${systolic}/${diastolic} mmHg`;
    }

    if (!computedReading) {
      setToast({ message: "Please enter a clinical reading.", type: "error" });
      return;
    }

    setIsSubmittingReading(true);
    try {
      const newCompleted = advanceCount ? recordingTask.completedCount + 1 : recordingTask.completedCount;
      const willComplete = newCompleted >= recordingTask.taskCount;

      const updated = await apiFetch<ClinicalTask>(`/clinical-tasks/${recordingTask.id}`, {
        method: "PATCH",
        body: {
          lastReading: computedReading,
          incrementCompleted: advanceCount,
          status: willComplete ? "Completed" : recordingTask.status === "Overdue" ? "Due" : recordingTask.status,
        },
      });

      setTasks((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
      setToast({
        message: `Recorded observation: ${computedReading} for ${recordingTask.patientName}`,
        type: "success",
      });
      setRecordingTask(null);
    } catch (err) {
      setToast({
        message: err instanceof Error ? err.message : "Failed to record reading.",
        type: "error",
      });
    } finally {
      setIsSubmittingReading(false);
    }
  }

  async function handleToggleStatus(task: ClinicalTask) {
    const nextStatus = task.status === "Completed" ? "Due" : "Completed";
    try {
      const updated = await apiFetch<ClinicalTask>(`/clinical-tasks/${task.id}`, {
        method: "PATCH",
        body: { status: nextStatus },
      });
      setTasks((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
      setToast({
        message: `Marked task for ${task.patientName} as ${nextStatus}.`,
        type: "success",
      });
    } catch (err) {
      setToast({ message: "Failed to update task status.", type: "error" });
    }
  }

  async function handleDeleteTask(id: string) {
    try {
      await apiFetch<void>(`/clinical-tasks/${id}`, { method: "DELETE" });
      setTasks((prev) => prev.filter((t) => t.id !== id));
      setToast({ message: "Task cancelled and removed.", type: "success" });
      setDeletingTaskId(null);
    } catch (err) {
      setToast({ message: "Failed to delete task.", type: "error" });
    }
  }

  async function handleCreateSpecialEvent(e: React.FormEvent) {
    e.preventDefault();
    if (!eventTitle.trim() || !eventDetails.trim()) {
      setToast({ message: "Title and details are required.", type: "error" });
      return;
    }

    setIsSubmittingEvent(true);
    try {
      const created = await apiFetch<SpecialEvent>("/special-events", {
        method: "POST",
        body: {
          title: eventTitle.trim(),
          details: eventDetails.trim(),
          patient: eventPatientEmr.trim() || undefined,
          at: eventAt ? new Date(eventAt).toISOString() : new Date().toISOString(),
        },
      });

      setSpecialEvents((prev) => [created, ...prev]);
      setToast({ message: "Special observation logged successfully.", type: "success" });
      setEventModalOpen(false);
      setEventTitle("");
      setEventDetails("");
      setEventPatientEmr("");
    } catch (err) {
      setToast({
        message: err instanceof Error ? err.message : "Failed to log event.",
        type: "error",
      });
    } finally {
      setIsSubmittingEvent(false);
    }
  }

  return (
    <div className="mx-auto max-w-[100rem] space-y-8 pb-16">
      {/* Toast Alert */}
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

      {/* Page Header */}
      <PageHeader
        eyebrow="Nursing Services · Clinical Task"
        title="Clinical tasks"
        description="Observations scheduled by category, interval and task count. The medication sub-type is charted on the medication administration record."
        meta={
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
            <MetaPair label="Scheduled">{totalCount}</MetaPair>
            <MetaPair label="Overdue">
              <span className={overdueCount > 0 ? "font-semibold text-danger-700" : ""}>
                {overdueCount}
              </span>
            </MetaPair>
            <MetaPair label="Due">{dueCount}</MetaPair>
            <MetaPair label="Completed">{completedCount}</MetaPair>
          </div>
        }
        actions={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setScheduleModalOpen(true)}
              className={buttonClasses("primary", "sm")}
            >
              <Plus className="mr-1.5 size-4" />
              Schedule task
            </button>
          </div>
        }
      />

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-line bg-canvas p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-ink-soft">
              Total Scheduled
            </span>
            <div className="rounded-lg bg-brand-50 p-2 text-brand-700">
              <ListChecks className="size-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold tracking-tight text-ink">{totalCount}</span>
            <span className="text-xs text-ink-faint">active cycles</span>
          </div>
          <p className="mt-1 text-xs text-ink-soft">Ward observations &amp; vital tasks</p>
        </div>

        <div
          className={`rounded-xl border p-5 shadow-sm transition-colors ${
            overdueCount > 0
              ? "border-danger-300 bg-danger-50/50"
              : "border-line bg-canvas"
          }`}
        >
          <div className="flex items-center justify-between">
            <span
              className={`text-xs font-semibold uppercase tracking-wider ${
                overdueCount > 0 ? "text-danger-800" : "text-ink-soft"
              }`}
            >
              Overdue Observations
            </span>
            <div
              className={`rounded-lg p-2 ${
                overdueCount > 0 ? "bg-danger-100 text-danger-700" : "bg-canvas-alt text-ink-faint"
              }`}
            >
              <Alert className="size-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span
              className={`text-2xl font-bold tracking-tight ${
                overdueCount > 0 ? "text-danger-700" : "text-ink"
              }`}
            >
              {overdueCount}
            </span>
            {overdueCount > 0 && (
              <span className="inline-flex items-center gap-1 text-xs font-medium text-danger-700 animate-pulse">
                Needs immediate recording
              </span>
            )}
          </div>
          <p className="mt-1 text-xs text-ink-soft">Prioritized at top of nursing board</p>
        </div>

        <div className="rounded-xl border border-line bg-canvas p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-ink-soft">
              Due Now
            </span>
            <div className="rounded-lg bg-amber-50 p-2 text-amber-700">
              <Clock className="size-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold tracking-tight text-ink">{dueCount}</span>
            <span className="text-xs text-ink-faint">current shift</span>
          </div>
          <p className="mt-1 text-xs text-ink-soft">Pending observations due in window</p>
        </div>

        <div className="rounded-xl border border-line bg-canvas p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-ink-soft">
              Completed Shifts
            </span>
            <div className="rounded-lg bg-emerald-50 p-2 text-emerald-700">
              <Check className="size-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold tracking-tight text-emerald-700">
              {completedCount}
            </span>
            <span className="text-xs font-medium text-ink-soft">({overallProgress}% done)</span>
          </div>
          <div className="mt-2">
            <Meter value={completedCount} max={totalCount || 1} tone="success" />
          </div>
        </div>
      </div>

      {/* Main Task List Panel */}
      <Panel>
        <PanelHeader
          title="Clinical Task Board"
          count={filteredTasks.length}
          description="Observations ordered by clinical urgency. Quick Record updates vitals directly."
          action={
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-lg border border-line bg-canvas p-0.5 text-xs">
                {(["All", "Overdue", "Due", "Completed"] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setStatusFilter(tab)}
                    className={`rounded-md px-3 py-1 font-medium transition-colors ${
                      statusFilter === tab
                        ? tab === "Overdue"
                          ? "bg-danger-600 text-canvas font-semibold shadow-sm"
                          : tab === "Due"
                          ? "bg-amber-600 text-canvas font-semibold shadow-sm"
                          : tab === "Completed"
                          ? "bg-emerald-600 text-canvas font-semibold shadow-sm"
                          : "bg-ink text-canvas shadow-sm"
                        : "text-ink-soft hover:bg-canvas-alt"
                    }`}
                  >
                    {tab}
                    {tab === "Overdue" && overdueCount > 0 && (
                      <span className="ml-1.5 rounded-full bg-danger-100 px-1.5 py-0.2 text-[0.6875rem] font-bold text-danger-800">
                        {overdueCount}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </div>
          }
        />

        {/* Filter & Search Bar */}
        <div className="flex flex-col gap-3 border-b border-line bg-canvas-alt/30 px-5 py-3.5 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-1 flex-wrap items-center gap-2.5">
            <div className="relative w-full max-w-xs">
              <Search className="absolute left-2.5 top-2.5 size-4 text-ink-faint" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search patient, EMR, category..."
                className="w-full rounded-md border border-line bg-canvas pl-8 pr-3 py-1.5 text-xs text-ink outline-none ring-0 placeholder:text-ink-faint focus:border-brand-500"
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
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="rounded-md border border-line bg-canvas px-2.5 py-1.5 text-xs text-ink outline-none"
            >
              <option value="">All Categories</option>
              {CATEGORY_OPTIONS.map((c) => (
                <option key={c.label} value={c.label}>
                  {c.label}
                </option>
              ))}
            </select>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="rounded-md border border-line bg-canvas px-2.5 py-1.5 text-xs text-ink outline-none"
            >
              <option value="priority">Sort: Urgency (Overdue first)</option>
              <option value="startTime">Sort: Start time (Newest)</option>
              <option value="progress">Sort: Progress (Lowest first)</option>
            </select>

            {(searchQuery || categoryFilter || statusFilter !== "All") && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setCategoryFilter("");
                  setStatusFilter("All");
                }}
                className={buttonClasses("ghost", "sm")}
              >
                Reset filters
              </button>
            )}
          </div>

          <div className="text-xs text-ink-soft">
            Showing <span className="font-semibold text-ink">{filteredTasks.length}</span> of {tasks.length} tasks
          </div>
        </div>

        {/* Task Table */}
        {filteredTasks.length === 0 ? (
          <EmptyState
            title="No tasks match this filter"
            description={
              searchQuery || categoryFilter || statusFilter !== "All"
                ? "Try adjusting your query or resetting filters."
                : "No clinical tasks are currently scheduled for this hospital facility."
            }
            action={
              <button
                type="button"
                onClick={() => setScheduleModalOpen(true)}
                className={buttonClasses("primary", "sm")}
              >
                <Plus className="mr-1.5 size-4" />
                Schedule first task
              </button>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[62rem] border-collapse text-left text-[0.8125rem]">
              <thead>
                <tr>
                  <Th>Category</Th>
                  <Th>Patient &amp; EMR ID</Th>
                  <Th>Interval</Th>
                  <Th className="min-w-[10rem]">Progress &amp; Cycles</Th>
                  <Th>Last Reading</Th>
                  <Th>Start Time</Th>
                  <Th>Status</Th>
                  <Th className="text-right">Actions</Th>
                </tr>
              </thead>
              <tbody>
                {filteredTasks.map((task) => (
                  <tr
                    key={task.id}
                    className={`transition-colors hover:bg-canvas-alt/60 ${
                      task.status === "Overdue" ? "bg-danger-50/20" : ""
                    }`}
                  >
                    <Td className="whitespace-nowrap font-medium text-ink">
                      <div className="flex items-center gap-2">
                        <span className="flex size-7 items-center justify-center rounded-lg border border-line bg-canvas">
                          {getCategoryIcon(task.category)}
                        </span>
                        <span>{task.category}</span>
                      </div>
                    </Td>
                    <Td>
                      <PatientLink emrId={task.patientEmrId} name={task.patientName} />
                    </Td>
                    <Td className="whitespace-nowrap">
                      <span className="inline-flex items-center gap-1 rounded bg-canvas-alt px-2 py-0.5 text-xs text-ink-soft font-mono">
                        <Clock className="size-3 text-ink-faint" />
                        {task.interval}
                      </span>
                    </Td>
                    <Td className="min-w-[10rem]">
                      <div className="mb-1.5 flex items-center justify-between text-[0.75rem] tabular-nums text-ink-soft">
                        <span>
                          <strong className="text-ink">{task.completedCount}</strong> of {task.taskCount} recorded
                        </span>
                        <span className="text-[0.6875rem] text-ink-faint">
                          {Math.round((task.completedCount / (task.taskCount || 1)) * 100)}%
                        </span>
                      </div>
                      <Meter
                        value={task.completedCount}
                        max={task.taskCount}
                        tone={
                          task.status === "Overdue"
                            ? "danger"
                            : task.status === "Completed"
                            ? "success"
                            : "brand"
                        }
                      />
                    </Td>
                    <Td className="whitespace-nowrap">
                      {task.lastReading ? (
                        <div className="space-y-0.5">
                          <span className="inline-block rounded bg-canvas-alt px-2 py-0.5 font-mono text-xs font-semibold text-ink">
                            {task.lastReading}
                          </span>
                        </div>
                      ) : (
                        <span className="text-xs text-ink-faint italic">Pending first reading</span>
                      )}
                    </Td>
                    <Td className="whitespace-nowrap font-mono text-xs text-ink-faint">
                      {formatDateTime(task.startTime)}
                    </Td>
                    <Td>
                      <StatusBadge status={task.status} />
                    </Td>
                    <Td className="text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => openQuickRecord(task)}
                          className={buttonClasses("primary", "sm")}
                          title="Record reading directly"
                        >
                          Quick Record
                        </button>
                        <Link
                          href={`/dashboard/patients/${encodeURIComponent(task.patientEmrId)}?tab=${
                            task.category === "Medication" ? "mar" : "vitals"
                          }`}
                          className={buttonClasses("secondary", "sm")}
                          title="View clinical chart"
                        >
                          Chart
                        </Link>
                        <button
                          type="button"
                          onClick={() => handleToggleStatus(task)}
                          className={buttonClasses("ghost", "sm")}
                          title={task.status === "Completed" ? "Re-open task" : "Mark completed"}
                        >
                          {task.status === "Completed" ? "Re-open" : "Done"}
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletingTaskId(task.id)}
                          className="rounded-md p-1.5 text-ink-faint hover:bg-danger-50 hover:text-danger-700"
                          title="Cancel task"
                        >
                          <Close className="size-3.5" />
                        </button>
                      </div>
                    </Td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      {/* Special Events Panel */}
      <Panel>
        <PanelHeader
          title="Nursing Observations &amp; Ward Events"
          count={specialEvents.length}
          description="Clinical incidents, fluid shifts, round notes, and observations outside the task schedule."
          action={
            <button
              type="button"
              onClick={() => {
                setEventAt(new Date().toISOString().slice(0, 16));
                setEventModalOpen(true);
              }}
              className={buttonClasses("secondary", "sm")}
            >
              <Plus className="mr-1.5 size-3.5" />
              Log Ward Event
            </button>
          }
        />
        {specialEvents.length === 0 ? (
          <div className="py-10 text-center text-xs text-ink-soft">
            No special ward observations recorded. Click &quot;Log Ward Event&quot; to chart an unscheduled clinical note.
          </div>
        ) : (
          <ul className="divide-y divide-line">
            {specialEvents.map((event) => (
              <li key={event.id} className="px-5 py-3.5 transition-colors hover:bg-canvas-alt/40">
                <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                  <p className="text-[0.8125rem] font-semibold text-ink flex items-center gap-1.5">
                    <FileText className="size-3.5 text-brand-600" />
                    {event.title}
                  </p>
                  <p className="text-[0.75rem] text-ink-faint font-mono">
                    {formatDateTime(event.at)} · <span className="text-ink-soft">{event.recordedBy}</span>
                  </p>
                </div>
                <p className="mt-1 text-[0.8125rem] leading-5 text-ink-soft">{event.details}</p>
                {event.patientEmrId && (
                  <p className="mt-1.5 text-[0.75rem] text-ink-faint">
                    Patient:{" "}
                    <PatientLink
                      emrId={event.patientEmrId}
                      name={event.patientName ?? event.patientEmrId}
                    />
                  </p>
                )}
              </li>
            ))}
          </ul>
        )}
        <p className="border-t border-line px-5 py-3 text-[0.75rem] text-ink-faint">
          Ward events are synchronized in the medical record alongside patient MAR and fluid charts.
        </p>
      </Panel>

      {/* ------------------------------------------------------------- MODAL 1: Schedule Task */}
      {scheduleModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 backdrop-blur-[2px] p-4">
          <div className="w-full max-w-xl rounded-xl border border-line bg-canvas shadow-2xl animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-line px-6 py-4">
              <div>
                <h3 className="text-base font-semibold text-ink">Schedule Clinical Task</h3>
                <p className="text-xs text-ink-soft">
                  Set recurring observation intervals for patient monitoring.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setScheduleModalOpen(false)}
                className="rounded-lg p-1 text-ink-faint hover:bg-canvas-alt hover:text-ink"
              >
                <Close className="size-5" />
              </button>
            </div>

            <form onSubmit={handleCreateTask} className="space-y-4 px-6 py-5">
              {/* Patient Selector */}
              <div>
                <label htmlFor="special-event-patient-emr" className="block text-xs font-semibold uppercase tracking-wider text-ink-soft mb-1.5">
                  Target Patient <span className="text-danger-600">*</span>
                </label>
                {selectedPatient ? (
                  <div className="flex items-center justify-between rounded-lg border border-brand-200 bg-brand-50/50 px-3.5 py-2.5">
                    <div className="flex items-center gap-2">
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
                      Change
                    </button>
                  </div>
                ) : (
                  <div className="relative">
                    <div className="flex items-center gap-2">
                      <div className="relative flex-1">
                        <Search className="absolute left-3 top-2.5 size-4 text-ink-faint" />
                        <input
                          type="text"
                          value={patientQuery}
                          onChange={(e) => setPatientQuery(e.target.value)}
                          placeholder="Type patient name or EMR ID (e.g., EMR/16/05/0001)..."
                          className="w-full rounded-md border border-line bg-canvas pl-9 pr-3 py-2 text-sm text-ink outline-none ring-0 focus:border-brand-500"
                        />
                      </div>
                    </div>

                    {/* Autocomplete dropdown */}
                    {isSearchingPatient && (
                      <div className="mt-1 text-xs text-ink-faint">Searching hospital registry...</div>
                    )}

                    {patientResults.length > 0 && (
                      <div className="absolute z-10 mt-1 max-h-48 w-full overflow-y-auto rounded-lg border border-line bg-canvas shadow-lg">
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
                            <span className="text-[0.6875rem] text-ink-faint">{p.sex}, {p.age}y</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Category Grid */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-ink-soft mb-1.5">
                  Observation Category <span className="text-danger-600">*</span>
                </label>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {CATEGORY_OPTIONS.map((c) => (
                    <button
                      key={c.label}
                      type="button"
                      onClick={() => {
                        setCategory(c.label);
                        setInterval(c.interval);
                        setIntervalMinutes(c.minutes);
                      }}
                      className={`flex items-center gap-2 rounded-lg border p-2 text-left text-xs transition-all ${
                        category === c.label
                          ? "border-brand-600 bg-brand-50 font-semibold text-brand-900 ring-1 ring-brand-600"
                          : "border-line bg-canvas text-ink-soft hover:bg-canvas-alt"
                      }`}
                    >
                      {getCategoryIcon(c.label)}
                      <span className="truncate">{c.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Interval and Cycles */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-ink-soft mb-1.5">
                    Frequency / Interval
                  </label>
                  <select
                    value={interval}
                    onChange={(e) => {
                      const sel = INTERVAL_PRESETS.find((p) => p.label === e.target.value);
                      if (sel) {
                        setInterval(sel.label);
                        setIntervalMinutes(sel.minutes);
                      }
                    }}
                    className="w-full rounded-md border border-line bg-canvas px-3 py-2 text-sm text-ink outline-none"
                  >
                    {INTERVAL_PRESETS.map((p) => (
                      <option key={p.label} value={p.label}>
                        {p.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-ink-soft mb-1.5">
                    Target Execution Cycles
                  </label>
                  <div className="flex items-center gap-2">
                    {[2, 4, 6, 8].map((count) => (
                      <button
                        key={count}
                        type="button"
                        onClick={() => setTaskCount(count)}
                        className={`flex-1 rounded-md border py-2 text-xs font-semibold transition-colors ${
                          taskCount === count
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
                      max={24}
                      value={taskCount}
                      onChange={(e) => setTaskCount(parseInt(e.target.value) || 1)}
                      className="w-16 rounded-md border border-line bg-canvas px-2 py-2 text-center text-xs font-mono text-ink"
                    />
                  </div>
                </div>
              </div>

              {/* Start Time & Status */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-ink-soft mb-1.5">
                    Start Date &amp; Time
                  </label>
                  <input
                    type="datetime-local"
                    value={startsAt}
                    onChange={(e) => setStartsAt(e.target.value)}
                    className="w-full rounded-md border border-line bg-canvas px-3 py-1.5 text-xs text-ink outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-ink-soft mb-1.5">
                    Initial Priority / Status
                  </label>
                  <select
                    value={taskStatus}
                    onChange={(e) => setTaskStatus(e.target.value as "Due" | "Overdue")}
                    className="w-full rounded-md border border-line bg-canvas px-3 py-2 text-xs text-ink outline-none"
                  >
                    <option value="Due">Due (Normal schedule)</option>
                    <option value="Overdue">Overdue (Immediate urgent check)</option>
                  </select>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-end gap-2 border-t border-line pt-4">
                <button
                  type="button"
                  onClick={() => setScheduleModalOpen(false)}
                  className={buttonClasses("secondary", "sm")}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingTask}
                  className={buttonClasses("primary", "sm")}
                >
                  {isSubmittingTask ? "Scheduling..." : "Schedule Task"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- MODAL 2: Quick Record Reading */}
      {recordingTask && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 backdrop-blur-[2px] p-4">
          <div className="w-full max-w-lg rounded-xl border border-line bg-canvas shadow-2xl animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-line px-6 py-4">
              <div>
                <h3 className="text-base font-semibold text-ink">Record Clinical Observation</h3>
                <p className="text-xs text-ink-soft">
                  Record cycle {recordingTask.completedCount + 1} of {recordingTask.taskCount} for {recordingTask.category}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRecordingTask(null)}
                className="rounded-lg p-1 text-ink-faint hover:bg-canvas-alt hover:text-ink"
              >
                <Close className="size-5" />
              </button>
            </div>

            <form onSubmit={handleRecordReading} className="space-y-4 px-6 py-5">
              {/* Patient Badge */}
              <div className="rounded-lg border border-line bg-canvas-alt/40 p-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-ink">{recordingTask.patientName}</span>
                  <span className="font-mono text-xs text-brand-700">{recordingTask.patientEmrId}</span>
                </div>
                <div className="mt-1 flex items-center gap-3 text-xs text-ink-soft">
                  <span className="flex items-center gap-1">
                    {getCategoryIcon(recordingTask.category)}
                    {recordingTask.category}
                  </span>
                  <span>·</span>
                  <span>{recordingTask.interval}</span>
                  <span>·</span>
                  <span>Currently {recordingTask.completedCount} of {recordingTask.taskCount} recorded</span>
                </div>
              </div>

              {/* Dynamic Reading Inputs */}
              {recordingTask.category === "Blood pressure" ? (
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-ink-soft mb-1.5">
                    Blood Pressure Reading (mmHg) <span className="text-danger-600">*</span>
                  </label>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <span className="text-[0.6875rem] text-ink-faint">Systolic</span>
                      <input
                        type="number"
                        placeholder="e.g. 120"
                        value={systolic}
                        onChange={(e) => setSystolic(e.target.value)}
                        required
                        className="mt-0.5 w-full rounded-md border border-line bg-canvas px-3 py-2 text-sm text-ink outline-none"
                      />
                    </div>
                    <div>
                      <span className="text-[0.6875rem] text-ink-faint">Diastolic</span>
                      <input
                        type="number"
                        placeholder="e.g. 80"
                        value={diastolic}
                        onChange={(e) => setDiastolic(e.target.value)}
                        required
                        className="mt-0.5 w-full rounded-md border border-line bg-canvas px-3 py-2 text-sm text-ink outline-none"
                      />
                    </div>
                  </div>
                  {systolic && diastolic && (
                    <p className="mt-1.5 text-xs font-mono text-brand-700">
                      Reading preview: {systolic}/{diastolic} mmHg
                    </p>
                  )}
                </div>
              ) : recordingTask.category === "Temperature" ? (
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-ink-soft mb-1.5">
                    Temperature (°C) <span className="text-danger-600">*</span>
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    placeholder="e.g. 37.0"
                    value={readingValue}
                    onChange={(e) => setReadingValue(e.target.value)}
                    required
                    className="w-full rounded-md border border-line bg-canvas px-3 py-2 text-sm text-ink outline-none"
                  />
                  <div className="mt-2 flex gap-1.5">
                    {["36.5", "36.8", "37.0", "37.4", "38.2"].map((val) => (
                      <button
                        key={val}
                        type="button"
                        onClick={() => setReadingValue(val)}
                        className="rounded border border-line bg-canvas px-2 py-0.5 text-xs text-ink-soft hover:bg-canvas-alt"
                      >
                        {val} °C
                      </button>
                    ))}
                  </div>
                </div>
              ) : recordingTask.category === "Pulse" ? (
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-ink-soft mb-1.5">
                    Pulse / Heart Rate (bpm) <span className="text-danger-600">*</span>
                  </label>
                  <input
                    type="number"
                    placeholder="e.g. 78"
                    value={readingValue}
                    onChange={(e) => setReadingValue(e.target.value)}
                    required
                    className="w-full rounded-md border border-line bg-canvas px-3 py-2 text-sm text-ink outline-none"
                  />
                </div>
              ) : recordingTask.category === "Oxygen saturation" ? (
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-ink-soft mb-1.5">
                    SpO2 Oxygen Saturation (%) <span className="text-danger-600">*</span>
                  </label>
                  <input
                    type="number"
                    placeholder="e.g. 98"
                    value={readingValue}
                    onChange={(e) => setReadingValue(e.target.value)}
                    required
                    className="w-full rounded-md border border-line bg-canvas px-3 py-2 text-sm text-ink outline-none"
                  />
                </div>
              ) : (
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-ink-soft mb-1.5">
                    Observation Result / Notes <span className="text-danger-600">*</span>
                  </label>
                  <input
                    type="text"
                    placeholder={
                      recordingTask.category === "Medication"
                        ? "e.g. 500mg IV administered"
                        : "e.g. 18 breaths/min or 72.5 kg"
                    }
                    value={readingValue}
                    onChange={(e) => setReadingValue(e.target.value)}
                    required
                    className="w-full rounded-md border border-line bg-canvas px-3 py-2 text-sm text-ink outline-none"
                  />
                </div>
              )}

              {/* Progress advancement checkbox */}
              <div className="rounded-lg border border-line bg-canvas p-3">
                <label className="flex items-center gap-2 cursor-pointer text-xs text-ink">
                  <input
                    type="checkbox"
                    checked={advanceCount}
                    onChange={(e) => setAdvanceCount(e.target.checked)}
                    className="rounded border-line text-brand-600"
                  />
                  <span>
                    Advance cycle progress (+1 recorded cycle)
                  </span>
                </label>
                {advanceCount && recordingTask.completedCount + 1 >= recordingTask.taskCount && (
                  <p className="mt-1 text-[0.6875rem] font-medium text-emerald-700">
                    ✓ This will complete the scheduled observation cycle ({recordingTask.taskCount} of {recordingTask.taskCount}).
                  </p>
                )}
              </div>

              {/* Actions */}
              <div className="flex items-center justify-between border-t border-line pt-4">
                <Link
                  href={`/dashboard/patients/${encodeURIComponent(recordingTask.patientEmrId)}?tab=vitals`}
                  className={buttonClasses("ghost", "sm")}
                >
                  Full Vitals Chart <ArrowRight className="ml-1 size-3" />
                </Link>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setRecordingTask(null)}
                    className={buttonClasses("secondary", "sm")}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmittingReading}
                    className={buttonClasses("primary", "sm")}
                  >
                    {isSubmittingReading ? "Saving..." : "Save Observation"}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- MODAL 3: Log Special Event */}
      {eventModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 backdrop-blur-[2px] p-4">
          <div className="w-full max-w-lg rounded-xl border border-line bg-canvas shadow-2xl animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-line px-6 py-4">
              <div>
                <h3 className="text-base font-semibold text-ink">Log Ward Observation Event</h3>
                <p className="text-xs text-ink-soft">
                  Record ad-hoc clinical events, fluid notes, or bed round observations.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEventModalOpen(false)}
                className="rounded-lg p-1 text-ink-faint hover:bg-canvas-alt hover:text-ink"
              >
                <Close className="size-5" />
              </button>
            </div>

            <form onSubmit={handleCreateSpecialEvent} className="space-y-4 px-6 py-5">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-ink-soft mb-1.5">
                  Event Title <span className="text-danger-600">*</span>
                </label>
                <input
                  type="text"
                  placeholder="e.g. Ward round note, IV cannula resited, Fall incident report..."
                  value={eventTitle}
                  onChange={(e) => setEventTitle(e.target.value)}
                  required
                  className="w-full rounded-md border border-line bg-canvas px-3 py-2 text-sm text-ink outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-ink-soft mb-1.5">
                  Associated Patient EMR ID (Optional)
                </label>
                <PatientEmrSearchInput
                  id="special-event-patient-emr"
                  value={eventPatientEmr}
                  onChange={setEventPatientEmr}
                  placeholder="Search patient or leave empty for a general ward event"
                  className="w-full rounded-md border border-line bg-canvas py-2 pl-9 pr-3 text-xs text-ink outline-none focus:border-brand-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-ink-soft mb-1.5">
                  Clinical Observation Details <span className="text-danger-600">*</span>
                </label>
                <textarea
                  rows={4}
                  placeholder="Describe the clinical findings, nurse intervention, fluid output, or instructions given..."
                  value={eventDetails}
                  onChange={(e) => setEventDetails(e.target.value)}
                  required
                  className="w-full rounded-md border border-line bg-canvas px-3 py-2 text-xs text-ink outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-ink-soft mb-1.5">
                  Timestamp
                </label>
                <input
                  type="datetime-local"
                  value={eventAt}
                  onChange={(e) => setEventAt(e.target.value)}
                  className="w-full rounded-md border border-line bg-canvas px-3 py-1.5 text-xs text-ink outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 border-t border-line pt-4">
                <button
                  type="button"
                  onClick={() => setEventModalOpen(false)}
                  className={buttonClasses("secondary", "sm")}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingEvent}
                  className={buttonClasses("primary", "sm")}
                >
                  {isSubmittingEvent ? "Saving..." : "Log Observation"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- MODAL 4: Delete Confirmation */}
      {deletingTaskId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 backdrop-blur-[2px] p-4">
          <div className="w-full max-w-md rounded-xl border border-line bg-canvas p-6 shadow-2xl">
            <h3 className="text-base font-semibold text-ink">Cancel Scheduled Task?</h3>
            <p className="mt-2 text-xs text-ink-soft">
              This will remove the scheduled task from the nursing task board. Past vital chart readings and MAR entries will remain preserved.
            </p>
            <div className="mt-5 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeletingTaskId(null)}
                className={buttonClasses("secondary", "sm")}
              >
                Keep Task
              </button>
              <button
                type="button"
                onClick={() => handleDeleteTask(deletingTaskId)}
                className="rounded-md bg-danger-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-danger-700"
              >
                Yes, Cancel Task
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
