import { redirect } from "next/navigation";

/** Keep existing dashboard and patient-profile links working, directing to the live billing queues. */
export default function BillingPage() {
  redirect("/dashboard/fees?tab=queues");
}
