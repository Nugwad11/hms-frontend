import type { Metadata } from "next";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { PageHeader } from "@/components/dashboard/page-header";
import { EmptyState, Panel, PanelHeader, Td, Th } from "@/components/ui/panel";
import { formatDate, formatNumber } from "@/lib/format";
import { serverApiFetch } from "@/lib/api-server";
import {
  CreateRoleButton,
  DeleteRoleButton,
  DuplicateRoleButton,
  EditRoleButton,
} from "@/components/dashboard/role-modal";
import type { RoleRecord } from "@/lib/roles";

export const metadata: Metadata = {
  title: "Roles & permissions",
};

export default async function AdminRolesPage({
  searchParams,
}: {
  searchParams: Promise<{ search?: string }>;
}) {
  const { search } = await searchParams;
  const query = (search ?? "").trim();
  const roles = await serverApiFetch<RoleRecord[]>("/admin/roles");
  const filteredRoles = query
    ? roles.filter((role) => {
        const haystack = `${role.name} ${role.key} ${role.description ?? ""} ${role.permissions.join(" ")}`.toLowerCase();
        return haystack.includes(query.toLowerCase());
      })
    : roles;

  const systemCount = roles.filter((role) => role.isSystem).length;
  const customCount = roles.filter((role) => !role.isSystem).length;

  return (
    <div className="mx-auto max-w-[100rem] space-y-8">
      <PageHeader
        eyebrow="Administration"
        title="Roles & permissions"
        description="Review the role catalogue, its permission grants and the staff assigned to each access bundle."
        meta={
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
            <div className="text-sm text-ink-soft">
              <span className="font-medium text-ink">{formatNumber(roles.length)}</span> roles
            </div>
            <div className="text-sm text-ink-soft">
              <span className="font-medium text-ink">{formatNumber(systemCount)}</span> system
            </div>
            <div className="text-sm text-ink-soft">
              <span className="font-medium text-ink">{formatNumber(customCount)}</span> custom
            </div>
          </div>
        }
        actions={<CreateRoleButton />}
      />

      <Panel>
        <PanelHeader
          title={query ? `Matches for “${query}”` : "All roles"}
          count={filteredRoles.length}
          description="Search by role name, key, permission or description."
        />

        <div className="flex flex-col gap-3 border-b border-line px-4 pb-4 pt-2 md:flex-row md:items-center md:justify-between">
          <form method="get" className="flex w-full max-w-md gap-2">
            <input
              name="search"
              defaultValue={query}
              placeholder="Search roles"
              className="w-full rounded-md border border-line bg-canvas px-3 py-2 text-sm text-ink outline-none ring-0"
            />
            <button type="submit" className={buttonClasses("secondary", "sm")}>
              Search
            </button>
          </form>

          {query ? (
            <Link href="/dashboard/admin/roles" className={buttonClasses("ghost", "sm")}>
              Clear
            </Link>
          ) : null}
        </div>

        {filteredRoles.length === 0 ? (
          <EmptyState
            title="No roles found"
            description={
              query
                ? `No role matches “${query}”.`
                : "No roles have been configured for this facility yet."
            }
            action={
              query ? (
                <Link href="/dashboard/admin/roles" className={buttonClasses("primary", "sm")}>
                  Clear filter
                </Link>
              ) : (
                <CreateRoleButton label="Create first role" />
              )
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[68rem] border-collapse text-left text-[0.8125rem]">
              <thead>
                <tr>
                  <Th>Role</Th>
                  <Th>Key</Th>
                  <Th>Permissions</Th>
                  <Th>Users</Th>
                  <Th>Status</Th>
                  <Th>Updated</Th>
                  <Th className="text-right">Actions</Th>
                </tr>
              </thead>
              <tbody>
                {filteredRoles.map((role) => {
                  const displayPermissions = role.permissions.slice(0, 5);
                  const extraPermissions = Math.max(
                    0,
                    role.permissions.length - displayPermissions.length,
                  );

                  return (
                    <tr key={role.id} className="hover:bg-canvas-alt/60">
                      <Td>
                        <div className="space-y-1">
                          <div className="font-medium text-ink">{role.name}</div>
                          {role.description && (
                            <div className="max-w-md text-xs text-ink-soft">
                              {role.description}
                            </div>
                          )}
                        </div>
                      </Td>
                      <Td className="whitespace-nowrap font-mono text-xs text-ink-soft">
                        {role.key}
                      </Td>
                      <Td>
                        <div className="flex max-w-md flex-wrap gap-1">
                          {displayPermissions.map((permission) => (
                            <span
                              key={`${role.id}-${permission}`}
                              className="rounded-full border border-line bg-canvas px-2 py-0.5 text-[0.6875rem] text-ink-soft"
                            >
                              {permission}
                            </span>
                          ))}
                          {extraPermissions > 0 ? (
                            <span className="rounded-full border border-line bg-canvas px-2 py-0.5 text-[0.6875rem] text-ink-faint">
                              +{extraPermissions}
                            </span>
                          ) : null}
                        </div>
                      </Td>
                      <Td className="whitespace-nowrap text-ink-soft">
                        {formatNumber(role.userCount)}
                      </Td>
                      <Td>
                        <Badge tone={role.isSystem ? "neutral" : "brand"}>
                          {role.isSystem ? "System" : "Custom"}
                        </Badge>
                      </Td>
                      <Td className="whitespace-nowrap text-ink-soft">
                        {formatDate(role.updatedAt)}
                      </Td>
                      <Td className="whitespace-nowrap text-right">
                        <div className="flex items-center justify-end gap-1">
                          <EditRoleButton role={role} />
                          <DuplicateRoleButton role={role} />
                          <DeleteRoleButton role={role} />
                        </div>
                      </Td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </div>
  );
}
