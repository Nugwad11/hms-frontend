import {
  Activity,
  Baby,
  Bed,
  CalendarClock,
  CalendarDays,
  Droplet,
  FileSpreadsheet,
  FileText,
  Flask,
  Layers,
  LayoutDashboard,
  ListChecks,
  Package,
  Pill,
  Receipt,
  Scan,
  Settings,
  Share2,
  ShieldCheck,
  Stethoscope,
  Syringe,
  UserSearch,
  Users,
} from "@/components/ui/icons";

/**
 * Sidebar module map.
 *
 * Labels mirror the module titles in /docs one-for-one so the running app and
 * the written specification stay in step. This module holds no data — queue
 * badges are resolved from `getNavCounts()` in lib/counts.ts, which runs on the
 * server, so nothing here needs to be a client component.
 */

export type IconComponent = (props: React.SVGProps<SVGSVGElement>) => React.ReactElement;

export interface NavItem {
  label: string;
  href: string;
  icon: IconComponent;
  /** Show a divider above this item to separate sub-sections within a group. */
  separated?: boolean;
  /**
   * Permissions required to view this item.
   * If any of the listed permissions is held (or wildcard `module:*`), the item is shown.
   * If undefined or empty, the item is accessible to all authenticated users.
   */
  permissions?: string[];
}

export interface NavGroup {
  label: string;
  items: NavItem[];
}

export const NAV_GROUPS: NavGroup[] = [
  {
    label: "Overview",
    items: [{ label: "Dashboard", href: "/dashboard", icon: LayoutDashboard }],
  },
  {
    label: "Patients",
    items: [
      { label: "Find & Create", href: "/dashboard/patients", icon: UserSearch, permissions: ["patients:read"] },
      { label: "Appointments", href: "/dashboard/appointments", icon: CalendarDays, permissions: ["scheduling:read"] },
      { label: "GOPD", href: "/dashboard/encounters?clinic=gopd", icon: Stethoscope, permissions: ["encounters:read"] },
      { label: "Encounters", href: "/dashboard/encounters", icon: Stethoscope, permissions: ["encounters:read"] },
    ],
  },
  {
    label: "Wards",
    items: [
      { label: "Wards", href: "/dashboard/wards", icon: Bed, permissions: ["inpatient:read"] },
    ],
  },
  {
    label: "Inpatient",
    items: [
      { label: "Inpatient Care", href: "/dashboard/inpatients", icon: Bed, permissions: ["inpatient:read"] },
      { label: "Clinical Tasks", href: "/dashboard/clinical-tasks", icon: ListChecks, permissions: ["nursing:read"] },
      { label: "Antenatal", href: "/dashboard/antenatal", icon: Baby, permissions: ["antenatal:read"] },
      { label: "Physiotherapy", href: "/dashboard/physiotherapy", icon: Activity, permissions: ["physiotherapy:read"] },
    ],
  },
  {
    label: "Diagnostics",
    items: [
      { label: "Laboratory", href: "/dashboard/lab", icon: Flask, permissions: ["lab:read"] },
      { label: "Blood Bank", href: "/dashboard/blood-bank", icon: Droplet, permissions: ["lab:read"] },
      { label: "Imaging", href: "/dashboard/imaging", icon: Scan, permissions: ["imaging:read"] },
    ],
  },
  {
    label: "Therapy & Orders",
    items: [
      { label: "Pharmacy", href: "/dashboard/pharmacy", icon: Pill, permissions: ["pharmacy:read"] },
      { label: "Procedures", href: "/dashboard/procedures", icon: Syringe, permissions: ["procedures:read"] },
      {
        label: "Non-Drug Consumables",
        href: "/dashboard/consumables",
        icon: Package,
        permissions: ["consumables:read"],
      },
    ],
  },
  {
    label: "Records",
    items: [
      { label: "Medical Reports", href: "/dashboard/medical-reports", icon: FileText, permissions: ["medical_reports:read"] },
      { label: "Referrals", href: "/dashboard/referrals", icon: Share2, permissions: ["referrals:read"] },
    ],
  },
  {
    label: "Financial",
    items: [
      { label: "Billing & Revenue", href: "/dashboard/billing", icon: Receipt, permissions: ["billing:read"] },
      { label: "Payments", href: "/dashboard/payments", icon: Activity, permissions: ["billing:read"] },
      { label: "Tariff & Fees", href: "/dashboard/fees", icon: Layers, permissions: ["billing:read"] },
      { label: "Accounting", href: "/dashboard/accounting", icon: FileSpreadsheet, permissions: ["billing:read"] },
    ],
  },
  {
    label: "Supplies",
    items: [{ label: "Inventory", href: "/dashboard/inventory", icon: Package, permissions: ["inventory:read"] }],
  },
  {
    label: "Administration",
    items: [
      { label: "Staff & Users", href: "/dashboard/admin/users", icon: Users, permissions: ["admin:manage_users"] },
      { label: "Staff Shift Manager", href: "/dashboard/admin/shifts", icon: CalendarClock, permissions: ["admin:manage_users"] },
      { label: "Departments", href: "/dashboard/admin/departments", icon: Users, permissions: ["admin:manage_users"] },
      { label: "User Categories", href: "/dashboard/admin/user-categories", icon: Users, permissions: ["admin:manage_users"] },
      { label: "Roles & Permissions", href: "/dashboard/admin/roles", icon: ShieldCheck, permissions: ["admin:manage_roles"] },
      { label: "Hospital Settings", href: "/dashboard/admin/settings", icon: Settings, permissions: ["admin:manage_users"] },
    ],
  },
];

export function hasPermission(granted: ReadonlySet<string>, required: string): boolean {
  if (granted.has(required)) return true;
  const [mod] = required.split(":");
  return mod !== undefined && granted.has(`${mod}:*`);
}

export function filterNavByPermissions(
  groups: NavGroup[],
  userPermissions: string[] | readonly string[] | Set<string>,
): NavGroup[] {
  const permSet = userPermissions instanceof Set ? userPermissions : new Set(userPermissions);

  return groups
    .map((group) => {
      const visibleItems = group.items.filter((item) => {
        if (!item.permissions || item.permissions.length === 0) return true;
        return item.permissions.some((req) => hasPermission(permSet, req));
      });
      return {
        ...group,
        items: visibleItems,
      };
    })
    .filter((group) => group.items.length > 0);
}

export function allNavItems(): NavItem[] {
  return NAV_GROUPS.flatMap((group) => group.items);
}