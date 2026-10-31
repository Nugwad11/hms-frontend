import type { Metadata } from "next";
import Link from "next/link";
import { StatusBadge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { PageHeader } from "@/components/dashboard/page-header";
import { EmptyState, Panel, PanelHeader, Td, Th } from "@/components/ui/panel";
import { formatDate, formatDateTime, formatNumber } from "@/lib/format";
import { serverApiFetch } from "@/lib/api-server";
import { InviteUserButton } from "@/components/dashboard/invite-user-modal";
import { BulkUploadUsersButton } from "@/components/dashboard/bulk-upload-users-modal";
import { EditUserButton } from "@/components/dashboard/edit-user-modal";
import { ResendInvitationButton } from "@/components/dashboard/resend-invitation-button";
import type { DepartmentRecord } from "@/lib/departments";
import type { UserCategoryRecord } from "@/lib/user-categories";

interface AdminRoleSummary {
  id: string;
  key: string;
  name: string;
}

interface AdminDepartment {
  id: string;
  name: string;
  code: string | null;
  description: string | null;
}

interface AdminCategory {
  id: string;
  name: string;
  key: string;
  description: string | null;
}

interface AdminUserRecord {
  id: string;
  membershipId: string;
  email: string;
  firstName: string;
  lastName: string;
  displayName: string;
  title: string | null;
  speciality: string | null;
  status: "Pending" | "Active" | "Suspended" | "Disabled";
  staffNumber: string | null;
  department: AdminDepartment | null;
  category: AdminCategory | null;
  roles: AdminRoleSummary[];
  isDefault: boolean;
  active: boolean;
  hasPendingInvitation: boolean;
  lastLoginAt: string | null;
  createdAt: string;
}

export const metadata: Metadata = {
  title: "Staff & Users",
};

export default async function AdminUsersPage({
  searchParams,
}: {
  searchParams: Promise<{ search?: string; category?: string; department?: string }>;
}) {
  const { search, category, department } = await searchParams;
  const query = (search ?? "").trim();
  const categoryFilter = (category ?? "").trim();
  const departmentFilter = (department ?? "").trim();

  const queryParams = new URLSearchParams();
  queryParams.set("limit", "50");
  if (query) queryParams.set("search", query);
  if (categoryFilter) queryParams.set("categoryId", categoryFilter);
  if (departmentFilter) queryParams.set("departmentId", departmentFilter);

  const [users, departments, roles, categories] = await Promise.all([
    serverApiFetch<AdminUserRecord[]>(`/admin/users?${queryParams.toString()}`),
    serverApiFetch<DepartmentRecord[]>("/admin/departments").catch(() => []),
    serverApiFetch<AdminRoleSummary[]>("/admin/roles").catch(() => []),
    serverApiFetch<UserCategoryRecord[]>("/admin/user-categories").catch(() => []),
  ]);

  const activeCategories = categories.filter((c) => c.active !== false);
  const activeDepartments = departments.filter((d) => d.active !== false);

  const activeCount = users.filter((user) => user.status === "Active").length;
  const pendingCount = users.filter((user) => user.hasPendingInvitation || user.status === "Pending").length;
  const suspendedCount = users.filter((user) => user.status === "Suspended").length;

  const hasFilter = Boolean(query || categoryFilter || departmentFilter);

  return (
    <div className="mx-auto max-w-[100rem] space-y-8">
      <PageHeader
        eyebrow="Administration"
        title="Staff & Users"
        description="Manage hospital staff, departments, practice groups, and account status for the current facility."
        meta={
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
            <div className="text-sm text-ink-soft">
              <span className="font-medium text-ink">{formatNumber(users.length)}</span> people
            </div>
            <div className="text-sm text-ink-soft">
              <span className="font-medium text-ink">{formatNumber(activeCount)}</span> active
            </div>
            <div className="text-sm text-ink-soft">
              <span className="font-medium text-ink">{formatNumber(pendingCount)}</span> pending activation
            </div>
            <div className="text-sm text-ink-soft">
              <span className="font-medium text-ink">{formatNumber(suspendedCount)}</span> suspended
            </div>
          </div>
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <BulkUploadUsersButton
              departments={departments}
              roles={roles}
              categories={categories}
            />
            <InviteUserButton
              departments={departments}
              roles={roles}
              categories={categories}
            />
          </div>
        }
      />

      <Panel>
        <PanelHeader
          title={hasFilter ? "Filtered staff" : "All staff"}
          count={users.length}
          description="Filter by name, email, department or user practice category."
        />

        <div className="flex flex-col gap-3 border-b border-line px-4 pb-4 pt-2 md:flex-row md:items-center md:justify-between">
          <form method="get" className="flex flex-wrap items-center gap-2">
            <input
              name="search"
              defaultValue={query}
              placeholder="Search users..."
              className="w-56 rounded-md border border-line bg-canvas px-3 py-1.5 text-xs text-ink outline-none ring-0 placeholder:text-ink-faint"
            />

            <select
              name="category"
              defaultValue={categoryFilter}
              aria-label="Filter by category"
              className="rounded-md border border-line bg-canvas px-2.5 py-1.5 text-xs text-ink outline-none"
            >
              <option value="">All categories</option>
              {activeCategories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>

            <select
              name="department"
              defaultValue={departmentFilter}
              aria-label="Filter by department"
              className="rounded-md border border-line bg-canvas px-2.5 py-1.5 text-xs text-ink outline-none"
            >
              <option value="">All departments</option>
              {activeDepartments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name} {d.code ? `(${d.code})` : ""}
                </option>
              ))}
            </select>

            <button type="submit" className={buttonClasses("secondary", "sm")}>
              Filter
            </button>
          </form>

          {hasFilter && (
            <Link href="/dashboard/admin/users" className={buttonClasses("ghost", "sm")}>
              Clear filters
            </Link>
          )}
        </div>

        {users.length === 0 ? (
          <EmptyState
            title="No staff records found"
            description={
              hasFilter
                ? "No user matches the specified search and filter criteria."
                : "No users have been created for this facility yet."
            }
            action={
              hasFilter ? (
                <Link href="/dashboard/admin/users" className={buttonClasses("primary", "sm")}>
                  Clear filters
                </Link>
              ) : (
                <InviteUserButton
                  departments={departments}
                  roles={roles}
                  categories={categories}
                />
              )
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[64rem] border-collapse text-left text-[0.8125rem]">
              <thead>
                <tr>
                  <Th>Staff</Th>
                  <Th>Department &amp; Category</Th>
                  <Th>Roles</Th>
                  <Th>Status</Th>
                  <Th>Last login</Th>
                  <Th>Created</Th>
                  <Th className="text-right">Actions</Th>
                </tr>
              </thead>
              <tbody>
                {users.map((user) => (
                  <tr key={user.id} className="hover:bg-canvas-alt/60">
                    <Td>
                      <div className="space-y-1">
                        <div className="font-medium text-ink">
                          {user.displayName || `${user.firstName} ${user.lastName}`}
                        </div>
                        <div className="text-xs text-ink-soft">{user.email}</div>
                        {user.staffNumber && (
                          <div className="text-[0.6875rem] text-ink-faint font-mono">#{user.staffNumber}</div>
                        )}
                      </div>
                    </Td>
                    <Td className="text-ink-soft">
                      <div className="font-medium text-ink">{user.department?.name ?? "—"}</div>
                      {user.category ? (
                        <div className="mt-0.5 inline-flex items-center rounded bg-brand-50 px-1.5 py-0.5 text-[0.6875rem] font-medium text-brand-800">
                          {user.category.name}
                        </div>
                      ) : (
                        <div className="text-[0.6875rem] text-ink-faint">No category</div>
                      )}
                    </Td>
                    <Td className="text-ink-soft">
                      {user.roles.length > 0 ? (
                        <div className="flex flex-wrap gap-1">
                          {user.roles.map((role) => (
                            <span
                              key={role.id}
                              className="rounded-full border border-line bg-canvas px-2 py-0.5 text-[0.6875rem] text-ink-soft"
                            >
                              {role.name}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <span className="text-ink-faint">No roles</span>
                      )}
                    </Td>
                    <Td>
                      <StatusBadge status={user.status}>
                        {user.status}
                      </StatusBadge>
                      {user.hasPendingInvitation && (
                        <div className="mt-1 text-[0.6875rem] text-warn-700">Pending password setup</div>
                      )}
                    </Td>
                    <Td className="whitespace-nowrap text-ink-soft">
                      {user.lastLoginAt ? formatDateTime(user.lastLoginAt) : "Never"}
                    </Td>
                    <Td className="whitespace-nowrap text-ink-soft">
                      {formatDate(user.createdAt)}
                    </Td>
                    <Td className="whitespace-nowrap text-right">
                      <div className="flex flex-col items-end gap-2">
                        <EditUserButton
                          user={user}
                          departments={departments}
                          categories={categories}
                          roles={roles}
                        />
                        {(user.hasPendingInvitation || user.status === "Pending") && (
                          <ResendInvitationButton userId={user.id} />
                        )}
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
