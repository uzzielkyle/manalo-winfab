import type { Unit } from "../../types";

export type InchFormat = "fraction" | "decimal";

export const UNITS: { value: Unit; label: string; short: string }[] = [
  { value: "mm", label: "Millimeters", short: "mm" },
  { value: "cm", label: "Centimeters", short: "cm" },
  { value: "in", label: "Inches", short: "in" },
  { value: "ft", label: "Feet", short: "ft" },
];

const MM_PER: Record<Unit, number> = { mm: 1, cm: 10, in: 25.4, ft: 304.8 };

/** Rounding step per unit (inches: 1/16 when fraction, 0.01 when decimal). */
export function stepFor(unit: Unit, inchFormat: InchFormat = "fraction"): number {
  switch (unit) {
    case "mm":
      return 1;
    case "cm":
      return 0.1;
    case "in":
      return inchFormat === "fraction" ? 1 / 16 : 0.01;
    case "ft":
      return 0.01;
  }
}

function roundTo(value: number, step: number): number {
  const r = Math.round(value / step) * step;
  // Trim float noise (e.g. 0.30000000000000004).
  return Number(r.toFixed(6));
}

/** mm -> unit, rounded sensibly for that unit. */
export function fromMm(mm: number, unit: Unit, inchFormat: InchFormat = "fraction"): number {
  return roundTo(mm / MM_PER[unit], stepFor(unit, inchFormat));
}

/** unit -> mm, kept to 0.1 mm so inch fractions survive a round trip. */
export function toMm(value: number, unit: Unit): number {
  return roundTo(value * MM_PER[unit], 0.1);
}

function gcd(a: number, b: number): number {
  return b === 0 ? a : gcd(b, a % b);
}

/** 47.1875 -> "47 3/16" */
export function inchFraction(inches: number): string {
  const sign = inches < 0 ? "-" : "";
  const sixteenths = Math.round(Math.abs(inches) * 16);
  const whole = Math.floor(sixteenths / 16);
  const rest = sixteenths % 16;
  if (rest === 0) return `${sign}${whole}`;
  const d = gcd(rest, 16);
  const frac = `${rest / d}/${16 / d}`;
  return whole === 0 ? `${sign}${frac}` : `${sign}${whole} ${frac}`;
}

/** Number only, no unit suffix. Used by inputs and tables. */
export function formatValue(mm: number, unit: Unit, inchFormat: InchFormat = "fraction"): string {
  if (unit === "in" && inchFormat === "fraction") return inchFraction(mm / MM_PER.in);
  const v = fromMm(mm, unit, inchFormat);
  const decimals = unit === "mm" ? 0 : unit === "cm" ? 1 : 2;
  return v.toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
}

/** Display string with unit, e.g. "1,500 mm", "59 1/16 in". */
export function formatLength(mm: number, unit: Unit, inchFormat: InchFormat = "fraction"): string {
  return `${formatValue(mm, unit, inchFormat)} ${unit}`;
}

/**
 * Parse user input in the given unit to mm. Accepts decimals, thousands
 * separators, and inch fractions ("47 3/16", "47-3/16", "3/4").
 * Returns null when the text is not a number.
 */
export function parseLength(text: string, unit: Unit): number | null {
  const s = text.trim().replace(/,/g, "");
  if (s === "") return null;
  const m = /^(-)?(?:(\d+(?:\.\d+)?)(?:[\s-]+(\d+)\/(\d+))?|(\d+)\/(\d+))$/.exec(s);
  if (!m) return null;
  const [, neg, whole, fn, fd, on, od] = m;
  let value: number;
  if (on !== undefined && od !== undefined) {
    if (Number(od) === 0) return null;
    value = Number(on) / Number(od);
  } else {
    value = Number(whole);
    if (fn !== undefined && fd !== undefined) {
      if (Number(fd) === 0) return null;
      value += Number(fn) / Number(fd);
    }
  }
  return toMm(neg ? -value : value, unit);
}
