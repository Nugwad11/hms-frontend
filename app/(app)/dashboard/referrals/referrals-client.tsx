"use client";

import { useState } from "react";
import type { Referral, ReferralCompany } from "@/lib/types";
import { formatDate } from "@/lib/format";
import { extractClinicalData } from "@/lib/referrals";
import { StatusBadge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { Panel, PanelHeader } from "@/components/ui/panel";
import { PageHeader, MetaPair } from "@/components/dashboard/page-header";
import { OutboundReferralModal } from "@/components/dashboard/outbound-referral-modal";
import { AddReferralCompanyModal } from "@/components/dashboard/add-referral-company-modal";
import { ReferralSlipModal } from "@/components/dashboard/referral-slip-modal";

export function ReferralsClient({
  initialReferrals,
  initialCompanies,
}: {
  initialReferrals: Referral[];
  initialCompanies: ReferralCompany[];
}) {
  const [activeTab, setActiveTab] = useState<"outbound" | "inbound" | "companies">("outbound");
  const [referrals, setReferrals] = useState<Referral[]>(initialReferrals);
  const [companies, setCompanies] = useState<ReferralCompany[]>(initialCompanies);

  const [createOutboundOpen, setCreateOutboundOpen] = useState(false);
  const [addCompanyOpen, setAddCompanyOpen] = useState(false);
  const [selectedReferralForSlip, setSelectedReferralForSlip] = useState<Referral | null>(null);

  const [searchFilter, setSearchFilter] = useState("");

  // Separate referrals that have patients (outbound initiated from hospital)
  // vs inbound referrals from external sources
  const outboundReferrals = referrals.filter((r) => Boolean(r.patient) || Boolean(r.reason));
  const inboundReferrals = referrals.filter((r) => !r.patient && !r.reason);

  const filteredOutbound = outboundReferrals.filter((r) => {
    if (!searchFilter.trim()) return true;
    const q = searchFilter.toLowerCase();
    const patName = r.patient ? `${r.patient.firstName} ${r.patient.lastName}`.toLowerCase() : "";
    const emrId = r.patient?.emrId.toLowerCase() || "";
    const comp = r.companyName.toLowerCase();
    const reason = r.reason?.toLowerCase() || "";
    return patName.includes(q) || emrId.includes(q) || comp.includes(q) || reason.includes(q);
  });

  const filteredCompanies = companies.filter((c) => {
    if (!searchFilter.trim()) return true;
    const q = searchFilter.toLowerCase();
    return (
      c.name.toLowerCase().includes(q) ||
      c.contactPerson.toLowerCase().includes(q) ||
      c.phone.toLowerCase().includes(q)
    );
  });

  return (
    <div className="mx-auto max-w-[100rem] space-y-8">
      <PageHeader
        eyebrow="Referral Network"
        title="Patient Referrals & Partner Directory"
        description="Manage clinical transfers, outbound referrals with vital signs & clinical summaries, and active healthcare partner companies."
        meta={
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
            <MetaPair label="Outbound Referrals">{outboundReferrals.length}</MetaPair>
            <MetaPair label="Inbound Leads">{inboundReferrals.length}</MetaPair>
            <MetaPair label="Partner Facilities">{companies.length}</MetaPair>
          </div>
        }
        actions={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setAddCompanyOpen(true)}
              className={buttonClasses("secondary", "sm")}
            >
              Add Partner Facility
            </button>
            <button
              type="button"
              onClick={() => setCreateOutboundOpen(true)}
              className={buttonClasses("primary", "sm")}
            >
              + Create Outbound Referral
            </button>
          </div>
        }
      />

      {/* Tabs navigation & Search */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-line pb-4">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => {
              setActiveTab("outbound");
              setSearchFilter("");
            }}
            className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
              activeTab === "outbound"
                ? "bg-brand-50 text-brand-700 shadow-sm"
                : "text-ink-soft hover:bg-canvas-alt hover:text-ink"
            }`}
          >
            Outbound Referrals ({outboundReferrals.length})
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab("inbound");
              setSearchFilter("");
            }}
            className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
              activeTab === "inbound"
                ? "bg-brand-50 text-brand-700 shadow-sm"
                : "text-ink-soft hover:bg-canvas-alt hover:text-ink"
            }`}
          >
            Inbound Referrals ({inboundReferrals.length})
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab("companies");
              setSearchFilter("");
            }}
            className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
              activeTab === "companies"
                ? "bg-brand-50 text-brand-700 shadow-sm"
                : "text-ink-soft hover:bg-canvas-alt hover:text-ink"
            }`}
          >
            Partner Hospitals & Companies ({companies.length})
          </button>
        </div>

        <div className="w-full sm:w-72">
          <input
            type="text"
            placeholder="Filter list..."
            value={searchFilter}
            onChange={(e) => setSearchFilter(e.target.value)}
            className="w-full rounded-lg border border-line-input bg-canvas px-3 py-1.5 text-xs text-ink placeholder:text-ink-faint focus:border-brand-500 focus:outline-none"
          />
        </div>
      </div>

      {/* TAB 1: OUTBOUND REFERRALS */}
      {activeTab === "outbound" && (
        <Panel>
          <PanelHeader
            title="Outbound Clinical Referrals"
            count={filteredOutbound.length}
            description="Patients transferred or referred outward to specialist hospitals and partner facilities with vitals, diagnosis, and prescription details."
          />
          {filteredOutbound.length === 0 ? (
            <div className="p-8 text-center text-ink-faint text-xs">
              No outbound referrals match your query. Click "+ Create Outbound Referral" to refer a patient.
            </div>
          ) : (
            <ul className="divide-y divide-line">
              {filteredOutbound.map((ref) => {
                const { cleanReason, clinicalData } = extractClinicalData(ref.reason);
                const hasVitals = Boolean(clinicalData?.vitals);
                const hasRx = Boolean(clinicalData?.prescriptions);

                return (
                  <li
                    key={ref.id}
                    className="flex flex-col gap-3 p-5 transition-colors hover:bg-canvas-alt/30 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        {ref.patient ? (
                          <a
                            href={`/dashboard/patients/${encodeURIComponent(ref.patient.emrId)}`}
                            className="font-semibold text-sm text-ink underline-offset-2 hover:text-brand-700 hover:underline"
                          >
                            {ref.patient.firstName} {ref.patient.lastName}
                          </a>
                        ) : (
                          <span className="font-semibold text-sm text-ink">External Transfer</span>
                        )}

                        {ref.patient?.emrId && (
                          <span className="font-mono text-xs text-ink-faint">
                            ({ref.patient.emrId})
                          </span>
                        )}

                        <span className="rounded-full bg-brand-50 px-2 py-0.5 text-[10px] font-semibold text-brand-700">
                          To: {ref.companyName}
                        </span>

                        {cleanReason.includes("Emergency") && (
                          <StatusBadge status="Cancelled">Emergency</StatusBadge>
                        )}
                        {cleanReason.includes("Urgent") && (
                          <StatusBadge status="Awaiting approval">Urgent</StatusBadge>
                        )}
                      </div>

                      <p className="text-xs text-ink-soft line-clamp-2">
                        {cleanReason || "Clinical referral transfer"}
                      </p>

                      <div className="flex flex-wrap items-center gap-3 text-[11px] text-ink-faint pt-1">
                        <span>Referrer: {ref.referrerName}</span>
                        <span>·</span>
                        <span>Date: {formatDate(ref.createdAt)}</span>
                        {hasVitals && (
                          <>
                            <span>·</span>
                            <span className="text-emerald-700 font-medium">✓ Vitals Attached</span>
                          </>
                        )}
                        {hasRx && (
                          <>
                            <span>·</span>
                            <span className="text-brand-700 font-medium">✓ Prescriptions Attached</span>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 sm:self-center">
                      <button
                        type="button"
                        onClick={() => setSelectedReferralForSlip(ref)}
                        className={buttonClasses("secondary", "sm")}
                      >
                        📄 View Slip
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Panel>
      )}

      {/* TAB 2: INBOUND REFERRALS */}
      {activeTab === "inbound" && (
        <Panel>
          <PanelHeader
            title="Inbound Referrals Ledger"
            count={inboundReferrals.length}
            description="External healthcare referrers and corporate partners who sent patients to this hospital."
          />
          {inboundReferrals.length === 0 ? (
            <div className="p-8 text-center text-ink-faint text-xs">
              No inbound referrals registered yet.
            </div>
          ) : (
            <ul className="divide-y divide-line">
              {inboundReferrals.map((ref) => (
                <li
                  key={ref.id}
                  className="flex flex-wrap items-center gap-x-4 gap-y-1 px-5 py-3.5"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block text-[0.875rem] font-medium text-ink">
                      {ref.referrerName}
                    </span>
                    <span className="block text-[0.75rem] text-ink-faint">
                      {ref.companyName} · {ref.phone}
                    </span>
                  </span>
                  <span className="text-[0.75rem] text-ink-faint">
                    Recorded {formatDate(ref.createdAt)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      )}

      {/* TAB 3: REFERRAL COMPANIES / PARTNERS */}
      {activeTab === "companies" && (
        <Panel>
          <PanelHeader
            title="Partner Healthcare Companies & Hospitals"
            count={filteredCompanies.length}
            description="Directory of affiliated clinics, referral hospitals, diagnostics networks, and corporate partners."
          />
          {filteredCompanies.length === 0 ? (
            <div className="p-8 text-center text-ink-faint text-xs">
              No referral companies found. Click "Add Partner Facility" to register one.
            </div>
          ) : (
            <ul className="divide-y divide-line">
              {filteredCompanies.map((company) => (
                <li key={company.id} className="px-5 py-4">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                    <p className="text-[0.875rem] font-semibold text-ink">{company.name}</p>
                    <span className="text-[0.75rem] font-mono text-ink-faint">
                      ID: {company.id.slice(0, 8)}
                    </span>
                  </div>
                  <p className="mt-1 text-[0.8125rem] text-ink-soft">
                    Contact: <span className="font-medium text-ink">{company.contactPerson}</span>
                  </p>
                  <p className="mt-0.5 text-[0.75rem] text-ink-faint">
                    {company.phone} · {company.email}
                  </p>
                  {company.address && (
                    <p className="mt-0.5 text-[0.75rem] text-ink-faint">
                      📍 {company.address}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          )}
        </Panel>
      )}

      {/* Action Modals */}
      <OutboundReferralModal
        open={createOutboundOpen}
        onClose={() => setCreateOutboundOpen(false)}
        onSuccess={() => {
          // Trigger page reload to refresh server data
          window.location.reload();
        }}
      />

      <AddReferralCompanyModal
        open={addCompanyOpen}
        onClose={() => setAddCompanyOpen(false)}
        onSuccess={() => {
          window.location.reload();
        }}
      />

      <ReferralSlipModal
        referral={selectedReferralForSlip}
        open={Boolean(selectedReferralForSlip)}
        onClose={() => setSelectedReferralForSlip(null)}
      />
    </div>
  );
}
