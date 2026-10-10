import type { Metadata } from "next";
import { StatusBadge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { PageHeader, MetaPair } from "@/components/dashboard/page-header";
import { Panel, PanelHeader } from "@/components/ui/panel";
import { formatDate, formatDateTime } from "@/lib/format";
import { getPatient, referralCompanies, referrals } from "@/lib/mock-data";

/**
 * Referral module.
 *
 * A referral names a company and the referrer at that company. Referral
 * companies are also the source of the "referred by" and "referral company"
 * fields on appointments, encounters and medical reports.
 */
export const metadata: Metadata = {
  title: "Referrals",
};

export default async function ReferralsPage() {
  const companyCounts = new Map<string, number>();
  for (const referral of referrals) {
    companyCounts.set(referral.companyName, (companyCounts.get(referral.companyName) ?? 0) + 1);
  }

  const referredPatients = ["EMR/16/05/0003", "EMR/16/05/0002", "EMR/16/05/0007"];

  return (
    <div className="mx-auto max-w-[100rem] space-y-8">
      <PageHeader
        eyebrow="Referral"
        title="Referrals"
        description="Referral companies and the referrers registered against them. A company here can be selected as the referring company on an appointment, encounter or medical report."
        meta={
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
            <MetaPair label="Companies">{referralCompanies.length}</MetaPair>
            <MetaPair label="Referrers">{referrals.length}</MetaPair>
          </div>
        }
        actions={
          <button type="button" className={buttonClasses("primary", "sm")}>
            Add referral company
          </button>
        }
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Panel>
          <PanelHeader
            title="Referral companies"
            count={referralCompanies.length}
            description="Contact details for each company."
          />
          <ul className="divide-y divide-line">
            {referralCompanies.map((company) => (
              <li key={company.id} className="px-5 py-3.5">
                <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                  <p className="text-[0.875rem] font-medium text-ink">{company.name}</p>
                  <span className="text-[0.75rem] text-ink-faint">
                    {companyCounts.get(company.name) ?? 0} referrer
                    {(companyCounts.get(company.name) ?? 0) === 1 ? "" : "s"}
                  </span>
                </div>
                <p className="mt-1 text-[0.8125rem] text-ink-soft">{company.contactPerson}</p>
                <p className="mt-0.5 text-[0.75rem] text-ink-faint">
                  {company.phone} · {company.email}
                </p>
                {company.address && (
                  <p className="mt-0.5 text-[0.75rem] text-ink-faint">{company.address}</p>
                )}
              </li>
            ))}
          </ul>
        </Panel>

        <Panel>
          <PanelHeader
            title="Referrers"
            count={referrals.length}
            description="Each referrer recorded against a company."
          />
          <ul className="divide-y divide-line">
            {referrals.map((referral) => (
              <li
                key={referral.id}
                className="flex flex-wrap items-center gap-x-4 gap-y-1 px-5 py-3"
              >
                <span className="min-w-0 flex-1">
                  <span className="block text-[0.8125rem] font-medium text-ink">
                    {referral.referrerName}
                  </span>
                  <span className="block text-[0.75rem] text-ink-faint">
                    {referral.companyName} · {referral.phone}
                  </span>
                </span>
                <span className="text-[0.75rem] text-ink-faint">
                  {formatDate(referral.createdAt)}
                </span>
              </li>
            ))}
          </ul>
        </Panel>
      </div>

      <Panel>
        <PanelHeader
          title="Inbound referrals"
          count={referredPatients.length}
          description="Patients at this facility who arrived on a referral from another company."
        />
        <ul className="divide-y divide-line">
          {referredPatients.map((emrId) => {
            const patient = getPatient(emrId);
            if (!patient) return null;
            return (
              <li key={emrId} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-5 py-3">
                <a
                  href={`/dashboard/patients/${encodeURIComponent(emrId)}`}
                  className="text-[0.8125rem] font-medium text-ink underline-offset-2 hover:text-brand-700 hover:underline"
                >
                  {patient.firstName} {patient.lastName}
                  <span className="mt-0.5 block font-mono text-[0.6875rem] text-ink-faint">
                    {patient.emrId}
                  </span>
                </a>
                <StatusBadge status="Awaiting approval">External</StatusBadge>
                <span className="ml-auto text-[0.75rem] text-ink-faint">
                  Registered {formatDateTime(patient.registeredAt)}
                </span>
              </li>
            );
          })}
        </ul>
      </Panel>
    </div>
  );
}
