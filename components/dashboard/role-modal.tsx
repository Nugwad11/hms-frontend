"use client";

import {
  type FormEvent,
  type ReactNode,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { ApiError } from "@/lib/api-problem";
import {
  createRole,
  deleteRole,
  fetchPermissions,
  updateRole,
  type CreateRoleInput,
  type PermissionRecord,
  type RoleRecord,
  type UpdateRoleInput,
} from "@/lib/roles";

const inputClass =
  "w-full rounded-lg border border-line-input bg-canvas px-3 py-2 text-[0.875rem] text-ink placeholder:text-ink-faint/80 transition-colors focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-500/10 hover:border-ink-faint disabled:bg-canvas-alt disabled:text-ink-faint";

function Field({
  label,
  htmlFor,
  hint,
  required,
  error,
  children,
}: {
  label: string;
  htmlFor?: string;
  hint?: string;
  required?: boolean;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-baseline justify-between gap-2">
        <label htmlFor={htmlFor} className="text-xs font-medium text-ink">
          {label}
          {required && <span className="ml-1 text-danger-600">*</span>}
        </label>
        {hint && <span className="text-[0.6875rem] text-ink-faint">{hint}</span>}
      </div>
      {children}
      {error && <p className="text-xs text-danger-600">{error}</p>}
    </div>
  );
}

function slugifyKey(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .replace(/^[^a-z]+/, "");
}

function errorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    return `${error.message}${error.requestId ? ` (request ${error.requestId})` : ""}`;
  }
  return error instanceof Error ? error.message : "The request failed. Please try again.";
}

function formatModuleName(mod: string): string {
  return mod
    .split(/[-_]/)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

interface RoleFormProps {
  initialRole?: RoleRecord | null;
  duplicateSource?: RoleRecord | null;
  readOnly?: boolean;
  onClose: () => void;
  onSaved?: (role: RoleRecord) => void;
  onSwitchToDuplicate?: (source: RoleRecord) => void;
}

function RoleForm({
  initialRole,
  duplicateSource,
  readOnly: explicitReadOnly,
  onClose,
  onSaved,
  onSwitchToDuplicate,
}: RoleFormProps) {
  const router = useRouter();

  const isEditing = Boolean(initialRole);
  const isSystem = Boolean(initialRole?.isSystem);
  const isDuplicate = Boolean(duplicateSource);
  const isReadOnly = explicitReadOnly || isSystem;

  const initialName = duplicateSource
    ? `${duplicateSource.name} (Custom)`
    : initialRole?.name ?? "";

  const initialKey = duplicateSource
    ? slugifyKey(`${duplicateSource.key}_custom`)
    : initialRole?.key ?? "";

  const initialDescription = duplicateSource
    ? (duplicateSource.description ?? "")
    : initialRole?.description ?? "";

  const initialPermissions = useMemo(() => {
    if (duplicateSource) return new Set(duplicateSource.permissions);
    if (initialRole) return new Set(initialRole.permissions);
    return new Set<string>();
  }, [duplicateSource, initialRole]);

  const [name, setName] = useState(initialName);
  const [key, setKey] = useState(initialKey);
  const [description, setDescription] = useState(initialDescription);
  const [hasManuallyEditedKey, setHasManuallyEditedKey] = useState(
    Boolean(initialRole || duplicateSource),
  );

  const [selectedPermissions, setSelectedPermissions] =
    useState<Set<string>>(initialPermissions);
  const [permissionCatalog, setPermissionCatalog] = useState<PermissionRecord[]>([]);
  const [loadingPermissions, setLoadingPermissions] = useState(true);
  const [permissionSearch, setPermissionSearch] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const nameId = useId();
  const keyId = useId();
  const descId = useId();
  const searchId = useId();

  useEffect(() => {
    let cancelled = false;
    async function loadCatalog() {
      try {
        setLoadingPermissions(true);
        const data = await fetchPermissions();
        if (!cancelled) {
          setPermissionCatalog(data);
        }
      } catch (err) {
        // If catalogue fetch fails, synthesize items from existing role permissions if available
        if (!cancelled && (initialRole?.permissions || duplicateSource?.permissions)) {
          const fallbackPerms = Array.from(
            new Set([...(initialRole?.permissions ?? []), ...(duplicateSource?.permissions ?? [])]),
          ).map((p) => {
            const parts = p.split(":");
            return {
              key: p,
              module: parts[0] || "general",
              action: parts[1] || p,
              description: null,
              isPrivileged: false,
            };
          });
          setPermissionCatalog(fallbackPerms);
        }
      } finally {
        if (!cancelled) {
          setLoadingPermissions(false);
        }
      }
    }
    loadCatalog();
    return () => {
      cancelled = true;
    };
  }, [initialRole, duplicateSource]);

  const handleNameChange = (val: string) => {
    setName(val);
    if (!isEditing && !isDuplicate && !hasManuallyEditedKey) {
      setKey(slugifyKey(val));
    }
  };

  const togglePermission = (permKey: string) => {
    if (isReadOnly) return;
    setSelectedPermissions((prev) => {
      const next = new Set(prev);
      if (next.has(permKey)) {
        next.delete(permKey);
      } else {
        next.add(permKey);
      }
      return next;
    });
  };

  const toggleModule = (modulePerms: PermissionRecord[], selectAll: boolean) => {
    if (isReadOnly) return;
    setSelectedPermissions((prev) => {
      const next = new Set(prev);
      for (const p of modulePerms) {
        if (selectAll) {
          next.add(p.key);
        } else {
          next.delete(p.key);
        }
      }
      return next;
    });
  };

  const selectAllPermissions = () => {
    if (isReadOnly) return;
    setSelectedPermissions(new Set(permissionCatalog.map((p) => p.key)));
  };

  const deselectAllPermissions = () => {
    if (isReadOnly) return;
    setSelectedPermissions(new Set());
  };

  // Group permissions by module
  const groupedPermissions = useMemo(() => {
    const query = permissionSearch.trim().toLowerCase();
    const filtered = query
      ? permissionCatalog.filter((p) => {
          const haystack = `${p.key} ${p.module} ${p.action} ${p.description ?? ""}`.toLowerCase();
          return haystack.includes(query);
        })
      : permissionCatalog;

    const map = new Map<string, PermissionRecord[]>();
    for (const p of filtered) {
      const list = map.get(p.module) ?? [];
      list.push(p);
      map.set(p.module, list);
    }

    return Array.from(map.entries()).sort(([a], [b]) => a.localeCompare(b));
  }, [permissionCatalog, permissionSearch]);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isReadOnly) return;
    setFormError(null);

    const trimmedName = name.trim();
    if (!trimmedName) {
      setFormError("Role name is required.");
      return;
    }

    const trimmedKey = key.trim().toLowerCase();
    if (!isEditing) {
      if (!trimmedKey) {
        setFormError("Role key is required.");
        return;
      }
      if (!/^[a-z][a-z0-9_]*$/.test(trimmedKey)) {
        setFormError(
          "Role key must start with a lowercase letter and contain only lowercase letters, digits, and underscores.",
        );
        return;
      }
      if (trimmedKey.length < 2 || trimmedKey.length > 48) {
        setFormError("Role key must be between 2 and 48 characters.");
        return;
      }
    }

    setSubmitting(true);

    try {
      let savedRole: RoleRecord;
      const permsArray = Array.from(selectedPermissions);

      if (isEditing && initialRole) {
        const payload: UpdateRoleInput = {
          name: trimmedName,
          description: description.trim() ? description.trim() : null,
          permissions: permsArray,
        };
        savedRole = await updateRole(initialRole.id, payload);
      } else {
        const payload: CreateRoleInput = {
          key: trimmedKey,
          name: trimmedName,
          description: description.trim() ? description.trim() : null,
          permissions: permsArray,
        };
        savedRole = await createRole(payload);
      }

      onClose();
      router.refresh();
      onSaved?.(savedRole);
    } catch (err) {
      setFormError(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex max-h-[88dvh] flex-col overflow-hidden">
      {/* Header */}
      <div className="flex shrink-0 items-start justify-between border-b border-line px-6 py-5">
        <div>
          <div className="flex items-center gap-2">
            <h2 id="role-modal-title" className="text-[1.0625rem] font-semibold text-ink">
              {isSystem
                ? `System role: ${initialRole?.name}`
                : isEditing
                  ? `Edit role: ${initialRole?.name}`
                  : isDuplicate
                    ? `Duplicate role (${duplicateSource?.name})`
                    : "Create custom role"}
            </h2>
            {isSystem && <Badge tone="neutral">System</Badge>}
            {!isSystem && isEditing && <Badge tone="brand">Custom</Badge>}
          </div>
          <p className="mt-0.5 text-[0.8125rem] text-ink-soft">
            {isSystem
              ? "Built-in system role shared across facilities. Cannot be edited directly."
              : isEditing
                ? "Update role name, description, and permission grants."
                : "Define a tailored role bundle with granular permissions for your staff."}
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

      {/* System role notice */}
      {isSystem && (
        <div className="border-b border-brand-100 bg-brand-50/70 px-6 py-3 text-xs text-brand-900">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <p>
              <strong className="font-semibold">Notice:</strong> System roles are standardized
              templates and cannot be modified. To customize this role, create an editable copy.
            </p>
            {onSwitchToDuplicate && initialRole && (
              <button
                type="button"
                onClick={() => onSwitchToDuplicate(initialRole)}
                className="inline-flex shrink-0 items-center justify-center rounded-md bg-brand-600 px-3 py-1.5 text-xs font-medium text-white shadow-sm transition hover:bg-brand-700"
              >
                Duplicate as custom role
              </button>
            )}
          </div>
        </div>
      )}

      {/* Body */}
      <div className="space-y-5 overflow-y-auto px-6 py-5 text-left">
        {formError && (
          <div
            role="alert"
            className="rounded-lg border border-danger-200 bg-danger-50 p-3 text-xs text-danger-700"
          >
            {formError}
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field
            label="Role name"
            htmlFor={nameId}
            required={!isReadOnly}
            hint="Display name shown in user management"
          >
            <input
              id={nameId}
              type="text"
              required
              disabled={isReadOnly}
              maxLength={120}
              value={name}
              onChange={(e) => handleNameChange(e.target.value)}
              placeholder="e.g. Senior Nurse Supervisor"
              className={inputClass}
              autoFocus={!isReadOnly}
            />
          </Field>

          <Field
            label="Role key"
            htmlFor={keyId}
            required={!isEditing && !isReadOnly}
            hint={
              isEditing
                ? "Key is permanent and cannot be altered"
                : "Lowercase alphanumeric key (e.g. nurse_supervisor)"
            }
          >
            <input
              id={keyId}
              type="text"
              required
              disabled={isEditing || isReadOnly}
              maxLength={48}
              value={key}
              onChange={(e) => {
                setHasManuallyEditedKey(true);
                setKey(e.target.value.toLowerCase());
              }}
              placeholder="e.g. nurse_supervisor"
              className={`${inputClass} font-mono text-xs`}
            />
          </Field>
        </div>

        <Field
          label="Description"
          htmlFor={descId}
          hint="Optional summary of duties and granted access"
        >
          <textarea
            id={descId}
            rows={2}
            disabled={isReadOnly}
            maxLength={500}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe who this role applies to and its access boundaries..."
            className={`${inputClass} resize-none`}
          />
        </Field>

        {/* Permissions Section */}
        <div className="space-y-3 pt-2">
          <div className="flex flex-col gap-2 border-b border-line pb-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-xs font-semibold text-ink uppercase tracking-wider">
                  Permissions
                </h3>
                <span className="rounded-full bg-brand-50 px-2 py-0.5 text-[0.6875rem] font-medium text-brand-700">
                  {selectedPermissions.size} selected
                </span>
              </div>
              <p className="text-[0.75rem] text-ink-faint">
                {isReadOnly
                  ? "Permissions assigned to this system role."
                  : "Check the permissions this role should hold."}
              </p>
            </div>

            {!isReadOnly && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={selectAllPermissions}
                  className="rounded px-2 py-1 text-xs text-brand-700 transition hover:bg-brand-50"
                >
                  Select all
                </button>
                <span className="text-line-input">|</span>
                <button
                  type="button"
                  onClick={deselectAllPermissions}
                  className="rounded px-2 py-1 text-xs text-ink-soft transition hover:bg-canvas-alt hover:text-ink"
                >
                  Clear all
                </button>
              </div>
            )}
          </div>

          {/* Search filter for permissions */}
          <div className="relative">
            <input
              id={searchId}
              type="text"
              value={permissionSearch}
              onChange={(e) => setPermissionSearch(e.target.value)}
              placeholder="Filter permissions by keyword (e.g. read, write, patient, billing)..."
              className="w-full rounded-md border border-line bg-canvas-alt/50 px-3 py-1.5 text-xs text-ink placeholder:text-ink-faint/70 focus:border-brand-500 focus:bg-canvas focus:outline-none focus:ring-2 focus:ring-brand-500/10"
            />
            {permissionSearch && (
              <button
                type="button"
                onClick={() => setPermissionSearch("")}
                className="absolute right-2 top-1.5 text-xs text-ink-faint hover:text-ink"
              >
                Clear
              </button>
            )}
          </div>

          {/* Permissions list grouped by module */}
          {loadingPermissions ? (
            <div className="py-8 text-center text-xs text-ink-faint">
              Loading permission catalogue...
            </div>
          ) : groupedPermissions.length === 0 ? (
            <div className="rounded-lg border border-dashed border-line p-6 text-center text-xs text-ink-faint">
              {permissionSearch
                ? `No permissions match "${permissionSearch}".`
                : "No permissions catalogued."}
            </div>
          ) : (
            <div className="max-h-[360px] space-y-4 overflow-y-auto pr-1">
              {groupedPermissions.map(([moduleName, perms]) => {
                const selectedInModule = perms.filter((p) =>
                  selectedPermissions.has(p.key),
                ).length;
                const allSelected =
                  perms.length > 0 && selectedInModule === perms.length;

                return (
                  <div
                    key={moduleName}
                    className="rounded-lg border border-line bg-canvas/60 overflow-hidden"
                  >
                    {/* Module Header */}
                    <div className="flex items-center justify-between bg-canvas-alt/70 px-3.5 py-2">
                      <div className="flex items-center gap-2">
                        {!isReadOnly && (
                          <input
                            type="checkbox"
                            checked={allSelected}
                            onChange={(e) => toggleModule(perms, e.target.checked)}
                            className="h-3.5 w-3.5 rounded border-line text-brand-600 focus:ring-brand-500/20"
                          />
                        )}
                        <span className="text-xs font-semibold text-ink">
                          {formatModuleName(moduleName)}
                        </span>
                      </div>
                      <span className="text-[0.6875rem] text-ink-faint">
                        {selectedInModule} of {perms.length} selected
                      </span>
                    </div>

                    {/* Permissions list */}
                    <div className="grid grid-cols-1 divide-y divide-line/60 sm:grid-cols-2 sm:divide-y-0 sm:gap-px sm:bg-line/40">
                      {perms.map((perm) => {
                        const isChecked = selectedPermissions.has(perm.key);
                        return (
                          <label
                            key={perm.key}
                            className={`flex cursor-pointer items-start gap-2.5 bg-canvas p-3 transition-colors ${
                              isReadOnly
                                ? "cursor-default opacity-85"
                                : "hover:bg-brand-50/40"
                            } ${isChecked ? "bg-brand-50/20" : ""}`}
                          >
                            <input
                              type="checkbox"
                              disabled={isReadOnly}
                              checked={isChecked}
                              onChange={() => togglePermission(perm.key)}
                              className="mt-0.5 h-3.5 w-3.5 rounded border-line text-brand-600 focus:ring-brand-500/20"
                            />
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="font-mono text-[0.75rem] font-medium text-ink">
                                  {perm.key}
                                </span>
                                {perm.isPrivileged && (
                                  <span className="rounded bg-amber-100 px-1.5 py-0.2 text-[0.625rem] font-semibold text-amber-800">
                                    Privileged
                                  </span>
                                )}
                              </div>
                              {perm.description ? (
                                <p className="mt-0.5 line-clamp-2 text-[0.6875rem] text-ink-soft">
                                  {perm.description}
                                </p>
                              ) : (
                                <p className="mt-0.5 text-[0.6875rem] text-ink-faint">
                                  Action: {perm.action}
                                </p>
                              )}
                            </div>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Footer */}
      <div className="flex shrink-0 items-center justify-between border-t border-line bg-canvas-alt/40 px-6 py-4">
        <div>
          {isSystem && onSwitchToDuplicate && initialRole && (
            <button
              type="button"
              onClick={() => onSwitchToDuplicate(initialRole)}
              className={buttonClasses("secondary", "sm")}
            >
              Duplicate as custom role
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className={buttonClasses("ghost", "sm")}
          >
            {isReadOnly ? "Close" : "Cancel"}
          </button>

          {!isReadOnly && (
            <button
              type="submit"
              disabled={submitting}
              className={buttonClasses("primary", "sm")}
            >
              {submitting
                ? "Saving..."
                : isEditing
                  ? "Save changes"
                  : "Create role"}
            </button>
          )}
        </div>
      </div>
    </form>
  );
}

export function RoleModal({
  open,
  role,
  duplicateFrom,
  readOnly,
  onClose,
  onSaved,
}: {
  open: boolean;
  role?: RoleRecord | null;
  duplicateFrom?: RoleRecord | null;
  readOnly?: boolean;
  onClose: () => void;
  onSaved?: (role: RoleRecord) => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [activeDuplicateSource, setActiveDuplicateSource] = useState<RoleRecord | null>(
    duplicateFrom ?? null,
  );
  const [activeRole, setActiveRole] = useState<RoleRecord | null>(role ?? null);

  useEffect(() => {
    setActiveRole(role ?? null);
    setActiveDuplicateSource(duplicateFrom ?? null);
  }, [role, duplicateFrom]);

  const handleClose = useCallback(() => {
    onClose();
  }, [onClose]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open) {
      if (!dialog.open) {
        dialog.showModal();
      }
    } else {
      if (dialog.open) {
        dialog.close();
      }
    }
  }, [open]);

  // Handle escape key
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const onCancel = (e: Event) => {
      e.preventDefault();
      handleClose();
    };

    dialog.addEventListener("cancel", onCancel);
    return () => dialog.removeEventListener("cancel", onCancel);
  }, [handleClose]);

  // Handle backdrop clicks
  const handleBackdropClick = (e: React.MouseEvent<HTMLDialogElement>) => {
    if (e.target === dialogRef.current) {
      handleClose();
    }
  };

  const handleSwitchToDuplicate = (source: RoleRecord) => {
    setActiveRole(null);
    setActiveDuplicateSource(source);
  };

  if (!open) return null;

  return (
    <dialog
      ref={dialogRef}
      onClick={handleBackdropClick}
      aria-labelledby="role-modal-title"
      className="fixed inset-0 z-50 m-auto flex h-full max-h-[90dvh] w-full max-w-2xl flex-col rounded-xl border border-line bg-canvas p-0 text-ink shadow-2xl backdrop:bg-ink/40 backdrop:backdrop-blur-sm"
    >
      <RoleForm
        initialRole={activeRole}
        duplicateSource={activeDuplicateSource}
        readOnly={readOnly}
        onClose={handleClose}
        onSaved={onSaved}
        onSwitchToDuplicate={handleSwitchToDuplicate}
      />
    </dialog>
  );
}

export function CreateRoleButton({
  className,
  label = "Create role",
  onSaved,
}: {
  className?: string;
  label?: string;
  onSaved?: (role: RoleRecord) => void;
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={className ?? buttonClasses("primary", "sm")}
      >
        {label}
      </button>
      {open && (
        <RoleModal
          open={open}
          onClose={() => setOpen(false)}
          onSaved={onSaved}
        />
      )}
    </>
  );
}

export function EditRoleButton({
  role,
  className,
  label,
  onSaved,
}: {
  role: RoleRecord;
  className?: string;
  label?: string;
  onSaved?: (role: RoleRecord) => void;
}) {
  const [open, setOpen] = useState(false);
  const defaultLabel = role.isSystem ? "View" : "Edit";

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
        {label ?? defaultLabel}
      </button>
      {open && (
        <RoleModal
          open={open}
          role={role}
          onClose={() => setOpen(false)}
          onSaved={onSaved}
        />
      )}
    </>
  );
}

export function DuplicateRoleButton({
  role,
  className,
  label = "Duplicate",
  onSaved,
}: {
  role: RoleRecord;
  className?: string;
  label?: string;
  onSaved?: (role: RoleRecord) => void;
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        title="Create a custom role based on this access bundle"
        className={
          className ??
          "rounded px-2 py-1 text-xs font-medium text-ink-soft transition-colors hover:bg-canvas-alt hover:text-ink"
        }
      >
        {label}
      </button>
      {open && (
        <RoleModal
          open={open}
          duplicateFrom={role}
          onClose={() => setOpen(false)}
          onSaved={onSaved}
        />
      )}
    </>
  );
}

export function DeleteRoleButton({
  role,
  className,
}: {
  role: RoleRecord;
  className?: string;
}) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleDelete = async () => {
    setBusy(true);
    setError(null);
    try {
      await deleteRole(role.id);
      router.refresh();
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
      setConfirming(false);
    }
  };

  if (role.isSystem) {
    return (
      <span
        title="Built-in system roles cannot be deleted"
        className="cursor-not-allowed px-2 py-1 text-xs text-ink-faint/50"
      >
        Delete
      </span>
    );
  }

  if (role.userCount > 0) {
    return (
      <span
        title={`Reassign the ${role.userCount} staff assigned to this role before deleting`}
        className="cursor-not-allowed px-2 py-1 text-xs text-ink-faint/50"
      >
        Delete
      </span>
    );
  }

  if (confirming) {
    return (
      <span className="inline-flex items-center gap-1">
        <button
          type="button"
          disabled={busy}
          onClick={handleDelete}
          className="rounded bg-danger-600 px-2 py-0.5 text-xs font-medium text-white hover:bg-danger-700"
        >
          {busy ? "..." : "Confirm"}
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => setConfirming(false)}
          className="rounded px-1.5 py-0.5 text-xs text-ink-soft hover:bg-canvas-alt"
        >
          Cancel
        </button>
      </span>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setConfirming(true)}
        className={
          className ??
          "rounded px-2 py-1 text-xs font-medium text-danger-600 transition-colors hover:bg-danger-50 hover:text-danger-800"
        }
      >
        Delete
      </button>
      {error && <span className="text-[0.6875rem] text-danger-600">{error}</span>}
    </>
  );
}
