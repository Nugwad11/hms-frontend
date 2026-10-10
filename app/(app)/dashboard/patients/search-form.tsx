import { Search } from "@/components/ui/icons";

/**
 * Plain GET form so a registry search is a shareable URL and works without
 * JavaScript. `defaultValue` keeps the field in step with the current query.
 */
export function PatientSearchForm({ query }: { query: string }) {
  return (
    <form action="/dashboard/patients" method="get" role="search" className="w-full max-w-md">
      <label htmlFor="registry-search" className="sr-only">
        Search by EMR ID, name or phone number
      </label>
      <div className="relative">
        <Search
          aria-hidden="true"
          className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-faint"
        />
        <input
          id="registry-search"
          name="q"
          type="search"
          defaultValue={query}
          placeholder="EMR ID, name or phone number"
          className="h-10 w-full rounded-full border border-line-input bg-canvas pl-9 pr-3 text-[0.875rem] text-ink placeholder:text-ink-faint transition-colors hover:border-ink-faint focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-500/10"
        />
      </div>
    </form>
  );
}
