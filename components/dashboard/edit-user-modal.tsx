"use client";

import {
  type FormEvent,
  type ReactNode,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import { ApiError, staffNumberErrorMessage } from "@/lib/api-problem";
import { apiFetch } from "@/lib/api";
import { buttonClasses } from "@/components/ui/button";
import { updateStaffAssignments } from "@/lib/user-categories";
import type { DepartmentRecord } from "@/lib/departments";
import type { UserCategoryRecord } from "@/lib/user-categories";

export interface RoleSummaryOption {
  id: string;
  key: string;
  name: string;
}

const inputClass =
  "w-full rounded-lg border border-line-input bg-canvas px-3 py-2 text-[0.875rem] text-ink placeholder:text-ink-faint/80 transition-colors focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-500/10 hover:border-ink-faint disabled:bg-canvas-alt disabled:text-ink-faint";

function Field({
  label,
  htmlFor,
  required,
  children,
}: {
  label: string;
  htmlFor: string;
  required?: boolean;
  children: ReactNode;
}) {
  return (
    <div className="min-w-0 space-y-1.5">
      <label htmlFor={htmlFor} className="block text-xs font-medium text-ink">
        {label}
        {required && <span className="ml-0.5 text-danger-600">*</span>}
      </label>
      {children}
    </div>
  );
}

function errorMessage(error: unknown): string {
  const staffNumberMessage = staffNumberErrorMessage(error);
  if (staffNumberMessage) return staffNumberMessage;
  if (error instanceof ApiError) {
    return `${error.message}${error.requestId ? ` (request ${error.requestId})` : ""}`;
  }
  return error instanceof Error ? error.message : "The request failed. Please try again.";
}

export interface EditableUserSummary {
  id: string;
  displayName: string;
  firstName: string;
  lastName: string;
  email: string;
  title: string | null;
  speciality: string | null;
  staffNumber: string | null;
  department: { id: string; name: string } | null;
  category: { id: string; name: string } | null;
  roles?: { id: string; key: string; name: string }[];
}

function EditUserForm({
  user,
  departments = [],
  categories = [],
  roles = [],
  onClose,
  onSaved,
}: {
  user: EditableUserSummary;
  departments: DepartmentRecord[];
  categories: UserCategoryRecord[];
  roles?: RoleSummaryOption[];
  onClose: () => void;
  onSaved?: () => void;
}) {
  const router = useRouter();

  const [departmentId, setDepartmentId] = useState(user.department?.id ?? "");
  const [categoryId, setCategoryId] = useState(user.category?.id ?? "");
  const [title, setTitle] = useState(user.title ?? "");
  const [speciality, setSpeciality] = useState(user.speciality ?? "");
  const [staffNumber, setStaffNumber] = useState(user.staffNumber ?? "");
  const [selectedRoleIds, setSelectedRoleIds] = useState<string[]>(
    () => user.roles?.map((r) => r.id) ?? [],
  );

  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const toggleRole = (roleId: string) => {
    setSelectedRoleIds((prev) =>
      prev.includes(roleId) ? prev.filter((id) => id !== roleId) : [...prev, roleId],
    );
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!departmentId) {
      setFormError("A staff member must belong to a department.");
      return;
    }

    if (roles.length > 0 && selectedRoleIds.length === 0) {
      setFormError("A staff member must have at least one role assigned.");
      return;
    }

    setSubmitting(true);
    try {
      await Promise.all([
        updateStaffAssignments(user.id, {
          departmentId,
          categoryId: categoryId || null,
          title: title.trim() || null,
          speciality: speciality.trim() || null,
          staffNumber: staffNumber.trim() || null,
        }),
        roles.length > 0
          ? apiFetch(`/admin/users/${user.id}/roles`, {
              method: "PUT",
              body: { roleIds: selectedRoleIds },
            })
          : Promise.resolve(),
      ]);

      router.refresh();
      onSaved?.();
      onClose();
    } catch (err) {
      setFormError(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex max-h-[min(85dvh,48rem)] min-h-0 flex-col overflow-hidden">
      {/* Header */}
      <div className="flex shrink-0 items-start justify-between border-b border-line px-6 py-5">
        <div className="min-w-0 flex-1">
          <h2 id="edit-user-modal-title" className="text-[1.0625rem] font-semibold text-ink">
            Edit staff assignment
          </h2>
          <p className="mt-0.5 break-words text-[0.8125rem] text-ink-soft">
            {user.displayName || `${user.firstName} ${user.lastName}`} &bull; {user.email}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="ml-4 mt-0.5 rounded-full p-1.5 text-ink-faint transition-colors hover:bg-canvas-alt hover:text-ink"
        >
          <svg viewBox="0 0 20 20" fill="currentColor" className="size-5">
            <path d="M6.28 5.22a.75.75 0 0 0-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 1 0 1.06 1.06L10 11.06l3.72 3.72a.75.75 0 1 0 1.06-1.06L10 8.94 6.28 5.22Z" />
          </svg>
        </button>
      </div>

      {/* Body */}
      <div className="min-h-0 space-y-5 overflow-y-auto px-6 py-5 text-left">
        {formError && (
          <div
            role="alert"
            className="rounded-lg border border-danger-200 bg-danger-50 p-3 text-xs text-danger-700"
          >
            {formError}
          </div>
        )}

        <Field label="Department" htmlFor="edit-user-dept" required>
          <select
            id="edit-user-dept"
            required
            value={departmentId}
            onChange={(e) => setDepartmentId(e.target.value)}
            className={inputClass}
          >
            <option value="">Select department...</option>
            {departments.map((dept) => (
              <option key={dept.id} value={dept.id}>
                {dept.name} {dept.code ? `(${dept.code})` : ""}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Category / Practice Group" htmlFor="edit-user-cat">
          <select
            id="edit-user-cat"
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            className={inputClass}
          >
            <option value="">None (Uncategorized)</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>
        </Field>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Title (optional)" htmlFor="edit-user-title">
            <input
              id="edit-user-title"
              type="text"
              maxLength={50}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Dr., Prof., Nurse"
              className={inputClass}
            />
          </Field>

          <Field label="Staff number (optional)" htmlFor="edit-user-staffnum">
            <input
              id="edit-user-staffnum"
              type="text"
              maxLength={50}
              value={staffNumber}
              onChange={(e) => setStaffNumber(e.target.value)}
              placeholder="e.g. EMP-0042"
              className={inputClass}
            />
          </Field>
        </div>

        <Field label="Speciality (optional)" htmlFor="edit-user-spec">
          <input
            id="edit-user-spec"
            type="text"
            maxLength={120}
            value={speciality}
            onChange={(e) => setSpeciality(e.target.value)}
            placeholder="e.g. Cardiology, Emergency Medicine"
            className={inputClass}
          />
        </Field>

        {roles.length > 0 && (
          <div className="space-y-2">
            <label className="block text-xs font-medium text-ink">
              Assigned roles <span className="ml-0.5 text-danger-600">*</span>
            </label>
            <div className="max-h-48 space-y-1.5 overflow-y-auto rounded-lg border border-line-input bg-canvas p-2.5">
              {roles.map((role) => {
                const checked = selectedRoleIds.includes(role.id);
                return (
                  <label
                    key={role.id}
                    className="flex cursor-pointer items-center justify-between gap-2 rounded-md px-2 py-1.5 transition-colors hover:bg-canvas-alt"
                  >
                    <span className="text-xs font-medium text-ink">{role.name}</span>
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleRole(role.id)}
                      className="size-4 rounded border-line-input text-brand-600 focus:ring-brand-500/20"
                    />
                  </label>
                );
              })}
            </div>
            <p className="text-[0.75rem] text-ink-faint">
              Check all roles that apply to this staff member.
            </p>
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="flex shrink-0 items-center justify-end gap-2 border-t border-line bg-canvas-alt/40 px-6 py-4">
        <button
          type="button"
          onClick={onClose}
          disabled={submitting}
          className={buttonClasses("secondary", "sm")}
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={submitting}
          className={buttonClasses("primary", "sm")}
        >
          {submitting ? "Saving..." : "Save changes"}
        </button>
      </div>
    </form>
  );
}

export function EditUserModal({
  open,
  user,
  departments = [],
  categories = [],
  roles = [],
  onClose,
  onSaved,
}: {
  open: boolean;
  user: EditableUserSummary | null;
  departments?: DepartmentRecord[];
  categories?: UserCategoryRecord[];
  roles?: RoleSummaryOption[];
  onClose: () => void;
  onSaved?: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const el = dialogRef.current;
    if (!el) return;
    if (open) {
      if (!el.open) el.showModal();
    } else {
      if (el.open) el.close();
    }
  }, [open]);

  useEffect(() => {
    const el = dialogRef.current;
    if (!el) return;
    const handler = () => onClose();
    el.addEventListener("cancel", handler);
    return () => el.removeEventListener("cancel", handler);
  }, [onClose]);

  const handleBackdropClick = useCallback(
    (e: React.MouseEvent<HTMLDialogElement>) => {
      if (e.target === dialogRef.current) onClose();
    },
    [onClose],
  );

  return (
    <dialog
      ref={dialogRef}
      onClick={handleBackdropClick}
      aria-labelledby="edit-user-modal-title"
      className="m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-lg overflow-hidden rounded-2xl bg-canvas shadow-xl backdrop:bg-ink/40 backdrop:backdrop-blur-[2px] open:flex open:flex-col"
    >
      {open && user && (
        <EditUserForm
          key={user.id}
          user={user}
          departments={departments}
          categories={categories}
          roles={roles}
          onClose={onClose}
          onSaved={onSaved}
        />
      )}
    </dialog>
  );
}

export function EditUserButton({
  user,
  departments = [],
  categories = [],
  roles = [],
  className,
  label = "Edit",
}: {
  user: EditableUserSummary;
  departments: DepartmentRecord[];
  categories: UserCategoryRecord[];
  roles?: RoleSummaryOption[];
  className?: string;
  label?: string;
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={
          className ??
          "rounded px-2 py-1 text-xs font-medium text-ink-soft transition-colors hover:bg-canvas-alt hover:text-ink"
        }
      >
        {label}
      </button>
      {open && (
        <EditUserModal
          open={open}
          user={user}
          departments={departments}
          categories={categories}
          roles={roles}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}
