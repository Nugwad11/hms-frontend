import { apiFetch } from "./api";
import type { StaffUserSummary } from "./departments";

export interface UserCategoryOption {
  id: string;
  name: string;
  key?: string;
  active?: boolean;
}

export interface UserCategoryRecord {
  id: string;
  name: string;
  key: string;
  description: string | null;
  active: boolean;
  sortOrder: number;
  staffCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface CreateUserCategoryInput {
  name: string;
  key?: string;
  description?: string | null;
  active?: boolean;
  sortOrder?: number;
}

export interface UpdateUserCategoryInput {
  name?: string;
  key?: string;
  description?: string | null;
  active?: boolean;
  sortOrder?: number;
}

/**
 * Creates a new user category for the current facility.
 */
export async function createUserCategory(
  input: CreateUserCategoryInput,
): Promise<UserCategoryRecord> {
  return apiFetch<UserCategoryRecord>("/admin/user-categories", {
    method: "POST",
    body: input,
  });
}

/**
 * Updates an existing user category.
 */
export async function updateUserCategory(
  id: string,
  input: UpdateUserCategoryInput,
): Promise<UserCategoryRecord> {
  return apiFetch<UserCategoryRecord>(`/admin/user-categories/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: input,
  });
}

/**
 * Deletes a user category (requires 0 assigned staff).
 */
export async function deleteUserCategory(id: string): Promise<void> {
  return apiFetch<void>(`/admin/user-categories/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}

/**
 * Fetches all user categories for the current facility.
 */
export async function fetchUserCategories(onlyActive = false): Promise<UserCategoryRecord[]> {
  const categories = await apiFetch<UserCategoryRecord[]>("/admin/user-categories");
  return onlyActive ? categories.filter((c) => c.active !== false) : categories;
}

/**
 * Fetches staff members assigned to a user category.
 */
export async function fetchCategoryStaff(
  categoryId: string,
): Promise<StaffUserSummary[]> {
  try {
    return await apiFetch<StaffUserSummary[]>(
      `/admin/user-categories/${encodeURIComponent(categoryId)}/staff`,
    );
  } catch {
    // Fallback to filtering users endpoint by categoryId
    const res = await apiFetch<{ data: StaffUserSummary[] } | StaffUserSummary[]>(
      `/admin/users?categoryId=${encodeURIComponent(categoryId)}&limit=100`,
    );
    return Array.isArray(res) ? res : res.data ?? [];
  }
}

/**
 * Assigns one or more staff members to a user category.
 */
export async function assignStaffToCategory(
  categoryId: string,
  userIds: string[],
): Promise<UserCategoryRecord> {
  return apiFetch<UserCategoryRecord>(
    `/admin/user-categories/${encodeURIComponent(categoryId)}/staff`,
    {
      method: "POST",
      body: { userIds },
    },
  );
}

/**
 * Reassigns or removes a user's category via PATCH /admin/users/:userId.
 */
export async function reassignStaffCategory(
  userId: string,
  categoryId: string | null,
): Promise<void> {
  await apiFetch(`/admin/users/${encodeURIComponent(userId)}`, {
    method: "PATCH",
    body: { categoryId },
  });
}

/**
 * Updates a user's department and/or category.
 */
export async function updateStaffAssignments(
  userId: string,
  assignments: {
    departmentId?: string | null;
    categoryId?: string | null;
    speciality?: string | null;
    title?: string | null;
    staffNumber?: string | null;
  },
): Promise<void> {
  await apiFetch(`/admin/users/${encodeURIComponent(userId)}`, {
    method: "PATCH",
    body: assignments,
  });
}

export interface BulkCategoryItemInput {
  name: string;
  key?: string | null;
  description?: string | null;
  active?: boolean;
  sortOrder?: number;
}

export interface BulkCategoryRowResult {
  index: number;
  name: string;
  key?: string | null;
  success: boolean;
  categoryId?: string;
  error?: string;
}

export interface BulkCreateCategoriesResult {
  total: number;
  createdCount: number;
  failedCount: number;
  results: BulkCategoryRowResult[];
}

/**
 * Bulk uploads user categories for the current facility.
 */
export async function bulkCreateUserCategories(
  categories: BulkCategoryItemInput[],
): Promise<BulkCreateCategoriesResult> {
  return apiFetch<BulkCreateCategoriesResult>("/admin/user-categories/bulk", {
    method: "POST",
    body: { categories },
  });
}
