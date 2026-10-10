"use client";

import { useRouter } from "next/navigation";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { StatusBadge } from "@/components/ui/badge";
import { Close, Search } from "@/components/ui/icons";

export interface PatientRef {
  emrId: string;
  name: string;
  sex: "Male" | "Female";
  age: number;
  phone: string;
  billingProfile: "Private" | "Insurance";
  outstandingBalance: number;
}

/**
 * Global patient lookup.
 *
 * The Find and Create Module searches on EMR ID, name or phone number and
 * returns possible matches so a user can confirm an existing record before
 * creating a duplicate. This mirrors that: match on any of the three, rank
 * EMR ID and phone exact hits above partial name hits.
 */
export function PatientSearch({ patients }: { patients: PatientRef[] }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listId = useId();

  const results = useMemo(() => search(query, patients), [query, patients]);

  useEffect(() => {
    function onPointerDown(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, []);

  // Query changes are the only thing that can invalidate the highlighted row, so
  // the reset happens where the query changes rather than in an effect.
  function updateQuery(next: string) {
    setQuery(next);
    setActive(0);
  }

  function go(patient: PatientRef | undefined) {
    if (!patient) return;
    setOpen(false);
    updateQuery("");
    router.push(`/dashboard/patients/${encodeURIComponent(patient.emrId)}`);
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
      go(results[active]);
    }
  }

  const showList = open && query.trim().length > 0;

  return (
    <div ref={rootRef} className="relative w-full max-w-md">
      <label htmlFor="global-patient-search" className="sr-only">
        Find patient by EMR ID, name or phone number
      </label>

      <div className="relative">
        <Search
          aria-hidden="true"
          className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-faint"
        />
        <input
          id="global-patient-search"
          ref={inputRef}
          type="search"
          role="combobox"
          autoComplete="off"
          aria-autocomplete="list"
          aria-expanded={showList}
          aria-controls={showList ? listId : undefined}
          aria-activedescendant={showList && results[active] ? `${listId}-${active}` : undefined}
          placeholder="Find patient by EMR ID, name or phone"
          value={query}
          onChange={(event) => {
            updateQuery(event.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
          className="h-9 w-full rounded-full border border-line-input bg-canvas-alt pl-9 pr-9 text-[0.8125rem] text-ink placeholder:text-ink-faint transition-colors hover:border-ink-faint focus:border-brand-500 focus:bg-canvas focus:outline-none focus:ring-4 focus:ring-brand-500/10"
        />
        {query && (
          <button
            type="button"
            onClick={() => {
              updateQuery("");
              setOpen(false);
              inputRef.current?.focus();
            }}
            aria-label="Clear patient search"
            className="absolute right-2 top-1/2 grid size-6 -translate-y-1/2 place-items-center rounded-full text-ink-faint transition-colors hover:bg-line hover:text-ink"
          >
            <Close className="size-3.5" />
          </button>
        )}
      </div>

      {showList && (
        <div className="absolute left-0 right-0 top-[calc(100%+0.375rem)] z-50 overflow-hidden rounded-xl border border-line bg-canvas shadow-[0_12px_32px_-12px_rgba(12,20,22,0.18)]">
          {results.length === 0 ? (
            <div className="px-4 py-5">
              <p className="text-[0.8125rem] font-medium text-ink">No matching patient</p>
              <p className="mt-1 text-[0.75rem] leading-5 text-ink-faint">
                Check the EMR ID, name or phone number, or create a new record.
              </p>
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  updateQuery("");
                  router.push(
                    `/dashboard/patients?q=${encodeURIComponent(query.trim())}`,
                  );
                }}
                className="mt-3 text-[0.8125rem] font-medium text-brand-700 underline underline-offset-2"
              >
                Go to Find &amp; Create
              </button>
            </div>
          ) : (
            <>
              <ul id={listId} role="listbox" aria-label="Matching patients" className="max-h-80 overflow-y-auto py-1">
                {results.map((patient, index) => (
                  <li
                    key={patient.emrId}
                    id={`${listId}-${index}`}
                    role="option"
                    aria-selected={index === active}
                    onMouseEnter={() => setActive(index)}
                    onMouseDown={(event) => {
                      event.preventDefault();
                      go(patient);
                    }}
                    className={`flex cursor-pointer items-center justify-between gap-3 px-4 py-2 ${
                      index === active ? "bg-brand-50" : ""
                    }`}
                  >
                    <span className="min-w-0">
                      <span className="block truncate text-[0.8125rem] font-medium text-ink">
                        {patient.name}
                      </span>
                      <span className="block truncate font-mono text-[0.6875rem] text-ink-faint">
                        {patient.emrId} · {patient.sex}, {patient.age} yrs · {patient.phone}
                      </span>
                    </span>
                    <StatusBadge status={patient.billingProfile} />
                  </li>
                ))}
              </ul>
              <p className="border-t border-line bg-canvas-alt px-4 py-2 text-[0.6875rem] text-ink-faint">
                {results.length} possible match{results.length === 1 ? "" : "es"} · confirm an
                existing record before creating a new one
              </p>
            </>
          )}
        </div>
      )}
    </div>
  );
}

/**
 * EMR ID, then phone number, then name. Matches are ranked, not just filtered.
 *
 * Phone numbers are compared on digits only and in both stored forms, so
 * `+234 813`, `234813` and `0813` all find the same record.
 */
function search(query: string, patients: PatientRef[]): PatientRef[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];

  const digitsOnly = (value: string) => value.replace(/\D/g, "");
  const phoneQuery = digitsOnly(q);

  const scored: Array<{ patient: PatientRef; score: number }> = [];

  for (const patient of patients) {
    const emr = patient.emrId.toLowerCase();
    const name = patient.name.toLowerCase();
    const phone = digitsOnly(patient.phone);
    // Nigerian numbers are stored internationally; the national form swaps
    // the +234 prefix for a leading zero.
    const national = phone.startsWith("234") ? `0${phone.slice(3)}` : phone;

    const phoneHit =
      phoneQuery.length >= 4 &&
      (phone.includes(phoneQuery) || national.includes(phoneQuery));

    let score = 0;
    if (emr === q) score = 100;
    else if (phone && phoneQuery === phone) score = 95;
    else if (emr.includes(q)) score = 80;
    else if (phoneHit) score = 70;
    else if (name.startsWith(q)) score = 60;
    else if (name.includes(q)) score = 50;
    else if (name.split(" ").some((part) => part.startsWith(q))) score = 40;

    if (score > 0) scored.push({ patient, score });
  }

  return scored
    .sort((a, b) => b.score - a.score || a.patient.name.localeCompare(b.patient.name))
    .slice(0, 8)
    .map((entry) => entry.patient);
}
