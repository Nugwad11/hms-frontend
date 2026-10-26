"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Search } from "@/components/ui/icons";
import type { PatientRef } from "@/lib/patients";

const inputClasses =
  "w-full rounded-lg border border-line-input bg-canvas py-2 pl-9 pr-3 text-sm text-ink placeholder:text-ink-faint focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-500/10 disabled:bg-canvas-alt";

export function PatientEmrSearchInput({
  id,
  name,
  value,
  onChange,
  onSelect,
  required = false,
  disabled = false,
  placeholder = "Search by EMR ID, name or phone",
  className = inputClasses,
}: {
  id: string;
  name?: string;
  value: string;
  onChange: (value: string) => void;
  onSelect?: (patient: PatientRef) => void;
  required?: boolean;
  disabled?: boolean;
  placeholder?: string;
  className?: string;
}) {
  const [results, setResults] = useState<PatientRef[]>([]);
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const listId = useId();

  useEffect(() => {
    function closeOnOutsideClick(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", closeOnOutsideClick);
    return () => document.removeEventListener("mousedown", closeOnOutsideClick);
  }, []);

  useEffect(() => {
    const query = value.trim();
    if (query.length < 2 || !open) return;

    const controller = new AbortController();
    const timer = setTimeout(() => {
      fetch(`/api/patient-search?q=${encodeURIComponent(query)}`, {
        cache: "no-store",
        signal: controller.signal,
      })
        .then(async (response) => {
          if (!response.ok) throw new Error("Patient search is unavailable right now.");
          return (await response.json()) as { data: PatientRef[] };
        })
        .then(({ data }) => {
          setResults(data);
          setActiveIndex(0);
          setSearchError(null);
          setSearching(false);
        })
        .catch((error: unknown) => {
          if (error instanceof Error && error.name === "AbortError") return;
          setResults([]);
          setSearchError("Patient search is unavailable right now.");
          setSearching(false);
        });
    }, 200);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [value, open]);

  function updateValue(next: string) {
    onChange(next);
    setOpen(true);
    setActiveIndex(0);
    setResults([]);
    setSearchError(null);
    setSearching(next.trim().length >= 2);
  }

  function choose(patient: PatientRef) {
    onChange(patient.emrId);
    onSelect?.(patient);
    setResults([]);
    setSearching(false);
    setOpen(false);
  }

  const showList = open && value.trim().length >= 2;

  function handleKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape") {
      setOpen(false);
    } else if (showList && results.length > 0 && event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((index) => (index + 1) % results.length);
    } else if (showList && results.length > 0 && event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((index) => (index - 1 + results.length) % results.length);
    } else if (showList && event.key === "Enter" && results[activeIndex]) {
      event.preventDefault();
      choose(results[activeIndex]);
    }
  }

  return (
    <div ref={rootRef} className="relative">
      <Search
        aria-hidden="true"
        className="pointer-events-none absolute left-3 top-2.5 size-4 text-ink-faint"
      />
      <input
        id={id}
        name={name}
        type="search"
        role="combobox"
        autoComplete="off"
        aria-autocomplete="list"
        aria-expanded={showList}
        aria-controls={showList ? listId : undefined}
        aria-activedescendant={
          showList && results[activeIndex] ? `${listId}-option-${activeIndex}` : undefined
        }
        placeholder={placeholder}
        pattern="EMR/[0-9]{2}/[0-9]{2}/[0-9]{4}"
        title="Choose a patient from search results or enter an EMR ID in the format EMR/YY/MM/NNNN."
        required={required}
        disabled={disabled}
        value={value}
        onChange={(event) => updateValue(event.target.value)}
        onFocus={() => {
          setOpen(true);
          if (value.trim().length >= 2) setSearching(true);
        }}
        onKeyDown={handleKeyDown}
        className={className}
      />
      {showList && (
        <div
          id={listId}
          role="listbox"
          aria-label="Matching patients"
          className="absolute left-0 right-0 top-[calc(100%+0.375rem)] z-50 max-h-72 overflow-y-auto rounded-xl border border-line bg-canvas py-1 shadow-lg"
        >
          {searching ? (
            <p className="px-4 py-3 text-xs text-ink-faint">Searching patients…</p>
          ) : searchError ? (
            <p role="alert" className="px-4 py-3 text-xs text-danger-700">{searchError}</p>
          ) : results.length === 0 ? (
            <p className="px-4 py-3 text-xs text-ink-faint">No matching patient found.</p>
          ) : (
            results.map((patient, index) => (
              <button
                key={patient.emrId}
                id={`${listId}-option-${index}`}
                type="button"
                role="option"
                aria-selected={index === activeIndex}
                onMouseEnter={() => setActiveIndex(index)}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => choose(patient)}
                className={`flex w-full flex-col px-4 py-2 text-left hover:bg-brand-50 ${
                  index === activeIndex ? "bg-brand-50" : ""
                }`}
              >
                <span className="text-sm font-medium text-ink">{patient.name}</span>
                <span className="font-mono text-xs text-ink-faint">
                  {patient.emrId} · {patient.sex}, {patient.age} yrs
                  {patient.phone ? ` · ${patient.phone}` : ""}
                </span>
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}
