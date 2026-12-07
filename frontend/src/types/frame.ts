import type { ID, Timestamps } from "./common";

export type OpeningStyle = "fixed" | "sliding" | "casement" | "awning";
export type CutBasis = "width" | "height";

/** Table: frame_types */
export interface FrameType extends Timestamps {
  id: ID;
  name: string;
  opening_style: OpeningStyle;
  /** 1 for fixed/casement/awning; 2, 3 or 4 for sliding. */
  panels: number;
  glass_material_id: ID | null;
  glass_width_divisor: number;
  glass_width_deduction_mm: number;
  glass_height_deduction_mm: number;
  is_sample: boolean;
}

/** Table: frame_cuts. Length = dimension / divisor - deduction. */
export interface FrameCut {
  id: ID;
  frame_type_id: ID;
  label: string;
  profile_id: ID;
  based_on: CutBasis;
  quantity: number;
  divisor: number;
  deduction_mm: number;
  sort_order: number;
}

/** Table: frame_accessories. Quantity per window. */
export interface FrameAccessory {
  id: ID;
  frame_type_id: ID;
  accessory_id: ID;
  quantity: number;
}

/** API shape: a frame type with its child rows. */
export interface FrameTypeDetail extends FrameType {
  cuts: FrameCut[];
  accessories: FrameAccessory[];
}
