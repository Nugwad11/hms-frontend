import type { Metadata } from "next";
import Link from "next/link";
import { StatusBadge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { PageHeader } from "@/components/dashboard/page-header";
import { EmptyState, Panel, PanelHeader, Td, Th } from "@/components/ui/panel";
import { formatDate, formatDateTime, formatNumber } from "@/lib/format";
import { serverApiFetch } from "@/lib/api-server";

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

interface AdminUsersPageResponse {
  data: AdminUserRecord[];
  meta: {
    nextCursor: string | null;
    hasMore: boolean;
    limit: number;
  };
}

export const metadata: Metadata = {
  title: "Users & invitations",
};

export default async function AdminUsersPage({
  searchParams,
}: {
  searchParams: Promise<{ search?: string }>; 
}) {
  const { search } = await searchParams;
  const query = (search ?? "").trim();
  const page = await serverApiFetch<AdminUsersPageResponse>(
    `/admin/users?limit=50${query ? `&search=${encodeURIComponent(query)}` : ""}`,
  );
  const users = page.data;

  const activeCount = users.filter((user) => user.status === "Active").length;
  const pendingCount = users.filter((user) => user.hasPendingInvitation || user.status === "Pending").length;
  const suspendedCount = users.filter((user) => user.status === "Suspended").length;

  return (
    <div className="mx-auto max-w-[100rem] space-y-8">
      <PageHeader
        eyebrow="Administration"
        title="Users & invitations"
        description="Manage staff access, assignments, and activation status for the current facility."
        meta={
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
            <div className="text-sm text-ink-soft">
              <span className="font-medium text-ink">{formatNumber(users.length)}</span> people
            </div>
            <div className="text-sm text-ink-soft">
              <span className="font-medium text-ink">{formatNumber(activeCount)}</span> active
            </div>
            <div className="text-sm text-ink-soft">
              <span className="font-medium text-ink">{formatNumber(pendingCount)}</span> pending
            </div>
          </div>
        }
        actions={
          <Link href="/dashboard/admin/users?search=" className={buttonClasses("primary", "sm")}>
            Invite user
          </Link>
        }
      />

      <Panel>
        <PanelHeader
          title={query ? `Matches for “${query}”` : "All staff"}
          count={users.length}
          description="Search by email, first name or last name."
        />

        <div className="flex flex-col gap-3 border-b border-line px-4 pb-4 pt-2 md:flex-row md:items-center md:justify-between">
          <form method="get" className="flex w-full max-w-md gap-2">
            <input
              name="search"
              defaultValue={query}
              placeholder="Search users"
              className="w-full rounded-md border border-line bg-canvas px-3 py-2 text-sm text-ink outline-none ring-0"
            />
            <button type="submit" className={buttonClasses("secondary", "sm")}>
              Search
            </button>
          </form>

          {query ? (
            <Link href="/dashboard/admin/users" className={buttonClasses("ghost", "sm")}>
              Clear
            </Link>
          ) : null}
        </div>

        {users.length === 0 ? (
          <EmptyState
            title="No staff records found"
            description={query ? `No user matches “${query}”.` : "No users have been created for this facility yet."}
            action={
              <Link href="/dashboard/admin/users" className={buttonClasses("primary", "sm")}>
                Refresh
              </Link>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[64rem] border-collapse text-left text-[0.8125rem]">
              <thead>
                <tr>
                  <Th>Staff</Th>
                  <Th>Department</Th>
                  <Th>Roles</Th>
                  <Th>Status</Th>
                  <Th>Last login</Th>
                  <Th>Created</Th>
                </tr>
              </thead>
              <tbody>
                {users.map((user) => (
                  <tr key={user.id} className="hover:bg-canvas-alt/60">
                    <Td>
                      <div className="space-y-1">
                        <div className="font-medium text-ink">{user.displayName || `${user.firstName} ${user.lastName}`}</div>
                        <div className="text-xs text-ink-soft">{user.email}</div>
                        {user.staffNumber && <div className="text-[0.6875rem] text-ink-faint">#{user.staffNumber}</div>}
                      </div>
                    </Td>
                    <Td className="text-ink-soft">
                      <div>{user.department?.name ?? "—"}</div>
                      {user.category && <div className="text-[0.6875rem] text-ink-faint">{user.category.name}</div>}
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
                        <div className="mt-1 text-[0.6875rem] text-warn-700">Invitation pending</div>
                      )}
                    </Td>
                    <Td className="whitespace-nowrap text-ink-soft">
                      {user.lastLoginAt ? formatDateTime(user.lastLoginAt) : "Never"}
                    </Td>
                    <Td className="whitespace-nowrap text-ink-soft">
                      {formatDate(user.createdAt)}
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
