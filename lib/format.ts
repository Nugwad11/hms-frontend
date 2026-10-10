/**
 * Display formatting.
 *
 * The placeholder dataset is fixed-dated, so times and dates are formatted by
 * slicing the ISO string instead of going through `Date`. That keeps rendering
 * deterministic regardless of the machine's timezone.
 */

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

const money = new Intl.NumberFormat("en-NG", {
  style: "currency",
  currency: "NGN",
  maximumFractionDigits: 0,
});

const number = new Intl.NumberFormat("en-NG");

/** "2016-05-04T09:42:00Z" → "09:42" */
export function formatTime(iso?: string): string {
  if (!iso) return "—";
  const i = iso.indexOf("T");
  return i === -1 ? "—" : iso.slice(i + 1, i + 6);
}

/** "2016-05-04T09:42:00Z" → "4 May 2016" */
export function formatDate(iso?: string): string {
  if (!iso) return "—";
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  if (!y || !m || !d) return "—";
  return `${d} ${MONTHS[m - 1]} ${y}`;
}

/** "2016-05-04T09:42:00Z" → "4 May 2016, 09:42" */
export function formatDateTime(iso?: string): string {
  if (!iso) return "—";
  return `${formatDate(iso)}, ${formatTime(iso)}`;
}

/** "2016-05-04" → "Wednesday 4 May 2016" */
export function formatDateLong(iso: string): string {
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return `${DAYS[date.getUTCDay()]} ${d} ${MONTHS[m - 1]} ${y}`;
}

/** "2016-05-04" → "Tue 4 May" */
export function formatDayShort(iso: string): string {
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return `${DAYS[date.getUTCDay()].slice(0, 3)} ${d} ${MONTHS[m - 1]}`;
}

/** Whole days between two ISO dates (b − a). */
export function daysBetween(a: string, b: string): number {
  const toUTC = (iso: string) => {
    const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
    return Date.UTC(y, m - 1, d);
  };
  return Math.round((toUTC(b) - toUTC(a)) / 86_400_000);
}

/** "2 days ago", "in 3 days", "Today", "Yesterday". */
export function relativeDay(iso: string, today: string): string {
  const delta = daysBetween(today, iso);
  if (delta === 0) return "Today";
  if (delta === 1) return "Yesterday";
  if (delta === -1) return "Tomorrow";
  if (delta < 0) return `${Math.abs(delta)} days ago`;
  return `in ${delta} days`;
}

export function formatMoney(amount?: number): string {
  if (amount === undefined) return "—";
  return money.format(amount);
}

/** Compact money for dense table cells: ₦1.48m, ₦425k. */
export function formatMoneyCompact(amount: number): string {
  if (amount >= 1_000_000) return `₦${(amount / 1_000_000).toFixed(2)}m`;
  if (amount >= 1_000) return `₦${Math.round(amount / 1_000)}k`;
  return money.format(amount);
}

export function formatNumber(value: number): string {
  return number.format(value);
}

/** Age from a date of birth, in whole years. */
export function ageFrom(dateOfBirth: string, today: string): number {
  const [by, bm, bd] = dateOfBirth.split("-").map(Number);
  const [ty, tm, td] = today.slice(0, 10).split("-").map(Number);
  let age = ty - by;
  if (tm < bm || (tm === bm && td < bd)) age -= 1;
  return age;
}

export function patientInitials(firstName: string, lastName: string): string {
  return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();
}
