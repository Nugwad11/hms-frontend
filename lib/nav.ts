import {
  Activity,
  Baby,
  Bed,
  CalendarClock,
  CalendarDays,
  Droplet,
  FileText,
  Flask,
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
      { label: "Find & Create", href: "/dashboard/patients", icon: UserSearch },
      { label: "Appointments", href: "/dashboard/appointments", icon: CalendarDays },
      { label: "GOPD", href: "/dashboard/encounters?clinic=gopd", icon: Stethoscope },
      { label: "Encounters", href: "/dashboard/encounters", icon: Stethoscope },
    ],
  },
  {
    label: "Wards",
    items: [
      { label: "Wards", href: "/dashboard/wards", icon: Bed },
    ],
  },
  {
    label: "Inpatient",
    items: [
      { label: "Inpatient Care", href: "/dashboard/inpatients", icon: Bed },
      { label: "Clinical Tasks", href: "/dashboard/clinical-tasks", icon: ListChecks },
      { label: "Antenatal", href: "/dashboard/antenatal", icon: Baby },
      { label: "Physiotherapy", href: "/dashboard/physiotherapy", icon: Activity },
    ],
  },
  {
    label: "Diagnostics",
    items: [
      { label: "Laboratory", href: "/dashboard/lab", icon: Flask },
      { label: "Blood Bank", href: "/dashboard/blood-bank", icon: Droplet },
      { label: "Imaging", href: "/dashboard/imaging", icon: Scan },
    ],
  },
  {
    label: "Therapy & Orders",
    items: [
      { label: "Pharmacy", href: "/dashboard/pharmacy", icon: Pill },
      { label: "Procedures", href: "/dashboard/procedures", icon: Syringe },
      {
        label: "Non-Drug Consumables",
        href: "/dashboard/consumables",
        icon: Package,
      },
    ],
  },
  {
    label: "Records",
    items: [
      { label: "Medical Reports", href: "/dashboard/medical-reports", icon: FileText },
      { label: "Referrals", href: "/dashboard/referrals", icon: Share2 },
    ],
  },
  {
    label: "Financial",
    items: [
      { label: "Fees", href: "/dashboard/fees", icon: Receipt },
      { label: "Payments", href: "/dashboard/payments", icon: Activity },
    ],
  },
  {
    label: "Supplies",
    items: [{ label: "Inventory", href: "/dashboard/inventory", icon: Package }],
  },
  {
    label: "Administration",
    items: [
      { label: "Staff & Users", href: "/dashboard/admin/users", icon: Users },
      { label: "Staff Shift Manager", href: "/dashboard/admin/shifts", icon: CalendarClock },
      { label: "Departments", href: "/dashboard/admin/departments", icon: Users },
      { label: "User Categories", href: "/dashboard/admin/user-categories", icon: Users },
      { label: "Roles & Permissions", href: "/dashboard/admin/roles", icon: ShieldCheck },
      { label: "Hospital Settings", href: "/dashboard/admin/settings", icon: Settings },
    ],
  },
];

export function allNavItems(): NavItem[] {
  return NAV_GROUPS.flatMap((group) => group.items);
}