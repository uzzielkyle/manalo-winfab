import type { PackedBar } from "../../types";

export interface PackResult {
  bars: PackedBar[];
  oversize: number[];
}

/**
 * First-fit decreasing. Each cut uses its length plus one blade kerf; the
 * last cut on a bar may run to the bar end without a kerf.
 */
export function packBars(lengths: number[], barLength: number, blade: number): PackResult {
  const sorted = [...lengths].sort((a, b) => b - a);
  const bars: { cuts: number[]; remaining: number }[] = [];
  const oversize: number[] = [];

  for (const len of sorted) {
    if (len <= 0) continue;
    if (len > barLength) {
      oversize.push(len);
      continue;
    }
    const bar = bars.find((b) => b.remaining >= len);
    if (bar) {
      bar.cuts.push(len);
      bar.remaining -= len + blade;
    } else {
      bars.push({ cuts: [len], remaining: barLength - len - blade });
    }
  }

  return {
    bars: bars.map((b) => ({ cuts: b.cuts, leftover_mm: Math.max(0, b.remaining) })),
    oversize,
  };
}

/** Expand {length, qty} pairs into a flat list of lengths. */
export function expand(pieces: { length_mm: number; qty: number }[]): number[] {
  return pieces.flatMap((p) => Array.from({ length: p.qty }, () => p.length_mm));
}
