/**
 * Route loading UI for the workspace.
 *
 * This renders inside the `(app)` layout's `<main>`, so it echoes the page
 * container and the dashboard's own rhythm — a header band, two KPI rows and a
 * pair of panels — rather than a bare spinner.
 *
 * Scope: `loading.tsx` wraps only the page below its segment's layout, so this
 * covers a page's server fetch while the sidebar and topbar stay interactive.
 * The layout's own fetch (session, shell counts, alert feed) is above this
 * boundary; when it fails it is caught by the root `app/error.tsx` instead.
 */
const TILE_KEYS = ["a", "b", "c", "d"];

function Bar({ className = "" }: { className?: string }) {
  return (
    <div
      className={`animate-pulse rounded-full bg-canvas-alt motion-reduce:animate-none ${className}`}
    />
  );
}

function Tile() {
  return (
    <div className="rounded-xl border border-line bg-canvas px-4 py-4">
      <Bar className="h-3 w-24" />
      <Bar className="mt-3 h-6 w-16" />
      <Bar className="mt-3 h-3 w-28" />
    </div>
  );
}

export default function WorkspaceLoading() {
  return (
    <div className="mx-auto max-w-[100rem] space-y-8" aria-busy="true">
      <span role="status" className="sr-only">
        Loading…
      </span>

      <div className="border-b border-line pb-6">
        <Bar className="h-3 w-24" />
        <Bar className="mt-3 h-7 w-64 max-w-full" />
        <Bar className="mt-3 h-4 w-96 max-w-full" />
      </div>

      <div className="space-y-3">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {TILE_KEYS.map((key) => (
            <Tile key={key} />
          ))}
        </div>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {TILE_KEYS.map((key) => (
            <Tile key={`${key}-2`} />
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="h-80 animate-pulse rounded-xl border border-line bg-canvas motion-reduce:animate-none xl:col-span-2" />
        <div className="h-80 animate-pulse rounded-xl border border-line bg-canvas motion-reduce:animate-none" />
      </div>
    </div>
  );
}
