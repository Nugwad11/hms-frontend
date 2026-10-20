import type { Metadata } from "next";
import { PageHeader } from "@/components/dashboard/page-header";
import { serverApiFetch } from "@/lib/api-server";
import { ShiftsClient, type ShiftRecord, type StaffOption } from "./shifts-client";
import type { DepartmentRecord } from "@/lib/departments";

export const metadata: Metadata = {
  title: "Staff Shift Manager",
};

interface AdminUserSummary {
  id: string;
  firstName: string;
  lastName: string;
  displayName: string;
  email: string;
  staffNumber: string | null;
  department: { id: string; name: string } | null;
}

export default async function AdminShiftsPage() {
  const [departments, users, shifts] = await Promise.all([
    serverApiFetch<DepartmentRecord[]>("/admin/departments").catch(() => []),
    serverApiFetch<AdminUserSummary[]>("/admin/users?limit=100").catch(() => []),
    serverApiFetch<ShiftRecord[]>("/admin/shifts").catch(() => []),
  ]);

  const staffList: StaffOption[] = users.map((u) => ({
    id: u.id,
    name: u.displayName || `${u.firstName} ${u.lastName}`,
    email: u.email,
    staffNumber: u.staffNumber,
    departmentId: u.department?.id ?? null,
  }));

  return (
    <div className="mx-auto max-w-[100rem] space-y-8">
      <PageHeader
        eyebrow="Administration"
        title="Staff Shift Manager"
        description="Schedule duty rosters, assign shifts (Morning, Afternoon, Night, 24h On-Call), and monitor staff coverage across hospital departments."
      />

      <ShiftsClient
        departments={departments}
        staffList={staffList}
        initialShifts={shifts}
      />
    </div>
  );
}
