import type { ID } from "./common";
import type { FrameTypeDetail } from "./frame";
import type { Layout } from "./layout";
import type { Material, PriceUnit } from "./material";

/** Everything the calculator needs to know about the catalog. */
export interface Catalog {
  materials: Material[];
  frames: FrameTypeDetail[];
  layouts: Layout[];
  blade_thickness_mm: number;
}

/** A window as the calculator sees it (saved or not). */
export interface JobWindow {
  id: ID;
  label: string;
  frame_type_id: ID | null;
  layout_id: ID | null;
  width_mm: number;
  height_mm: number;
  quantity: number;
}

export interface Pricing {
  labor_amount: number;
  markup_pct: number;
  discount_amount: number;
}

/** One cut length for one window. qty already includes window quantity. */
export interface CutPiece {
  window_id: ID;
  window_label: string;
  part: string;
  profile_id: ID;
  length_mm: number;
  qty: number;
}

export interface GlassPiece {
  window_id: ID;
  window_label: string;
  glass_material_id: ID | null;
  width_mm: number;
  height_mm: number;
  qty: number;
}

export interface AccessoryLine {
  window_id: ID;
  window_label: string;
  accessory_id: ID;
  qty: number;
}

export interface PackedBar {
  /** Cut lengths in mm, in cutting order. */
  cuts: number[];
  leftover_mm: number;
}

export interface BarPlan {
  profile_id: ID;
  bar_length_mm: number;
  blade_mm: number;
  bars: PackedBar[];
  /** Cuts longer than the stock bar; cannot be packed. */
  oversize: number[];
}

export interface PlacedPiece {
  /** Offset from the sheet's top-left, mm. */
  x: number;
  y: number;
  /** Size as placed (may be rotated). */
  width_mm: number;
  height_mm: number;
  label: string;
  rotated: boolean;
}

export interface CutSheet {
  pieces: PlacedPiece[];
  used_area_mm2: number;
}

export interface SheetPlan {
  material_id: ID;
  sheet_width_mm: number;
  sheet_height_mm: number;
  sheets: CutSheet[];
  /** Pieces that do not fit the stock sheet in either direction. */
  oversize: { label: string; width_mm: number; height_mm: number }[];
}

export interface PurchaseLine {
  material_id: ID;
  qty: number;
  unit: PriceUnit;
  unit_price: number;
  cost: number;
}

export interface WindowPrice {
  window_id: ID;
  material_cost: number;
  unit_price: number;
  amount: number;
}

export interface QuoteTotals {
  windows: WindowPrice[];
  subtotal: number;
  markup_pct: number;
  markup: number;
  labor: number;
  discount: number;
  total: number;
}

export interface JobResult {
  cuts: CutPiece[];
  glass: GlassPiece[];
  accessories: AccessoryLine[];
  barPlans: BarPlan[];
  glassPlans: SheetPlan[];
  purchase: PurchaseLine[];
  totals: QuoteTotals;
  warnings: string[];
}
