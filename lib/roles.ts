import { apiFetch } from "./api";

export interface RoleRecord {
  id: string;
  key: string;
  name: string;
  description: string | null;
  isSystem: boolean;
  facilityId: string | null;
  permissions: string[];
  userCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface PermissionRecord {
  key: string;
  module: string;
  action: string;
  description: string | null;
  isPrivileged: boolean;
}

export interface CreateRoleInput {
  key: string;
  name: string;
  description?: string | null;
  permissions: string[];
}

export interface UpdateRoleInput {
  name?: string;
  description?: string | null;
  permissions?: string[];
}

/**
 * Fetches all roles available in the current facility.
 */
export async function fetchRoles(): Promise<RoleRecord[]> {
  return apiFetch<RoleRecord[]>("/admin/roles");
}

/**
 * Fetches the catalogue of all permissions across modules.
 */
export async function fetchPermissions(): Promise<PermissionRecord[]> {
  return apiFetch<PermissionRecord[]>("/admin/permissions");
}

/**
 * Creates a new custom role for the facility.
 */
export async function createRole(input: CreateRoleInput): Promise<RoleRecord> {
  return apiFetch<RoleRecord>("/admin/roles", {
    method: "POST",
    body: input,
  });
}

/**
 * Updates a custom role's name, description, and permissions.
 */
export async function updateRole(
  id: string,
  input: UpdateRoleInput,
): Promise<RoleRecord> {
  return apiFetch<RoleRecord>(`/admin/roles/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: input,
  });
}

/**
 * Deletes a custom role (must have 0 assigned users and not be a system role).
 */
export async function deleteRole(id: string): Promise<void> {
  return apiFetch<void>(`/admin/roles/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}
