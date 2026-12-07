import type { Layout, SizeSpec } from "../../types";

export interface ResolvedCell {
  row: number;
  col: number;
  /** Offset from the top-left of the opening, mm. */
  x: number;
  y: number;
  width_mm: number;
  height_mm: number;
  frame_type_id: string;
}

export interface ResolvedBar {
  x: number;
  y: number;
  length_mm: number;
}

export interface ResolvedLayout {
  cells: ResolvedCell[];
  /** Horizontal bars between rows. */
  transoms: ResolvedBar[];
  /** Vertical bars between cells in a row. */
  mullions: ResolvedBar[];
  warnings: string[];
}

/**
 * Fixed sizes are taken first; "remaining" entries split what is left equally.
 * With no "remaining" entry, any difference is reported as a warning.
 */
export function resolveSizes(specs: SizeSpec[], total: number): { sizes: number[]; warning: string | null } {
  const fixed = specs.reduce((sum, s) => sum + (s.mode === "fixed" ? s.mm : 0), 0);
  const flexible = specs.filter((s) => s.mode === "remaining").length;
  const left = total - fixed;
  let warning: string | null = null;
  if (flexible === 0 && Math.abs(left) > 0.5) warning = `Fixed sizes add up to ${fixed} mm but the opening is ${total} mm`;
  if (flexible > 0 && left <= 0) warning = `Fixed sizes leave no remaining space (${fixed} of ${total} mm)`;
  const share = flexible > 0 ? Math.max(0, left) / flexible : 0;
  return { sizes: specs.map((s) => (s.mode === "fixed" ? s.mm : share)), warning };
}

export function resolveLayout(layout: Pick<Layout, "rows" | "transom_deduction_mm" | "mullion_deduction_mm">, width: number, height: number): ResolvedLayout {
  const warnings: string[] = [];
  const cells: ResolvedCell[] = [];
  const transoms: ResolvedBar[] = [];
  const mullions: ResolvedBar[] = [];

  const rowSizes = resolveSizes(layout.rows.map((r) => r.height), height);
  if (rowSizes.warning) warnings.push(`Rows: ${rowSizes.warning}`);

  let y = 0;
  layout.rows.forEach((row, r) => {
    const rowHeight = rowSizes.sizes[r] ?? 0;
    if (r > 0) transoms.push({ x: 0, y, length_mm: Math.round(width - layout.transom_deduction_mm) });
    const colSizes = resolveSizes(row.cells.map((c) => c.width), width);
    if (colSizes.warning) warnings.push(`Row ${r + 1}: ${colSizes.warning}`);
    let x = 0;
    row.cells.forEach((cell, c) => {
      const cellWidth = colSizes.sizes[c] ?? 0;
      if (c > 0) mullions.push({ x, y, length_mm: Math.round(rowHeight - layout.mullion_deduction_mm) });
      cells.push({ row: r, col: c, x, y, width_mm: Math.round(cellWidth), height_mm: Math.round(rowHeight), frame_type_id: cell.frame_type_id });
      x += cellWidth;
    });
    y += rowHeight;
  });

  return { cells, transoms, mullions, warnings };
}
