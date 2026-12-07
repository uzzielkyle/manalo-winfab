import type { CutSheet, PlacedPiece } from "../../types";

export interface SheetPiece {
  label: string;
  width_mm: number;
  height_mm: number;
}

export interface SheetPackResult {
  sheets: CutSheet[];
  oversize: SheetPiece[];
}

interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface OpenSheet {
  free: Rect[];
  pieces: PlacedPiece[];
}

type Order = (a: SheetPiece, b: SheetPiece) => number;

const ORDERS: Order[] = [
  (a, b) => b.width_mm * b.height_mm - a.width_mm * a.height_mm,
  (a, b) => Math.max(b.width_mm, b.height_mm) - Math.max(a.width_mm, a.height_mm),
  (a, b) => Math.min(b.width_mm, b.height_mm) - Math.min(a.width_mm, a.height_mm),
];

/**
 * Guillotine packing: each placed piece splits its free rectangle into two
 * with one straight cut, so every cut runs edge to edge (score and snap).
 * Pieces may be turned. Several piece orders are tried; the result with the
 * fewest sheets (then the emptiest last sheet) wins. `gap` is the allowance
 * left around each piece.
 */
export function packSheets(pieces: SheetPiece[], sheetW: number, sheetH: number, gap = 0): SheetPackResult {
  const fits = (w: number, h: number) => (w <= sheetW && h <= sheetH) || (h <= sheetW && w <= sheetH);
  const valid = pieces.filter((p) => p.width_mm > 0 && p.height_mm > 0);
  const oversize = valid.filter((p) => !fits(p.width_mm, p.height_mm));
  const packable = valid.filter((p) => fits(p.width_mm, p.height_mm));

  let best: CutSheet[] | null = null;
  const score = (s: CutSheet[]) => s.length * 1e13 + (s.at(-1)?.used_area_mm2 ?? 0);
  for (const order of ORDERS) {
    const sheets = packOrdered([...packable].sort(order), sheetW, sheetH, gap);
    if (!best || score(sheets) < score(best)) best = sheets;
  }
  return { sheets: best ?? [], oversize };
}

function packOrdered(pieces: SheetPiece[], sheetW: number, sheetH: number, gap: number): CutSheet[] {
  const sheets: OpenSheet[] = [];

  for (const p of pieces) {
    const w0 = p.width_mm + gap;
    const h0 = p.height_mm + gap;
    let choice: { sheet: OpenSheet; rect: number; w: number; h: number; rotated: boolean; waste: number } | null = null;

    for (const sheet of sheets) {
      sheet.free.forEach((r, i) => {
        for (const [w, h, rotated] of [
          [w0, h0, false],
          [h0, w0, true],
        ] as [number, number, boolean][]) {
          if (w <= r.w && h <= r.h) {
            const waste = r.w * r.h - w * h;
            if (!choice || waste < choice.waste) choice = { sheet, rect: i, w, h, rotated, waste };
          }
        }
      });
      if (choice) break; // first sheet with room, best fit inside it
    }

    if (!choice) {
      const sheet: OpenSheet = { free: [{ x: 0, y: 0, w: sheetW + gap, h: sheetH + gap }], pieces: [] };
      sheets.push(sheet);
      const rotated = !(w0 <= sheetW + gap && h0 <= sheetH + gap);
      choice = { sheet, rect: 0, w: rotated ? h0 : w0, h: rotated ? w0 : h0, rotated, waste: 0 };
    }

    const c: { sheet: OpenSheet; rect: number; w: number; h: number; rotated: boolean } = choice;
    const r = c.sheet.free[c.rect]!;
    c.sheet.pieces.push({ x: r.x, y: r.y, width_mm: c.w - gap, height_mm: c.h - gap, label: p.label, rotated: c.rotated });
    // Split the leftover along the shorter leftover axis (keeps big offcuts whole).
    const right = r.w - c.w;
    const below = r.h - c.h;
    const next: Rect[] =
      right < below
        ? [
            { x: r.x + c.w, y: r.y, w: right, h: c.h },
            { x: r.x, y: r.y + c.h, w: r.w, h: below },
          ]
        : [
            { x: r.x + c.w, y: r.y, w: right, h: r.h },
            { x: r.x, y: r.y + c.h, w: c.w, h: below },
          ];
    c.sheet.free.splice(c.rect, 1, ...next.filter((n) => n.w > 0 && n.h > 0));
  }

  return sheets.map((s) => ({ pieces: s.pieces, used_area_mm2: s.pieces.reduce((a, x) => a + x.width_mm * x.height_mm, 0) }));
}
