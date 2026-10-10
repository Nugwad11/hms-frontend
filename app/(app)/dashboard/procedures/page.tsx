import type { Metadata } from "next";
import Link from "next/link";
import { StatusBadge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { PageHeader, MetaPair } from "@/components/dashboard/page-header";
import { PatientLink } from "@/components/dashboard/patient-cell";
import { EmptyState, Panel, PanelHeader, Td, Th } from "@/components/ui/panel";
import { formatDateTime } from "@/lib/format";
import { getProcedures } from "@/lib/procedures";
import type { ProcedureRequest, ProcedureStatus } from "@/lib/types";

/**
 * Procedure.
 *
 * A request names location, business unit, procedure category, procedure name
 * and primary diagnosis, and is billed now or billed later. Status moves
 * Open → Started → Conclude or Cancel; the sub-features of a request only
 * become active once it has been started.
 */
export const metadata: Metadata = {
  title: "Procedures",
};

export default async function ProceduresPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const { status } = await searchParams;
  const procedures = await getProcedures();

  const statuses: ProcedureStatus[] = ["Open", "Started", "Concluded", "Cancelled"];
  const rows = procedures
    .filter((p) => (status ? p.status === status : true))
    .sort((a, b) => {
      const rank = (s: string) => (s === "Started" ? 0 : s === "Open" ? 1 : 2);
      const diff = rank(a.status) - rank(b.status);
      return diff !== 0 ? diff : b.requestedAt.localeCompare(a.requestedAt);
    });

  return (
    <div className="mx-auto max-w-[100rem] space-y-8">
      <PageHeader
        eyebrow="Procedure"
        title="Procedures"
        description="Ordered from the patient's profile or the Procedure module. Resources, consumables, medications used and attachments become available once a request is started."
        meta={
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
            <MetaPair label="Open">
              {procedures.filter((p) => p.status === "Open").length}
            </MetaPair>
            <MetaPair label="Started">
              {procedures.filter((p) => p.status === "Started").length}
            </MetaPair>
            <MetaPair label="Bill later">
              {procedures.filter((p) => p.billing === "Bill Later").length}
            </MetaPair>
          </div>
        }
        actions={
          <button type="button" className={buttonClasses("primary", "sm")}>
            New procedure request
          </button>
        }
      />

      <Panel>
        <PanelHeader
          title="Procedure requests"
          count={rows.length}
          description="Started requests sort first."
          action={
            <div className="flex flex-wrap items-center gap-1.5">
              <FilterPill label="All" href="/dashboard/procedures" active={!status} />
              {statuses.map((option) => (
                <FilterPill
                  key={option}
                  label={option}
                  href={`/dashboard/procedures?status=${option}`}
                  active={status === option}
                />
              ))}
            </div>
          }
        />

        {rows.length === 0 ? (
          <EmptyState title="No procedure requests match this filter" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[60rem] border-collapse text-left text-[0.8125rem]">
              <thead>
                <tr>
                  <Th>Request</Th>
                  <Th>Patient</Th>
                  <Th>Procedure</Th>
                  <Th>Location</Th>
                  <Th>Business unit</Th>
                  <Th>Requested</Th>
                  <Th>Billing</Th>
                  <Th>Status</Th>
                </tr>
              </thead>
              <tbody>
                {rows.map((procedure) => (
                  <tr key={procedure.id} className="hover:bg-canvas-alt/60">
                    <Td className="whitespace-nowrap font-mono text-[0.75rem] text-ink-soft">
                      {procedure.id}
                    </Td>
                    <Td>
                      <PatientLink
                        emrId={procedure.patientEmrId}
                        name={procedure.patientName}
                      />
                    </Td>
                    <Td className="max-w-[16rem]">
                      <span className="block font-medium text-ink">
                        {procedure.procedureName}
                      </span>
                      {procedure.primaryDiagnosis && (
                        <span className="mt-0.5 block text-[0.75rem] text-ink-faint">
                          {procedure.primaryDiagnosis}
                        </span>
                      )}
                    </Td>
                    <Td className="whitespace-nowrap text-ink-soft">{procedure.location}</Td>
                    <Td className="whitespace-nowrap text-ink-soft">
                      {procedure.businessUnit}
                    </Td>
                    <Td className="whitespace-nowrap text-ink-faint">
                      {formatDateTime(procedure.requestedAt)}
                    </Td>
                    <Td>
                      <StatusBadge status={procedure.billing} />
                    </Td>
                    <Td>
                      <StatusBadge status={procedure.status} />
                    </Td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <Panel>
        <PanelHeader
          title="Started request detail"
          description="Resources, consumables, medications used and attachments are active only once a request has been started."
        />
        {procedures
          .filter((p) => p.status === "Started" || p.status === "Concluded")
          .map((procedure: ProcedureRequest) => (
            <div key={procedure.id} className="border-t border-line px-5 py-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-[0.75rem] text-ink-faint">{procedure.id}</span>
                <span className="text-[0.9375rem] font-medium text-ink">
                  {procedure.procedureName}
                </span>
                <StatusBadge status={procedure.status} />
              </div>
              <p className="mt-1 text-[0.75rem] text-ink-faint">
                {procedure.patientName} · {procedure.location} · {procedure.businessUnit}
              </p>

              <div className="mt-4 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                <Detail title="Resources">
                  {procedure.resources && procedure.resources.length > 0 ? (
                    <ul className="space-y-1">
                      {procedure.resources.map((resource) => (
                        <li key={`${resource.role}-${resource.staff}`} className="text-[0.8125rem] text-ink-soft">
                          <span className="text-ink">{resource.staff}</span> — {resource.role}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <Dash />
                  )}
                </Detail>

                <Detail title="Consumables">
                  {procedure.consumables && procedure.consumables.length > 0 ? (
                    <ul className="space-y-1">
                      {procedure.consumables.map((item) => (
                        <li key={item.name} className="text-[0.8125rem] text-ink-soft">
                          {item.name} × {item.quantity}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <Dash />
                  )}
                </Detail>

                <Detail title="Medications used">
                  {procedure.medicationsUsed && procedure.medicationsUsed.length > 0 ? (
                    <ul className="space-y-1">
                      {procedure.medicationsUsed.map((drug) => (
                        <li key={drug} className="text-[0.8125rem] text-ink-soft">
                          {drug}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <Dash />
                  )}
                </Detail>

                <Detail title="Notes and findings">
                  {procedure.notes && procedure.notes.length > 0 ? (
                    <ul className="space-y-2.5">
                      {procedure.notes.map((note) => (
                        <li key={note.id}>
                          <p className="text-[0.6875rem] font-medium uppercase tracking-[0.08em] text-ink-faint">
                            {note.specialty} · {note.type}
                          </p>
                          <p className="mt-0.5 text-[0.8125rem] leading-5 text-ink-soft">
                            {note.body}
                          </p>
                          <p className="mt-0.5 text-[0.6875rem] text-ink-faint">
                            {formatDateTime(note.at)}
                          </p>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <Dash />
                  )}
                </Detail>

                <Detail title="Patient equipment">
                  {procedure.equipment && procedure.equipment.length > 0 ? (
                    <ul className="space-y-1">
                      {procedure.equipment.map((item) => (
                        <li key={item} className="text-[0.8125rem] text-ink-soft">
                          {item}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <Dash />
                  )}
                </Detail>

                <Detail title="Attachments">
                  {procedure.attachments && procedure.attachments.length > 0 ? (
                    <ul className="space-y-1">
                      {procedure.attachments.map((file) => (
                        <li key={file} className="font-mono text-[0.75rem] text-ink-soft">
                          {file}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <Dash />
                  )}
                </Detail>
              </div>
            </div>
          ))}
      </Panel>
    </div>
  );
}

function Detail({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="text-[0.6875rem] font-medium uppercase tracking-[0.09em] text-ink-faint">
        {title}
      </p>
      <div className="mt-1.5">{children}</div>
    </div>
  );
}

const Dash = () => <p className="text-[0.8125rem] text-ink-faint">—</p>;

function FilterPill({
  label,
  href,
  active,
}: {
  label: string;
  href: string;
  active: boolean;
}) {
  return (
    <Link
      href={href}
      aria-current={active ? "true" : undefined}
      className={`rounded-full px-2.5 py-1 text-[0.75rem] font-medium transition-colors ${
        active ? "bg-ink text-canvas" : "bg-canvas-alt text-ink-soft hover:bg-line"
      }`}
    >
      {label}
    </Link>
  );
}
