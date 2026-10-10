import Link from "next/link";
import { StatusBadge } from "@/components/ui/badge";
import { ewsBand, ewsFrom } from "@/lib/ews";
import { daysBetween, formatDate } from "@/lib/format";
import type { Bed, VitalReading, Ward } from "@/lib/types";

/**
 * Bed board.
 *
 * One cell per bed, grouped by ward. Bed charge starts at assignment, and the
 * early warning score on each occupied bed is derived from the latest recorded
 * vitals rather than stored by hand.
 */
export function BedBoard({
  wards,
  vitalReadings,
  showEws = true,
}: {
  wards: Ward[];
  vitalReadings: VitalReading[];
  showEws?: boolean;
}) {
  const bedStats = wards.flatMap((ward) => ward.beds);
  const stats = {
    occupied: bedStats.filter((bed) => bed.status === "Occupied").length,
    available: bedStats.filter((bed) => bed.status === "Available").length,
    cleaning: bedStats.filter((bed) => bed.status === "Cleaning").length,
    reserved: bedStats.filter((bed) => bed.status === "Reserved").length,
  };

  return (
    <div>
      <div className="grid grid-cols-2 gap-px border-b border-line bg-line sm:grid-cols-4">
        {[
          { label: "Occupied", value: stats.occupied, tone: "bg-brand-500" },
          { label: "Available", value: stats.available, tone: "bg-success-600" },
          { label: "Cleaning", value: stats.cleaning, tone: "bg-warn-600" },
          { label: "Reserved", value: stats.reserved, tone: "bg-ink-faint" },
        ].map((item) => (
          <div key={item.label} className="bg-canvas px-5 py-3.5">
            <p className="flex items-center gap-1.5 text-[0.6875rem] font-medium uppercase tracking-[0.09em] text-ink-faint">
              <span aria-hidden="true" className={`size-1.5 rounded-full ${item.tone}`} />
              {item.label}
            </p>
            <p className="mt-1 text-xl font-semibold tabular-nums tracking-[-0.02em] text-ink">
              {item.value}
            </p>
          </div>
        ))}
      </div>

      {wards.map((ward) => (
        <section key={ward.name}>
          <h3 className="border-b border-line bg-canvas-alt px-5 py-2 text-[0.75rem] font-semibold uppercase tracking-[0.09em] text-ink-soft">
            {ward.name}
          </h3>
          <ul className="grid grid-cols-1 gap-px bg-line sm:grid-cols-2 xl:grid-cols-3">
            {ward.beds.map((bed) => {
              const latest = bed.patientEmrId
                ? vitalReadings
                    .filter((v) => v.patientEmrId === bed.patientEmrId)
                    .sort((a, b) => new Date(b.recordedAt).getTime() - new Date(a.recordedAt).getTime())[0]
                : undefined;
              const ews = latest ? ewsFrom(latest) : undefined;

              return (
                <li key={bed.id} className="bg-canvas">
                  {bed.status === "Occupied" && bed.patientEmrId ? (
                    <Link
                      href={`/dashboard/patients/${encodeURIComponent(bed.patientEmrId)}?tab=vitals`}
                      className="block px-5 py-3.5 transition-colors hover:bg-canvas-alt"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="flex items-center gap-2 text-[0.8125rem] font-medium text-ink">
                            <span className="truncate">{bed.patientEmrId}</span>
                          </p>
                          <p className="mt-0.5 font-mono text-[0.6875rem] text-ink-faint">
                            {bed.label} · {bed.patientEmrId}
                          </p>
                        </div>
                        {showEws && ews && (
                          <StatusBadge status={ews.label}>{ews.score}</StatusBadge>
                        )}
                      </div>
                      <p className="mt-2 text-[0.75rem] text-ink-soft">{bed.consultant ?? "Consultant not assigned"}</p>
                      {bed.admittedAt && (
                        <p className="mt-0.5 text-[0.75rem] text-ink-faint">
                          Admitted {formatDate(bed.admittedAt)} ·{" "}
                          {Math.max(0, daysBetween(bed.admittedAt.slice(0, 10), new Date().toISOString().slice(0, 10)))} day(s)
                        </p>
                      )}
                    </Link>
                  ) : (
                    <div className="px-5 py-3.5">
                      <div className="flex items-start justify-between gap-3">
                        <p className="font-mono text-[0.8125rem] font-medium text-ink">
                          {bed.label}
                        </p>
                        <StatusBadge status={bed.status} />
                      </div>
                      <p className="mt-2 text-[0.75rem] text-ink-faint">
                        {bed.status === "Available"
                          ? "Ready for assignment. Bed charge starts on assignment."
                          : bed.status === "Cleaning"
                            ? "Awaiting turnover cleaning."
                            : "Held for an expected admission."}
                      </p>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}

/** Highest-scoring occupied beds, used to prioritise the observation round. */
export function HighestRiskBeds({
  wards,
  vitalReadings,
  limit = 3,
}: {
  wards: Ward[];
  vitalReadings: VitalReading[];
  limit?: number;
}) {
  const occupied = wards
    .flatMap((ward) => ward.beds)
    .filter((bed) => bed.status === "Occupied" && bed.patientEmrId);

  const scored = occupied
    .map((bed) => {
      const latest = vitalReadings
        .filter((reading) => reading.patientEmrId === bed.patientEmrId)
        .sort((a, b) => new Date(b.recordedAt).getTime() - new Date(a.recordedAt).getTime())[0];
      return { bed, ews: latest ? ewsFrom(latest) : null };
    })
    .filter((entry): entry is { bed: Bed; ews: NonNullable<ReturnType<typeof ewsBand>> } => entry.ews !== null)
    .sort((a, b) => b.ews.score - a.ews.score)
    .slice(0, limit);

  if (scored.length === 0) return null;

  return (
    <ul className="divide-y divide-line">
      {scored.map(({ bed, ews }) => (
        <li key={bed.id}>
          <Link
            href={`/dashboard/patients/${encodeURIComponent(bed.patientEmrId!)}?tab=vitals`}
            className="flex items-center gap-3 px-5 py-3 transition-colors hover:bg-canvas-alt"
          >
            <span
              className={`grid size-9 shrink-0 place-items-center rounded-full text-[0.8125rem] font-semibold tabular-nums ${
                ews.level >= 2
                  ? "bg-danger-50 text-danger-700 ring-1 ring-inset ring-danger-200"
                  : "bg-warn-50 text-warn-700 ring-1 ring-inset ring-warn-200"
              }`}
            >
              {ews.score}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[0.8125rem] font-medium text-ink">
                {bed.patientEmrId}
              </span>
              <span className="block truncate text-[0.75rem] text-ink-faint">
                {bed.ward} · {bed.label} · {ews.label}
              </span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
