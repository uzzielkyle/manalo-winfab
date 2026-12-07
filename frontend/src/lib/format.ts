import { prefs } from "../stores/prefs";
import { formatLength, formatValue } from "./calc/units";

/** Money in PHP, following the currency display preference. Reactive when read in JSX. */
export function money(v: number): string {
  const n = v.toLocaleString("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return prefs().currency_display === "symbol" ? `₱${n}` : `PHP ${n}`;
}

/** Length in the selected unit, with suffix. */
export function len(mm: number): string {
  const p = prefs();
  return formatLength(mm, p.unit, p.inch_format);
}

/** Length in the selected unit, number only. */
export function lenValue(mm: number): string {
  const p = prefs();
  return formatValue(mm, p.unit, p.inch_format);
}

export const unitLabel = () => prefs().unit;

export function date(iso: string): string {
  const d = new Date(iso.length === 10 ? `${iso}T00:00:00` : iso);
  return d.toLocaleDateString("en-PH", { year: "numeric", month: "short", day: "numeric" });
}

export function addDays(iso: string, days: number): string {
  const d = new Date(`${iso}T00:00:00`);
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

export const today = () => new Date().toISOString().slice(0, 10);

export function errorMessage(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}
