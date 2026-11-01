import type { Metadata } from "next";
import { serverApiFetch } from "@/lib/api-server";
import type { Referral, ReferralCompany } from "@/lib/types";
import { ReferralsClient } from "./referrals-client";

export const metadata: Metadata = {
  title: "Referrals & Partners",
};

export default async function ReferralsPage() {
  let referrals: Referral[] = [];
  let companies: ReferralCompany[] = [];

  try {
    const [referralsRes, companiesRes] = await Promise.all([
      serverApiFetch<Referral[]>("/referrals"),
      serverApiFetch<ReferralCompany[]>("/referral-companies"),
    ]);
    referrals = referralsRes || [];
    companies = companiesRes || [];
  } catch (error) {
    console.error("Failed to load referrals:", error);
  }

  return (
    <ReferralsClient
      initialReferrals={referrals}
      initialCompanies={companies}
    />
  );
}
