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
import type { DepartmentRecord } from "@/lib/departments";

interface RoleOption {
  id: string;
  key: string;
  name: string;
  description?: string | null;
}

interface CategoryOption {
  id: string;
  key: string;
  name: string;
  active?: boolean;
}

const ctrl =
  "w-full rounded-lg border border-line-input bg-canvas px-3 py-2 text-[0.9375rem] text-ink placeholder:text-ink-faint/80 transition-colors focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-500/10 hover:border-ink-faint disabled:bg-canvas-alt disabled:text-ink-faint";

function Field({
  label,
  htmlFor,
  required,
  hint,
  children,
}: {
  label: string;
  htmlFor: string;
  required?: boolean;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={htmlFor} className="block text-[0.8125rem] font-medium text-ink">
        {label}
        {required && <span className="ml-0.5 text-danger-600">*</span>}
      </label>
      {children}
      {hint && <p className="text-[0.75rem] text-ink-faint">{hint}</p>}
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

function InviteUserForm({
  onClose,
  preloadedDepartments,
  preloadedRoles,
  preloadedCategories,
}: {
  onClose: () => void;
  preloadedDepartments?: DepartmentRecord[];
  preloadedRoles?: RoleOption[];
  preloadedCategories?: CategoryOption[];
}) {
  const router = useRouter();

  const [departments, setDepartments] = useState<DepartmentRecord[]>(preloadedDepartments ?? []);
  const [roles, setRoles] = useState<RoleOption[]>(preloadedRoles ?? []);
  const [categories, setCategories] = useState<CategoryOption[]>(preloadedCategories ?? []);
  const [loadingData, setLoadingData] = useState(!preloadedDepartments || !preloadedRoles || !preloadedCategories);

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [title, setTitle] = useState("");
  const [speciality, setSpeciality] = useState("");
  const [staffNumber, setStaffNumber] = useState("");
  const [departmentId, setDepartmentId] = useState(() => {
    if (preloadedDepartments && preloadedDepartments.length > 0) {
      const activeDept = preloadedDepartments.find((d) => d.active) ?? preloadedDepartments[0];
      return activeDept?.id ?? "";
    }
    return "";
  });
  const [categoryId, setCategoryId] = useState("");
  const [selectedRoleIds, setSelectedRoleIds] = useState<string[]>([]);
  const [message, setMessage] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [created, setCreated] = useState(false);
  const [temporaryPassword, setTemporaryPassword] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function loadOptions() {
      if (preloadedDepartments && preloadedRoles && preloadedCategories) return;
      try {
        const [depts, rls, cats] = await Promise.all([
          preloadedDepartments ?? apiFetch<DepartmentRecord[]>("/admin/departments").catch(() => []),
          preloadedRoles ?? apiFetch<RoleOption[]>("/admin/roles").catch(() => []),
          preloadedCategories ?? apiFetch<CategoryOption[]>("/admin/user-categories").catch(() => []),
        ]);
        if (!cancelled) {
          setDepartments(depts);
          setRoles(rls);
          setCategories(cats);
          setDepartmentId((prev) => {
            if (prev) return prev;
            const activeDept = depts.find((d) => d.active) ?? depts[0];
            return activeDept?.id ?? "";
          });
        }
      } finally {
        if (!cancelled) setLoadingData(false);
      }
    }

    loadOptions();
    return () => {
      cancelled = true;
    };
  }, [preloadedDepartments, preloadedRoles, preloadedCategories]);

  const toggleRole = (roleId: string) => {
    setSelectedRoleIds((current) =>
      current.includes(roleId) ? current.filter((id) => id !== roleId) : [...current, roleId],
    );
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);

    if (!departmentId) {
      setError("Please select a department for this user.");
      return;
    }

    if (selectedRoleIds.length === 0) {
      setError("Please assign at least one role to this user.");
      return;
    }

    setSubmitting(true);

    const payload = {
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      email: email.trim().toLowerCase(),
      departmentId,
      roleIds: selectedRoleIds,
      title: title.trim() || undefined,
      speciality: speciality.trim() || undefined,
      staffNumber: staffNumber.trim() || undefined,
      categoryId: categoryId || undefined,
      message: message.trim() || undefined,
    };

    try {
      const result = await apiFetch<{
        emailStatus: "accepted" | "not_sent" | "failed";
        temporaryPassword?: string;
      }>("/admin/users/invitations", { method: "POST", body: payload });

      if (result.emailStatus !== "accepted") {
        setCreated(true);
        setTemporaryPassword(result.temporaryPassword ?? null);
        setError(result.temporaryPassword
          ? result.emailStatus === "failed"
            ? "Staff account created, but email delivery failed. Provide this one-time password securely; the staff member must change it after signing in."
            : "Staff account created, but MAIL_DRIVER is set to console, so no email was sent. Provide this one-time password securely; the staff member must change it after signing in."
          : "Staff account was created, but the activation email was not sent. Configure SMTP, then use Resend invitation to try again.");
        router.refresh();
        return;
      }
      onClose();
      router.refresh();
    } catch (err) {
      setError(errorMessage(err));
      if (err instanceof ApiError && err.code === "mail_delivery_failed") {
        setCreated(true);
        router.refresh();
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <div className="flex shrink-0 items-start justify-between border-b border-line px-6 py-5">
        <div>
          <h2 id="invite-user-modal-title" className="text-[1.0625rem] font-semibold text-ink">
            Register staff member
          </h2>
          <p className="mt-0.5 text-[0.8125rem] text-ink-soft">
            Register a clinician or staff member assigned to a facility department. If SMTP is configured, they will receive an email to set their password.
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="ml-4 mt-0.5 rounded-full p-1.5 text-ink-faint transition-colors hover:bg-canvas-alt hover:text-ink"
        >
          <svg viewBox="0 0 20 20" fill="currentColor" className="size-5">
            <path d="M6.28 5.22a.75.75 0 0 0-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 1 0 1.06 1.06L10 11.06l3.72 3.72a.75.75 0 1 0 1.06-1.06L11.06 10l3.72-3.72a.75.75 0 0 0-1.06-1.06L10 8.94 6.28 5.22Z" />
          </svg>
        </button>
      </div>

      <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
        <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="First name" htmlFor="user-first-name" required>
              <input
                id="user-first-name"
                required
                maxLength={100}
                placeholder="e.g. Amina"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                className={ctrl}
              />
            </Field>

            <Field label="Last name" htmlFor="user-last-name" required>
              <input
                id="user-last-name"
                required
                maxLength={100}
                placeholder="e.g. Bello"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                className={ctrl}
              />
            </Field>
          </div>

          <Field label="Work email" htmlFor="user-email" required hint="We'll send the activation link to this address.">
            <input
              id="user-email"
              type="email"
              required
              maxLength={320}
              placeholder="e.g. amina.bello@meridian.example"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={ctrl}
            />
          </Field>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Department" htmlFor="user-department" required hint="Required department assignment.">
              <select
                id="user-department"
                required
                value={departmentId}
                onChange={(e) => setDepartmentId(e.target.value)}
                className={ctrl}
              >
                <option value="" disabled>
                  {loadingData ? "Loading departments..." : departments.length ? "Select a department" : "No departments available"}
                </option>
                {departments
                  .filter((d) => d.active)
                  .map((dept) => (
                    <option key={dept.id} value={dept.id}>
                      {dept.name} {dept.code ? `(${dept.code})` : ""}
                    </option>
                  ))}
              </select>
            </Field>

            <Field label="Category" htmlFor="user-category" hint="Practice group or grade.">
              <select
                id="user-category"
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className={ctrl}
              >
                <option value="">— None —</option>
                {categories
                  .filter((cat) => cat.active !== false)
                  .map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
              </select>
            </Field>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Field label="Title" htmlFor="user-title">
              <input
                id="user-title"
                maxLength={50}
                placeholder="e.g. Dr., Pharm., RN"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className={ctrl}
              />
            </Field>

            <Field label="Staff number" htmlFor="user-staff-num" hint="Optional. Leave blank to auto-generate based on hospital settings.">
              <input
                id="user-staff-num"
                maxLength={50}
                placeholder="e.g. STF-0142 (or blank)"
                value={staffNumber}
                onChange={(e) => setStaffNumber(e.target.value)}
                className={ctrl}
              />
            </Field>

            <Field label="Speciality" htmlFor="user-speciality">
              <input
                id="user-speciality"
                maxLength={120}
                placeholder="e.g. Cardiology"
                value={speciality}
                onChange={(e) => setSpeciality(e.target.value)}
                className={ctrl}
              />
            </Field>
          </div>

          <div>
            <label className="block text-[0.8125rem] font-medium text-ink">
              Assigned Roles <span className="text-danger-600">*</span>
            </label>
            <p className="mb-2 text-[0.75rem] text-ink-faint">
              Select one or more permission roles granted to this account.
            </p>
            <div className="grid grid-cols-1 gap-2 rounded-lg border border-line p-3 sm:grid-cols-2">
              {roles.map((role) => (
                <label key={role.id} className="flex cursor-pointer items-start gap-2.5 p-1.5 hover:bg-canvas-alt rounded">
                  <input
                    type="checkbox"
                    checked={selectedRoleIds.includes(role.id)}
                    onChange={() => toggleRole(role.id)}
                    className="mt-0.5 size-4 rounded border-line-input text-brand-600 focus:ring-brand-500"
                  />
                  <div>
                    <span className="block text-[0.8125rem] font-medium text-ink">{role.name}</span>
                    {role.description && (
                      <span className="block text-[0.6875rem] text-ink-faint">{role.description}</span>
                    )}
                  </div>
                </label>
              ))}
            </div>
          </div>

          <Field label="Personal note" htmlFor="user-message" hint="Optional welcome message included in the invitation email.">
            <textarea
              id="user-message"
              rows={2}
              maxLength={500}
              placeholder="e.g. Welcome to Meridian Hospital! Please activate your account."
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className={ctrl}
            />
          </Field>
        </div>

        <div className="shrink-0 border-t border-line px-6 py-4">
          {error && (
            <p className="mb-3 rounded-lg bg-danger-50 px-3 py-2 text-[0.8125rem] text-danger-700">
              {error}
            </p>
          )}
          {temporaryPassword && (
            <div className="mb-3 rounded-lg border border-warn-300 bg-warn-50 p-3">
              <p className="text-xs font-medium text-warn-900">One-time temporary password</p>
              <code className="mt-1 block select-all break-all font-mono text-sm text-ink">
                {temporaryPassword}
              </code>
              <p className="mt-1 text-xs text-warn-800">
                This is shown only now. Share it with the staff member through a secure channel.
              </p>
            </div>
          )}
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="inline-flex h-9 items-center justify-center rounded-full border border-line-input bg-canvas px-4 text-sm font-medium text-ink transition-colors hover:border-ink-faint hover:bg-canvas-alt disabled:opacity-60"
            >
              {created ? "Close" : "Cancel"}
            </button>
            <button
              type="submit"
              disabled={submitting || created || !departmentId || selectedRoleIds.length === 0}
              className="inline-flex h-9 items-center justify-center gap-2 rounded-full bg-ink px-4 text-sm font-medium text-canvas transition-colors hover:bg-brand-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? "Registering user..." : created ? "Staff created" : "Register user"}
            </button>
          </div>
        </div>
      </form>
    </>
  );
}

export function InviteUserModal({
  open,
  onClose,
  preloadedDepartments,
  preloadedRoles,
  preloadedCategories,
}: {
  open: boolean;
  onClose: () => void;
  preloadedDepartments?: DepartmentRecord[];
  preloadedRoles?: RoleOption[];
  preloadedCategories?: CategoryOption[];
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  // Dialog sync
  useEffect(() => {
    const el = dialogRef.current;
    if (!el) return;
    if (open) {
      if (!el.open) el.showModal();
    } else {
      if (el.open) el.close();
    }
  }, [open]);

  // Cancel on Escape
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
      aria-labelledby="invite-user-modal-title"
      className="m-auto max-h-[90dvh] w-full max-w-xl overflow-hidden rounded-2xl bg-canvas shadow-xl backdrop:bg-ink/40 backdrop:backdrop-blur-[2px] open:flex open:flex-col"
    >
      {open && (
        <InviteUserForm
          onClose={onClose}
          preloadedDepartments={preloadedDepartments}
          preloadedRoles={preloadedRoles}
          preloadedCategories={preloadedCategories}
        />
      )}
    </dialog>
  );
}

export function RegisterUserButton({
  departments,
  roles,
  categories,
}: {
  departments?: DepartmentRecord[];
  roles?: RoleOption[];
  categories?: CategoryOption[];
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={buttonClasses("primary", "sm")}
      >
        Register user
      </button>
      <InviteUserModal
        open={open}
        onClose={() => setOpen(false)}
        preloadedDepartments={departments}
        preloadedRoles={roles}
        preloadedCategories={categories}
      />
    </>
  );
}

export const RegisterUserModal = InviteUserModal;
export const InviteUserButton = RegisterUserButton;
