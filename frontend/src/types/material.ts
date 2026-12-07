import type { ID, Timestamps } from "./common";

export type MaterialKind = "profile" | "glass" | "accessory";
export type PriceUnit = "bar" | "sqm" | "piece";

/** Table: materials */
export interface Material extends Timestamps {
  id: ID;
  kind: MaterialKind;
  code: string;
  name: string;
  color: string | null;
  /** Price in PHP per price_unit. */
  price: number;
  price_unit: PriceUnit;
  /** Profiles only: stock bar length. */
  bar_length_mm: number | null;
  /** Glass only. */
  thickness_mm: number | null;
  /** Glass only: stock sheet size used by the glass cutting plan. */
  sheet_width_mm: number | null;
  sheet_height_mm: number | null;
  is_sample: boolean;
}

export const PRICE_UNIT_BY_KIND: Record<MaterialKind, PriceUnit> = {
  profile: "bar",
  glass: "sqm",
  accessory: "piece",
};
