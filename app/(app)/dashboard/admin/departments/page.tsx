import type { Metadata } from "next";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { PageHeader } from "@/components/dashboard/page-header";
import { EmptyState, Panel, PanelHeader, Td, Th } from "@/components/ui/panel";
import { formatDate, formatNumber } from "@/lib/format";
import { serverApiFetch } from "@/lib/api-server";
import {
  AddDepartmentButton,
  EditDepartmentButton,
} from "@/components/dashboard/department-modal";
import { BulkUploadDepartmentsButton } from "@/components/dashboard/bulk-upload-departments-modal";
import { AssignStaffButton } from "@/components/dashboard/assign-staff-modal";
import type { DepartmentRecord } from "@/lib/departments";

export const metadata: Metadata = {
  title: "Departments",
};

export default async function AdminDepartmentsPage({
  searchParams,
}: {
  searchParams: Promise<{ search?: string }>;
}) {
  const { search } = await searchParams;
  const query = (search ?? "").trim();
  const departments = await serverApiFetch<DepartmentRecord[]>("/admin/departments");
  const filteredDepartments = query
    ? departments.filter((department) => {
        const haystack = `${department.name} ${department.code ?? ""} ${department.description ?? ""}`.toLowerCase();
        return haystack.includes(query.toLowerCase());
      })
    : departments;

  const activeCount = departments.filter((department) => department.active).length;
  const inactiveCount = departments.filter((department) => !department.active).length;

  return (
    <div className="mx-auto max-w-[100rem] space-y-8">
      <PageHeader
        eyebrow="Administration"
        title="Departments"
        description="Manage hospital departments, their codes and the staff assigned to each unit."
        meta={
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
            <div className="text-sm text-ink-soft">
              <span className="font-medium text-ink">{formatNumber(departments.length)}</span> total
            </div>
            <div className="text-sm text-ink-soft">
              <span className="font-medium text-ink">{formatNumber(activeCount)}</span> active
            </div>
            <div className="text-sm text-ink-soft">
              <span className="font-medium text-ink">{formatNumber(inactiveCount)}</span> inactive
            </div>
          </div>
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <BulkUploadDepartmentsButton />
            <AddDepartmentButton />
          </div>
        }
      />

      <Panel>
        <PanelHeader
          title={query ? `Matches for “${query}”` : "All departments"}
          count={filteredDepartments.length}
          description="Search by name, code or description."
        />

        <div className="flex flex-col gap-3 border-b border-line px-4 pb-4 pt-2 md:flex-row md:items-center md:justify-between">
          <form method="get" className="flex w-full max-w-md gap-2">
            <input
              name="search"
              defaultValue={query}
              placeholder="Search departments"
              className="w-full rounded-md border border-line bg-canvas px-3 py-2 text-sm text-ink outline-none ring-0"
            />
            <button type="submit" className={buttonClasses("secondary", "sm")}>
              Search
            </button>
          </form>

          {query ? (
            <Link href="/dashboard/admin/departments" className={buttonClasses("ghost", "sm")}>
              Clear
            </Link>
          ) : null}
        </div>

        {filteredDepartments.length === 0 ? (
          <EmptyState
            title="No departments found"
            description={query ? `No department matches “${query}”.` : "No departments are configured for this facility yet."}
            action={
              query ? (
                <Link href="/dashboard/admin/departments" className={buttonClasses("primary", "sm")}>
                  Clear filter
                </Link>
              ) : (
                <AddDepartmentButton label="Add first department" />
              )
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[56rem] border-collapse text-left text-[0.8125rem]">
              <thead>
                <tr>
                  <Th>Department</Th>
                  <Th>Code</Th>
                  <Th>Staff</Th>
                  <Th>Status</Th>
                  <Th>Updated</Th>
                  <Th className="text-right">Actions</Th>
                </tr>
              </thead>
              <tbody>
                {filteredDepartments.map((department) => (
                  <tr key={department.id} className="hover:bg-canvas-alt/60">
                    <Td>
                      <div className="space-y-1">
                        <div className="font-medium text-ink">{department.name}</div>
                        {department.description && (
                          <div className="max-w-md text-xs text-ink-soft">{department.description}</div>
                        )}
                      </div>
                    </Td>
                    <Td className="whitespace-nowrap text-ink-soft">
                      {department.code ?? "—"}
                    </Td>
                    <Td className="whitespace-nowrap">
                      <AssignStaffButton
                        department={department}
                        allDepartments={departments}
                        label={`${formatNumber(department.staffCount)} staff`}
                        className="inline-flex items-center gap-1 rounded-full bg-canvas-alt px-2.5 py-0.5 text-xs font-medium text-ink transition-colors hover:bg-brand-50 hover:text-brand-800 hover:ring-1 hover:ring-brand-300"
                      />
                    </Td>
                    <Td>
                      <Badge tone={department.active ? "success" : "neutral"}>
                        {department.active ? "Active" : "Inactive"}
                      </Badge>
                    </Td>
                    <Td className="whitespace-nowrap text-ink-soft">
                      {formatDate(department.updatedAt)}
                    </Td>
                    <Td className="whitespace-nowrap text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <AssignStaffButton
                          department={department}
                          allDepartments={departments}
                        />
                        <EditDepartmentButton department={department} />
                      </div>
                    </Td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </div>
  );
}
