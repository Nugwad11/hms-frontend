import { apiFetch } from "./api";

export interface DepartmentOption {
  id: string;
  name: string;
  code?: string | null;
  active?: boolean;
}

export interface DepartmentRecord {
  id: string;
  name: string;
  code: string | null;
  description: string | null;
  active: boolean;
  sortOrder: number;
  staffCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface CreateDepartmentInput {
  name: string;
  code?: string | null;
  description?: string | null;
  active?: boolean;
  sortOrder?: number;
}

export interface UpdateDepartmentInput {
  name?: string;
  code?: string | null;
  description?: string | null;
  active?: boolean;
  sortOrder?: number;
}

export interface StaffUserSummary {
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
  department: { id: string; name: string; code?: string | null } | null;
  category: { id: string; name: string; key: string } | null;
  roles: Array<{ id: string; key: string; name: string }>;
  isDefault: boolean;
  active: boolean;
}

/**
 * Creates a new department for the current facility.
 */
export async function createDepartment(
  input: CreateDepartmentInput,
): Promise<DepartmentRecord> {
  return apiFetch<DepartmentRecord>("/admin/departments", {
    method: "POST",
    body: input,
  });
}

/**
 * Updates an existing department.
 */
export async function updateDepartment(
  id: string,
  input: UpdateDepartmentInput,
): Promise<DepartmentRecord> {
  return apiFetch<DepartmentRecord>(`/admin/departments/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: input,
  });
}

/**
 * Deletes a department (requires 0 assigned staff).
 */
export async function deleteDepartment(id: string): Promise<void> {
  return apiFetch<void>(`/admin/departments/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}

/**
 * Client-side fetch for active departments (used in modals and dynamic dropdowns).
 */
export async function fetchActiveDepartments(): Promise<DepartmentOption[]> {
  return apiFetch<DepartmentOption[]>("/departments");
}

/**
 * Fetches the staff members currently assigned to a department.
 */
export async function fetchDepartmentStaff(
  departmentId: string,
): Promise<StaffUserSummary[]> {
  try {
    return await apiFetch<StaffUserSummary[]>(
      `/admin/departments/${encodeURIComponent(departmentId)}/staff`,
    );
  } catch {
    // Fallback to filtering users endpoint by departmentId
    const res = await apiFetch<{ data: StaffUserSummary[] } | StaffUserSummary[]>(
      `/admin/users?departmentId=${encodeURIComponent(departmentId)}&limit=100`,
    );
    return Array.isArray(res) ? res : res.data ?? [];
  }
}

/**
 * Fetches all staff members for the facility.
 */
export async function fetchAllStaff(): Promise<StaffUserSummary[]> {
  const res = await apiFetch<{ data: StaffUserSummary[] } | StaffUserSummary[]>(
    "/admin/users?limit=100",
  );
  return Array.isArray(res) ? res : res.data ?? [];
}

/**
 * Assigns one or more staff members to a department.
 */
export async function assignStaffToDepartment(
  departmentId: string,
  userIds: string[],
): Promise<DepartmentRecord> {
  return apiFetch<DepartmentRecord>(
    `/admin/departments/${encodeURIComponent(departmentId)}/staff`,
    {
      method: "POST",
      body: { userIds },
    },
  );
}

/**
 * Reassigns an individual staff member to a new department.
 */
export async function reassignStaffDepartment(
  userId: string,
  departmentId: string,
): Promise<void> {
  await apiFetch(`/admin/users/${encodeURIComponent(userId)}`, {
    method: "PATCH",
    body: { departmentId },
  });
}
