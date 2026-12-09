import { AMBER_DESIGNS } from "./catalog.ts";
import { AMBER_MATERIALS } from "./materials.ts";
import type { AmberDesign } from "./types.ts";

const workbookSeries = new Set(AMBER_MATERIALS.map((material) => material.series));

export function shopSeries(design: AmberDesign) {
  return design.series === "GLASS-ONLY" ? "Glass" : design.series;
}

// Retain the full calculation catalog so saved estimates can still be opened.
export const SHOP_TEMPLATES = AMBER_DESIGNS.filter((design) => workbookSeries.has(shopSeries(design)));
