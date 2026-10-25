"use client";

/**
 * StartEncounterModal — opens a new medical encounter.
 *
 * Renders a native <dialog> (the browser owns the backdrop, focus trap and
 * Escape-to-close). Submits `POST /api/v1/encounters` — which lands the encounter
 * in `Scheduled` — then refreshes the server-rendered list so the new row appears
 * without a full navigation.
 *
 * The patient field is a search combobox over `GET /api/patient-search?q=`, not a
 * preloaded `<select>`: the guide is explicit that patient lookup is a ranked,
 * server-side search (§7.4) rather than a client filter over one page of the
 * registry. Clinic names and the clinician roster are loaded by the page and
 * handed in, because they come from two other backends (`/clinics`,
 * `/admin/users`) behind two other permissions. A caller without those
 * permissions simply gets fewer options — clinic falls back to a free-text field
 * and the clinician picker is disabled — rather than the page failing to render.
 */
import {
  type FormEvent,
  type ReactNode,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import { ApiError } from "@/lib/api-problem";
import { apiFetch } from "@/lib/api";
import { Search } from "@/components/ui/icons";

/* ─── types ─────────────────────────────────────────────────────────────── */

/** A hit from `GET /api/patient-search` (`PatientRef`); `emrId` is what we post. */
interface PatientHit {
  emrId: string;
  name: string;
  sex: string;
  age: number;
  phone: string | null;
  billingProfile: string;
}

/** One member of the clinician roster; `id` is the membership's user id. */
export interface ClinicianOption {
  id: string;
  name: string;
}

/** Matches the backend's `createEncounterSchema` union exactly. */
const ENCOUNTER_TYPES = ["Regular visit", "Follow up visit", "Investigation review"] as const;

type EncounterType = (typeof ENCOUNTER_TYPES)[number];

/* ─── helpers ────────────────────────────────────────────────────────────── */

const ctrl =
  "w-full rounded-lg border border-line-input bg-canvas px-3 py-2 text-[0.9375rem] text-ink placeholder:text-ink-faint/80 transition-colors focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-500/10 hover:border-ink-faint disabled:bg-canvas-alt disabled:text-ink-faint";

const searchInput =
  "w-full rounded-lg border border-line-input bg-canvas py-2 pl-9 pr-3 text-[0.9375rem] text-ink placeholder:text-ink-faint/80 transition-colors focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-500/10 hover:border-ink-faint";

function Field({
  label,
  htmlFor,
  required,
  hint,
  children,
}: {
  label: string;
  htmlFor: string;
  required?: boolean;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={htmlFor} className="block text-[0.8125rem] font-medium text-ink">
        {label}
        {required && <span className="ml-0.5 text-danger-600">*</span>}
      </label>
      {children}
      {hint && <p className="text-[0.75rem] text-ink-faint">{hint}</p>}
    </div>
  );
}

function errorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    return `${error.message}${error.requestId ? ` (request ${error.requestId})` : ""}`;
  }
  return error instanceof Error ? error.message : "The request failed. Please try again.";
}

/* ─── patient combobox ───────────────────────────────────────────────────── */

/**
 * Ranked patient search against `GET /api/patient-search?q=`.
 *
 * Debounced so a fast typist issues one request, with the in-flight search
 * aborted on the next keystroke. Once a patient is chosen the input collapses to
 * a confirmation chip — the caller reads the selection from props, so the form
 * never has to parse a hidden field.
 */
function PatientPicker({
  id,
  selected,
  onSelect,
}: {
  id: string;
  selected: PatientHit | null;
  onSelect: (patient: PatientHit | null) => void;
}) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<PatientHit[]>([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listId = useId();

  useEffect(() => {
    function onPointerDown(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, []);

  useEffect(() => {
    const q = query.trim();
    if (q.length === 0) return;

    const controller = new AbortController();
    const handle = setTimeout(() => {
      fetch(`/api/patient-search?q=${encodeURIComponent(q)}`, {
        cache: "no-store",
        signal: controller.signal,
      })
        .then(async (response) => {
          if (!response.ok) throw new Error("search unavailable");
          return (await response.json()) as { data: PatientHit[] };
        })
        .then((body) => {
          setResults(body.data);
          setActive(0);
          setSearching(false);
        })
        .catch((cause: unknown) => {
          if (cause instanceof Error && cause.name === "AbortError") return;
          setResults([]);
          setSearchError("Patient search is unavailable right now.");
          setSearching(false);
        });
    }, 200);

    return () => {
      clearTimeout(handle);
      controller.abort();
    };
  }, [query]);

  /** Typing drives the search state here, so the effect never sets it synchronously. */
  function updateQuery(next: string) {
    setQuery(next);
    setOpen(true);
    setSearchError(null);
    if (next.trim().length === 0) {
      setResults([]);
      setSearching(false);
    } else {
      setSearching(true);
    }
  }

  function resetSearch() {
    setQuery("");
    setResults([]);
    setOpen(false);
    setSearchError(null);
    setSearching(false);
  }

  function choose(patient: PatientHit) {
    onSelect(patient);
    resetSearch();
  }

  function clear() {
    onSelect(null);
    resetSearch();
    inputRef.current?.focus();
  }

  function onKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape") {
      setOpen(false);
      return;
    }
    if (!open || results.length === 0) return;

    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActive((i) => (i + 1) % results.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive((i) => (i - 1 + results.length) % results.length);
    } else if (event.key === "Enter") {
      event.preventDefault();
      const hit = results[active];
      if (hit) choose(hit);
    }
  }

  if (selected) {
    return (
      <div
        id={id}
        className="flex items-center justify-between gap-3 rounded-lg border border-line-input bg-canvas-alt px-3 py-2"
      >
        <span className="min-w-0">
          <span className="block truncate text-[0.9375rem] text-ink">{selected.name}</span>
          <span className="block truncate font-mono text-[0.6875rem] text-ink-faint">
            {selected.emrId} · {selected.sex}, {selected.age} yrs
          </span>
        </span>
        <button
          type="button"
          onClick={clear}
          className="shrink-0 rounded-full border border-line-input bg-canvas px-3 py-1 text-[0.75rem] font-medium text-ink transition-colors hover:border-ink-faint hover:bg-canvas"
        >
          Change
        </button>
      </div>
    );
  }

  const showList = open && query.trim().length > 0;

  return (
    <div ref={rootRef} className="relative">
      <Search
        aria-hidden="true"
        className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-faint"
      />
      <input
        id={id}
        ref={inputRef}
        type="search"
        role="combobox"
        autoComplete="off"
        aria-autocomplete="list"
        aria-expanded={showList}
        aria-controls={showList ? listId : undefined}
        aria-activedescendant={showList && results[active] ? `${listId}-${active}` : undefined}
        placeholder="Search by EMR ID, name or phone"
        value={query}
        onChange={(event) => updateQuery(event.target.value)}
        onFocus={() => setOpen(true)}
        onKeyDown={onKeyDown}
        className={searchInput}
      />

      {showList && (
        <div className="absolute left-0 right-0 top-[calc(100%+0.375rem)] z-50 overflow-hidden rounded-xl border border-line bg-canvas shadow-[0_12px_32px_-12px_rgba(12,20,22,0.18)]">
          {searching ? (
            <p className="px-4 py-4 text-[0.8125rem] text-ink-faint">Searching…</p>
          ) : searchError !== null ? (
            <p className="px-4 py-4 text-[0.8125rem] text-danger-700">{searchError}</p>
          ) : results.length === 0 ? (
            <div className="px-4 py-4">
              <p className="text-[0.8125rem] font-medium text-ink">No matching patient</p>
              <p className="mt-1 text-[0.75rem] leading-5 text-ink-faint">
                Check the EMR ID, name or phone number.
              </p>
            </div>
          ) : (
            <ul
              id={listId}
              role="listbox"
              aria-label="Matching patients"
              className="max-h-72 overflow-y-auto py-1"
            >
              {results.map((patient, index) => (
                <li
                  key={patient.emrId}
                  id={`${listId}-${index}`}
                  role="option"
                  aria-selected={index === active}
                  onMouseEnter={() => setActive(index)}
                  onMouseDown={(event) => {
                    event.preventDefault();
                    choose(patient);
                  }}
                  className={`cursor-pointer px-4 py-2 ${index === active ? "bg-brand-50" : ""}`}
                >
                  <span className="block truncate text-[0.8125rem] font-medium text-ink">
                    {patient.name}
                  </span>
                  <span className="block truncate font-mono text-[0.6875rem] text-ink-faint">
                    {patient.emrId} · {patient.sex}, {patient.age} yrs
                    {patient.phone ? ` · ${patient.phone}` : ""}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

/* ─── main component ─────────────────────────────────────────────────────── */

export function StartEncounterModal({
  open,
  onClose,
  clinics,
  clinicians,
  defaultClinic,
}: {
  open: boolean;
  onClose: () => void;
  clinics: string[];
  clinicians: ClinicianOption[];
  defaultClinic?: string;
}) {
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [patient, setPatient] = useState<PatientHit | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  /* Open / close the native dialog in sync with `open`. */
  useEffect(() => {
    const el = dialogRef.current;
    if (!el) return;
    if (open) {
      if (!el.open) el.showModal();
    } else if (el.open) {
      el.close();
    }
  }, [open]);

  /* Escape closes the dialog; propagate that to the parent. */
  useEffect(() => {
    const el = dialogRef.current;
    if (!el) return;
    const handler = () => onClose();
    el.addEventListener("cancel", handler);
    return () => el.removeEventListener("cancel", handler);
  }, [onClose]);

  const handleBackdropClick = useCallback(
    (e: React.MouseEvent<HTMLDialogElement>) => {
      if (e.target === dialogRef.current) onClose();
    },
    [onClose],
  );

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);

    if (patient === null) {
      setError("Search for and select a patient first.");
      return;
    }

    setSubmitting(true);

    const f = new FormData(e.currentTarget);
    const encounterType = (f.get("encounterType") as string | null) as EncounterType;
    const clinic = (f.get("clinic") as string | null)?.trim() ?? "";
    const clinicianId = (f.get("clinicianId") as string | null)?.trim() ?? "";

    // Optional references are omitted, not sent as null: the route validates a
    // strict object and `.optional()` rejects an explicit null.
    const body: Record<string, string> = { patient: patient.emrId, encounterType };
    if (clinic) body.clinic = clinic;
    if (clinicianId) body.clinicianId = clinicianId;

    try {
      await apiFetch("/encounters", { method: "POST", body });
      onClose();
      router.refresh();
    } catch (err) {
      setError(errorMessage(err));
      setSubmitting(false);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      onClick={handleBackdropClick}
      className="m-auto max-h-[90dvh] w-full max-w-lg overflow-hidden rounded-2xl bg-canvas shadow-xl backdrop:bg-ink/40 backdrop:backdrop-blur-[2px] open:flex open:flex-col"
    >
      <div className="flex shrink-0 items-start justify-between border-b border-line px-6 py-5">
        <div>
          <h2 className="text-[1.0625rem] font-semibold text-ink">Start encounter</h2>
          <p className="mt-0.5 text-[0.8125rem] text-ink-soft">
            Opens the encounter in <span className="font-medium">Scheduled</span>. Charting starts
            when the patient is checked in.
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="ml-4 mt-0.5 rounded-full p-1.5 text-ink-faint transition-colors hover:bg-canvas-alt hover:text-ink"
        >
          <svg viewBox="0 0 20 20" fill="currentColor" className="size-5">
            <path d="M6.28 5.22a.75.75 0 0 0-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 1 0 1.06 1.06L10 11.06l3.72 3.72a.75.75 0 1 0 1.06-1.06L11.06 10l3.72-3.72a.75.75 0 0 0-1.06-1.06L10 8.94 6.28 5.22Z" />
          </svg>
        </button>
      </div>

      <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
        <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5">
          <Field label="Patient" htmlFor="encounter-patient" required>
            <PatientPicker id="encounter-patient" selected={patient} onSelect={setPatient} />
          </Field>

          <Field label="Encounter type" htmlFor="encounter-type" required>
            <select
              id="encounter-type"
              name="encounterType"
              required
              defaultValue={ENCOUNTER_TYPES[0]}
              className={ctrl}
            >
              {ENCOUNTER_TYPES.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
          </Field>

          {clinics.length > 0 ? (
            <Field label="Clinic" htmlFor="encounter-clinic">
              <select id="encounter-clinic" name="clinic" defaultValue={defaultClinic ?? ""} className={ctrl}>
                {!defaultClinic && <option value="">— Unassigned —</option>}
                {defaultClinic && !clinics.includes(defaultClinic) && (
                  <option value={defaultClinic}>{defaultClinic}</option>
                )}
                {clinics.map((clinic) => (
                  <option key={clinic} value={clinic}>
                    {clinic}
                  </option>
                ))}
              </select>
            </Field>
          ) : (
            <Field
              label="Clinic"
              htmlFor="encounter-clinic"
              hint="Optional. The directory is unavailable, so enter the clinic name."
            >
              <input
                id="encounter-clinic"
                name="clinic"
                maxLength={200}
                defaultValue={defaultClinic}
                placeholder="e.g. General Outpatient"
                className={ctrl}
              />
            </Field>
          )}

          {clinicians.length > 0 ? (
            <Field label="Clinician" htmlFor="encounter-clinician">
              <select id="encounter-clinician" name="clinicianId" defaultValue="" className={ctrl}>
                <option value="">— Unassigned —</option>
                {clinicians.map((clinician) => (
                  <option key={clinician.id} value={clinician.id}>
                    {clinician.name}
                  </option>
                ))}
              </select>
            </Field>
          ) : (
            <Field
              label="Clinician"
              htmlFor="encounter-clinician"
              hint="Optional. Assigning a clinician needs staff directory access."
            >
              <select id="encounter-clinician" disabled className={ctrl}>
                <option>— Unassigned —</option>
              </select>
            </Field>
          )}
        </div>

        <div className="shrink-0 border-t border-line px-6 py-4">
          {error && (
            <p className="mb-3 rounded-lg bg-danger-50 px-3 py-2 text-[0.8125rem] text-danger-700">
              {error}
            </p>
          )}
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex h-9 items-center justify-center rounded-full border border-line-input bg-canvas px-4 text-sm font-medium text-ink transition-colors hover:border-ink-faint hover:bg-canvas-alt"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || patient === null}
              className="inline-flex h-9 items-center justify-center gap-2 rounded-full bg-ink px-4 text-sm font-medium text-canvas transition-colors hover:bg-brand-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <svg className="size-4 animate-spin" viewBox="0 0 24 24" fill="none">
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                    />
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"
                    />
                  </svg>
                  Starting…
                </>
              ) : (
                "Start encounter"
              )}
            </button>
          </div>
        </div>
      </form>
    </dialog>
  );
}
