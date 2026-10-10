import type { Metadata } from "next";
import { buttonClasses } from "@/components/ui/button";
import { Panel, PanelHeader, Td, Th } from "@/components/ui/panel";
import { Meter } from "@/components/dashboard/queue";
import { daysBetween, formatDateTime } from "@/lib/format";
import { getPhysiotherapySessions } from "@/lib/physiotherapy";

/**
 * Physiotherapy.
 *
 * Each registration carries a registration ID and the number of sessions still
 * available on the patient's plan.
 */
export const metadata: Metadata = {
  title: "Physiotherapy",
};

export default async function PhysiotherapyPage() {
  const sessions = await getPhysiotherapySessions();
  const today = new Date().toISOString().slice(0, 10);
  const todayStart = new Date(`${today}T00:00:00.000Z`).getTime();

  const active = sessions.filter((s) => new Date(s.bookedAt).getTime() >= todayStart);
  const past = sessions.filter((s) => new Date(s.bookedAt).getTime() < todayStart);
  const totalRemaining = sessions.reduce((sum, s) => sum + s.sessionsAvailable, 0);

  return (
    <div className="mx-auto max-w-[100rem] space-y-8">
      <div className="flex flex-col gap-4 border-b border-line pb-6 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-[0.6875rem] font-medium uppercase tracking-[0.12em] text-brand-700">
            Physiotherapy
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-[-0.02em] text-ink">
            Physiotherapy sessions
          </h1>
          <p className="mt-1.5 max-w-2xl text-[0.875rem] leading-6 text-ink-faint">
            Registrations track the sessions remaining on each patient&apos;s plan. A session
            count of zero means the plan has been used and the patient has been discharged with a
            home programme.
          </p>
        </div>
        <button type="button" className={buttonClasses("primary", "sm")}>
          New physiotherapy registration
        </button>
      </div>

      <Panel>
        <PanelHeader
          title="Upcoming sessions"
          count={active.length}
          description="Booked today or later."
        />
        <div className="overflow-x-auto">
          <table className="w-full min-w-[48rem] border-collapse text-left text-[0.8125rem]">
            <thead>
              <tr>
                <Th>Registration</Th>
                <Th>Patient</Th>
                <Th>Booked</Th>
                <Th className="min-w-[10rem]">Sessions available</Th>
                <Th>Notes</Th>
              </tr>
            </thead>
            <tbody>
              {active.map((session) => (
                <tr key={session.id} className="hover:bg-canvas-alt/60">
                  <Td className="whitespace-nowrap font-mono text-[0.75rem] text-ink-soft">
                    {session.id}
                  </Td>
                  <Td>
                    <a
                      href={`/dashboard/patients/${encodeURIComponent(session.patientEmrId)}?tab=physiotherapy`}
                      className="font-medium text-ink underline-offset-2 hover:text-brand-700 hover:underline"
                    >
                      {session.patientName}
                      <span className="mt-0.5 block font-mono text-[0.6875rem] text-ink-faint">
                        {session.patientEmrId}
                      </span>
                    </a>
                  </Td>
                  <Td className="whitespace-nowrap text-ink-soft">
                    {formatDateTime(session.bookedAt)}
                  </Td>
                  <Td>
                    <p className="mb-1.5 text-[0.8125rem] tabular-nums text-ink">
                      {session.sessionsAvailable}
                    </p>
                    <Meter
                      value={session.sessionsAvailable}
                      max={Math.max(session.sessionsAvailable, 10)}
                      tone={session.sessionsAvailable === 0 ? "neutral" : "brand"}
                    />
                  </Td>
                  <Td className="max-w-[20rem] text-ink-faint">{session.notes ?? "—"}</Td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>

      <Panel>
        <PanelHeader
          title="Past sessions"
          count={past.length}
          description="Completed or discharged sessions."
        />
        <div className="overflow-x-auto">
          <table className="w-full min-w-[48rem] border-collapse text-left text-[0.8125rem]">
            <thead>
              <tr>
                <Th>Registration</Th>
                <Th>Patient</Th>
                <Th>Booked</Th>
                <Th align="right">Days ago</Th>
                <Th align="right">Sessions left</Th>
                <Th>Notes</Th>
              </tr>
            </thead>
            <tbody>
              {past.map((session) => (
                <tr key={session.id} className="hover:bg-canvas-alt/60">
                  <Td className="whitespace-nowrap font-mono text-[0.75rem] text-ink-soft">
                    {session.id}
                  </Td>
                  <Td>
                    <a
                      href={`/dashboard/patients/${encodeURIComponent(session.patientEmrId)}?tab=physiotherapy`}
                      className="font-medium text-ink underline-offset-2 hover:text-brand-700 hover:underline"
                    >
                      {session.patientName}
                      <span className="mt-0.5 block font-mono text-[0.6875rem] text-ink-faint">
                        {session.patientEmrId}
                      </span>
                    </a>
                  </Td>
                  <Td className="whitespace-nowrap text-ink-soft">
                    {formatDateTime(session.bookedAt)}
                  </Td>
                  <Td align="right" className="tabular-nums text-ink-faint">
                    {daysBetween(
                      new Date(session.bookedAt).toISOString().slice(0, 10),
                      today,
                    )}
                  </Td>
                  <Td align="right" className="tabular-nums text-ink">
                    {session.sessionsAvailable}
                  </Td>
                  <Td className="max-w-[20rem] text-ink-faint">{session.notes ?? "—"}</Td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>

      <p className="text-[0.8125rem] text-ink-faint">
        {totalRemaining} sessions remain across {sessions.length} registrations.
      </p>
    </div>
  );
}
