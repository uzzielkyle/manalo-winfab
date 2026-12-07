import type { ID, Timestamps } from "./common";

/** A cell or row size: a fixed value, or a share of the remaining space. */
export type SizeSpec = { mode: "fixed"; mm: number } | { mode: "remaining" };

export interface LayoutCell {
  width: SizeSpec;
  frame_type_id: ID;
}

export interface LayoutRow {
  height: SizeSpec;
  /** Left to right. */
  cells: LayoutCell[];
}

/** Table: layouts (rows stored as a JSON column). */
export interface Layout extends Timestamps {
  id: ID;
  name: string;
  /** Top to bottom. */
  rows: LayoutRow[];
  transom_profile_id: ID | null;
  transom_deduction_mm: number;
  mullion_profile_id: ID | null;
  mullion_deduction_mm: number;
  is_sample: boolean;
}
