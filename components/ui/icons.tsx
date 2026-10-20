import type { SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement>;

function Base({ children, ...props }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      {children}
    </svg>
  );
}

export function ArrowRight(props: IconProps) {
  return (
    <Base {...props}>
      <path d="M5 12h14M13 6l6 6-6 6" />
    </Base>
  );
}

export function Check(props: IconProps) {
  return (
    <Base {...props}>
      <path d="M4.5 12.5l5 5 10-11" />
    </Base>
  );
}

export function Eye(props: IconProps) {
  return (
    <Base {...props}>
      <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" />
      <circle cx="12" cy="12" r="3" />
    </Base>
  );
}

export function EyeOff(props: IconProps) {
  return (
    <Base {...props}>
      <path d="M10.6 6.1A8.7 8.7 0 0 1 12 6c6 0 9.5 6 9.5 6a17 17 0 0 1-2.7 3.4M6.5 7.8A16.6 16.6 0 0 0 2.5 12S6 18 12 18a8.9 8.9 0 0 0 3.6-.75" />
      <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" />
      <path d="M3.5 3.5l17 17" />
    </Base>
  );
}

export function Mail(props: IconProps) {
  return (
    <Base {...props}>
      <rect x="3" y="5" width="18" height="14" rx="2.5" />
      <path d="M3.5 7.5l8.5 6 8.5-6" />
    </Base>
  );
}

export function Lock(props: IconProps) {
  return (
    <Base {...props}>
      <rect x="4.5" y="10" width="15" height="10.5" rx="2.5" />
      <path d="M8 10V7.5a4 4 0 0 1 8 0V10" />
    </Base>
  );
}

export function ShieldCheck(props: IconProps) {
  return (
    <Base {...props}>
      <path d="M12 3l7.5 3v5.2c0 4.3-3 8.2-7.5 9.8-4.5-1.6-7.5-5.5-7.5-9.8V6L12 3Z" />
      <path d="M9 12l2.2 2.2L15.2 10" />
    </Base>
  );
}

export function Users(props: IconProps) {
  return (
    <Base {...props}>
      <circle cx="9" cy="8" r="3.2" />
      <path d="M3.5 19.5c0-3 2.5-5 5.5-5s5.5 2 5.5 5" />
      <path d="M16 5.4a3.2 3.2 0 0 1 0 5.2M17.5 14.8c1.8.6 3 2.3 3 4.7" />
    </Base>
  );
}

export function User(props: IconProps) {
  return (
    <Base {...props}>
      <circle cx="12" cy="8" r="3.4" />
      <path d="M5 20c0-3.6 3.1-6 7-6s7 2.4 7 6" />
    </Base>
  );
}

export function Calendar(props: IconProps) {
  return (
    <Base {...props}>
      <rect x="3.5" y="5" width="17" height="15" rx="2.5" />
      <path d="M3.5 9.5h17M8 3.5v3M16 3.5v3" />
    </Base>
  );
}

export function Activity(props: IconProps) {
  return (
    <Base {...props}>
      <path d="M3 12.5h3.5l2.5-7 4 14 2.5-7H21" />
    </Base>
  );
}

export function Flask(props: IconProps) {
  return (
    <Base {...props}>
      <path d="M9.5 3v6.2L4.6 18a2.2 2.2 0 0 0 1.9 3.3h11a2.2 2.2 0 0 0 1.9-3.3L14.5 9.2V3" />
      <path d="M8 3h8M7.4 14.5h9.2" />
    </Base>
  );
}

export function Receipt(props: IconProps) {
  return (
    <Base {...props}>
      <path d="M6 3.5h12v17l-2.4-1.6-2.4 1.6-2.4-1.6L8.4 20.5 6 18.9v-15.4Z" />
      <path d="M9.5 8.5h5M9.5 12.5h5" />
    </Base>
  );
}

export function Chart(props: IconProps) {
  return (
    <Base {...props}>
      <path d="M4 20h16" />
      <path d="M7 20V11M12 20V4.5M17 20v-5.5" />
    </Base>
  );
}

export function Building(props: IconProps) {
  return (
    <Base {...props}>
      <path d="M4.5 20.5V5a1.5 1.5 0 0 1 1.5-1.5h8A1.5 1.5 0 0 1 15.5 5v15.5" />
      <path d="M15.5 10H19a1 1 0 0 1 1 1v9.5M3 20.5h18" />
      <path d="M8 7.5h4M8 11h4M8 14.5h4" />
    </Base>
  );
}

export function Sparkle(props: IconProps) {
  return (
    <Base {...props}>
      <path d="M12 3.5l1.7 4.8 4.8 1.7-4.8 1.7L12 16.5l-1.7-4.8-4.8-1.7 4.8-1.7L12 3.5Z" />
    </Base>
  );
}

export function FileText(props: IconProps) {
  return (
    <Base {...props}>
      <path d="M6 3.5h7.5L18.5 8v12a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-15a1 1 0 0 1 1-1Z" />
      <path d="M13.5 3.5V8h5M8.5 13h7M8.5 16.5h4.5" />
    </Base>
  );
}

export function Globe(props: IconProps) {
  return (
    <Base {...props}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M3.5 12h17M12 3.5c2.2 2.4 3.3 5.4 3.3 8.5S14.2 18.1 12 20.5c-2.2-2.4-3.3-5.4-3.3-8.5S9.8 5.9 12 3.5Z" />
    </Base>
  );
}

export function Plus(props: IconProps) {
  return (
    <Base {...props}>
      <path d="M12 5v14M5 12h14" />
    </Base>
  );
}

/* ----------------------------------------------------- dashboard / modules */

export function LayoutDashboard(props: IconProps) {
  return (
    <Base {...props}>
      <rect x="3.5" y="3.5" width="7" height="7" rx="1.8" />
      <rect x="13.5" y="3.5" width="7" height="4.5" rx="1.8" />
      <rect x="13.5" y="10.5" width="7" height="10" rx="1.8" />
      <rect x="3.5" y="13" width="7" height="7.5" rx="1.8" />
    </Base>
  );
}

export function UserSearch(props: IconProps) {
  return (
    <Base {...props}>
      <circle cx="10" cy="8" r="3.4" />
      <path d="M3.5 20c0-3.4 2.9-5.6 6.5-5.6 1.2 0 2.3.2 3.2.6" />
      <circle cx="16.5" cy="16.5" r="3" />
      <path d="M18.6 18.6L21 21" />
    </Base>
  );
}

export function CalendarDays(props: IconProps) {
  return (
    <Base {...props}>
      <rect x="3.5" y="5" width="17" height="15.5" rx="2.5" />
      <path d="M3.5 9.5h17M8 3.5v3M16 3.5v3" />
      <path d="M7.5 13h2M11.5 13h2M15.5 13h2M7.5 16.5h2M11.5 16.5h2" />
    </Base>
  );
}

export function Stethoscope(props: IconProps) {
  return (
    <Base {...props}>
      <path d="M6 3.5v5a4 4 0 0 0 8 0v-5" />
      <path d="M6 3.5H4.5M14 3.5H12.5" />
      <path d="M10 12.5v2.6a4.4 4.4 0 0 0 8.8 0v-1.6" />
      <circle cx="18.8" cy="11" r="2.2" />
    </Base>
  );
}

export function Bed(props: IconProps) {
  return (
    <Base {...props}>
      <path d="M3.5 19.5v-11M3.5 15.5h17v4" />
      <path d="M20.5 19.5v-6.8a2.7 2.7 0 0 0-2.7-2.7h-4.6a2.7 2.7 0 0 0-2.7 2.7v2.3" />
      <circle cx="7.8" cy="12.2" r="1.9" />
    </Base>
  );
}

export function ListChecks(props: IconProps) {
  return (
    <Base {...props}>
      <path d="M3.5 6.5l2 2 3-3.5M3.5 12.5l2 2 3-3.5M3.5 18.5l2 2 3-3.5" />
      <path d="M12.5 6.5h8M12.5 12.5h8M12.5 18.5h8" />
    </Base>
  );
}

export function Baby(props: IconProps) {
  return (
    <Base {...props}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M9 10.5h.01M15 10.5h.01" />
      <path d="M9 15c.9 1.1 1.9 1.6 3 1.6s2.1-.5 3-1.6" />
      <path d="M10.5 4.2c1-.8 2.4-.6 3.2.4" />
    </Base>
  );
}

export function Scan(props: IconProps) {
  return (
    <Base {...props}>
      <path d="M3.5 8.5v-3a2 2 0 0 1 2-2h3M15.5 3.5h3a2 2 0 0 1 2 2v3M20.5 15.5v3a2 2 0 0 1-2 2h-3M8.5 20.5h-3a2 2 0 0 1-2-2v-3" />
      <path d="M7 12h10" />
    </Base>
  );
}

export function Pill(props: IconProps) {
  return (
    <Base {...props}>
      <path d="M9.4 3.9a4.8 4.8 0 0 1 6.8 6.8l-5.5 5.5a4.8 4.8 0 0 1-6.8-6.8l5.5-5.5Z" />
      <path d="M7 7l6.5 6.5" />
    </Base>
  );
}

export function Syringe(props: IconProps) {
  return (
    <Base {...props}>
      <path d="M14.5 3.5l6 6M17 6l-8.4 8.4" />
      <path d="M8.6 14.4l-3 3 1.9 1.9 3-3" />
      <path d="M10.6 9.6l3.8 3.8" />
      <path d="M4.5 20.5l3.6-3.6" />
    </Base>
  );
}

export function Package(props: IconProps) {
  return (
    <Base {...props}>
      <path d="M20.5 7.8v8.4a2 2 0 0 1-1 1.7l-6.5 3.7a2 2 0 0 1-2 0l-6.5-3.7a2 2 0 0 1-1-1.7V7.8" />
      <path d="M3.9 6.9l7.1-4a2 2 0 0 1 2 0l7.1 4-8.1 4.6L3.9 6.9Z" />
      <path d="M12 11.5V21" />
    </Base>
  );
}

export function Share2(props: IconProps) {
  return (
    <Base {...props}>
      <circle cx="17.5" cy="5.5" r="2.6" />
      <circle cx="6.5" cy="12" r="2.6" />
      <circle cx="17.5" cy="18.5" r="2.6" />
      <path d="M8.8 10.8l6.4-4M8.8 13.2l6.4 4" />
    </Base>
  );
}

/* ------------------------------------------------------------ shell chrome */

export function Search(props: IconProps) {
  return (
    <Base {...props}>
      <circle cx="10.5" cy="10.5" r="6.5" />
      <path d="M15.5 15.5L20 20" />
    </Base>
  );
}

export function PanelLeft(props: IconProps) {
  return (
    <Base {...props}>
      <rect x="3.5" y="4" width="17" height="16" rx="2.5" />
      <path d="M9.5 4v16" />
    </Base>
  );
}

export function ChevronDown(props: IconProps) {
  return (
    <Base {...props}>
      <path d="M6.5 9.5L12 15l5.5-5.5" />
    </Base>
  );
}

export function ChevronRight(props: IconProps) {
  return (
    <Base {...props}>
      <path d="M9.5 6.5L15 12l-5.5 5.5" />
    </Base>
  );
}

export function Menu(props: IconProps) {
  return (
    <Base {...props}>
      <path d="M4 7h16M4 12h16M4 17h16" />
    </Base>
  );
}

export function Close(props: IconProps) {
  return (
    <Base {...props}>
      <path d="M6.5 6.5l11 11M17.5 6.5l-11 11" />
    </Base>
  );
}

export function Bell(props: IconProps) {
  return (
    <Base {...props}>
      <path d="M18 15.5V10a6 6 0 1 0-12 0v5.5L4.5 18h15L18 15.5Z" />
      <path d="M9.5 18a2.5 2.5 0 0 0 5 0" />
    </Base>
  );
}

export function Alert(props: IconProps) {
  return (
    <Base {...props}>
      <path d="M12 4.5 2.8 20h18.4L12 4.5Z" />
      <path d="M12 10v4.2M12 17h.01" />
    </Base>
  );
}

export function Clock(props: IconProps) {
  return (
    <Base {...props}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </Base>
  );
}

export function Print(props: IconProps) {
  return (
    <Base {...props}>
      <path d="M7 9V4h10v5" />
      <rect x="3.5" y="9" width="17" height="7" rx="2" />
      <path d="M7 14h10v6H7z" />
    </Base>
  );
}

export function ArrowLeft(props: IconProps) {
  return (
    <Base {...props}>
      <path d="M19 12H5M11 6l-6 6 6 6" />
    </Base>
  );
}

export function TrendingUp(props: IconProps) {
  return (
    <Base {...props}>
      <path d="M3.5 16.5 9 11l3.5 3.5L20.5 6.5" />
      <path d="M15.5 6.5h5v5" />
    </Base>
  );
}

export function Layers(props: IconProps) {
  return (
    <Base {...props}>
      <path d="M12 3.5 21 8l-9 4.5L3 8l9-4.5Z" />
      <path d="M3 12.5 12 17l9-4.5M3 16.5 12 21l9-4.5" />
    </Base>
  );
}

export function Settings(props: IconProps) {
  return (
    <Base {...props}>
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
    </Base>
  );
}

export function Upload(props: IconProps) {
  return (
    <Base {...props}>
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <polyline points="17 8 12 3 7 8" />
      <line x1="12" y1="3" x2="12" y2="15" />
    </Base>
  );
}

export function Download(props: IconProps) {
  return (
    <Base {...props}>
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <polyline points="7 10 12 15 17 10" />
      <line x1="12" y1="15" x2="12" y2="3" />
    </Base>
  );
}

export function FileSpreadsheet(props: IconProps) {
  return (
    <Base {...props}>
      <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z" />
      <polyline points="14 2 14 8 20 8" />
      <path d="M8 13h2M8 17h2M14 13h2M14 17h2" />
    </Base>
  );
}

export function Droplet(props: IconProps) {
  return (
    <Base {...props}>
      <path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z" />
    </Base>
  );
}

export function CalendarClock(props: IconProps) {
  return (
    <Base {...props}>
      <path d="M21 7.5V6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h3.5" />
      <path d="M16 2v4M8 2v4M3 10h18" />
      <circle cx="16" cy="16" r="6" />
      <path d="M16 13.5V16l1.5 1.5" />
    </Base>
  );
}