import { redirect } from "next/navigation";

/** Keep existing dashboard and patient-profile links working after the Fees rename. */
export default function BillingPage() {
  redirect("/dashboard/fees");
}
