import { amberJob } from "../amber/estimate";
import type { AccessoryLine, BarPlan, Catalog, CutPiece, GlassPiece, JobResult, JobWindow, Material, Pricing, PurchaseLine, SheetPlan } from "../../types";
import { frameAccessories, frameCuts, frameGlass, type Opening } from "./cuts";
import { resolveLayout } from "./layout";
import { expand, packBars } from "./packing";
import { materialCostByWindow, quoteTotals, round2 } from "./pricing";
import { packSheets, type SheetPiece } from "./sheets";

export * from "./units";
export * from "./cuts";
export * from "./layout";
export * from "./packing";
export * from "./pricing";
export * from "./sheets";

/** Calculate cuts, glass, accessories, bar plans, purchase list and totals. */
export function calculateJob(windows: JobWindow[], catalog: Catalog, pricing: Pricing): JobResult {
  const custom = windows.filter((window) => !window.amber);
  const useAmber = custom.length < windows.length;
  const customPricing = !useAmber ? pricing : {
    ...pricing, discount_amount: 0, labor_amount: custom.length ? pricing.labor_amount : 0,
  };
  return amberJob(windows, pricing, calculateCustomJob(custom, catalog, customPricing));
}

function calculateCustomJob(windows: JobWindow[], catalog: Catalog, pricing: Pricing): JobResult {
  const materials = new Map(catalog.materials.map((m) => [m.id, m]));
  const frames = new Map(catalog.frames.map((f) => [f.id, f]));
  const layouts = new Map(catalog.layouts.map((l) => [l.id, l]));
  const cuts: CutPiece[] = [];
  const glass: GlassPiece[] = [];
  const accessories: AccessoryLine[] = [];
  const warnings: string[] = [];

  const addFrame = (frameId: string, o: Opening) => {
    const frame = frames.get(frameId);
    if (!frame) {
      warnings.push(`${o.window_label}: frame type not found`);
      return;
    }
    cuts.push(...frameCuts(frame, o));
    glass.push(frameGlass(frame, o));
    accessories.push(...frameAccessories(frame, o));
  };

  for (const w of windows) {
    if (w.width_mm <= 0 || w.height_mm <= 0 || w.quantity <= 0) {
      warnings.push(`${w.label || "Window"}: width, height and qty must be more than 0`);
      continue;
    }
    if (w.frame_type_id) {
      addFrame(w.frame_type_id, { window_id: w.id, window_label: w.label, width_mm: w.width_mm, height_mm: w.height_mm, quantity: w.quantity });
      continue;
    }
    const layout = w.layout_id ? layouts.get(w.layout_id) : undefined;
    if (!layout) {
      warnings.push(`${w.label}: choose a frame type or layout`);
      continue;
    }
    const resolved = resolveLayout(layout, w.width_mm, w.height_mm);
    warnings.push(...resolved.warnings.map((m) => `${w.label}: ${m}`));
    for (const cell of resolved.cells) {
      const label = `${w.label} (R${cell.row + 1}C${cell.col + 1})`;
      addFrame(cell.frame_type_id, { window_id: w.id, window_label: label, width_mm: cell.width_mm, height_mm: cell.height_mm, quantity: w.quantity });
    }
    if (layout.transom_profile_id) {
      for (const t of resolved.transoms)
        cuts.push({ window_id: w.id, window_label: w.label, part: "Transom", profile_id: layout.transom_profile_id, length_mm: t.length_mm, qty: w.quantity });
    }
    if (layout.mullion_profile_id) {
      for (const m of resolved.mullions)
        cuts.push({ window_id: w.id, window_label: w.label, part: "Mullion", profile_id: layout.mullion_profile_id, length_mm: m.length_mm, qty: w.quantity });
    }
  }

  for (const c of cuts) if (c.length_mm <= 0) warnings.push(`${c.window_label}: ${c.part} has a length of ${c.length_mm} mm`);
  for (const g of glass) if (g.width_mm <= 0 || g.height_mm <= 0) warnings.push(`${g.window_label}: glass size is not valid`);

  const barPlans = planBars(cuts, materials, catalog.blade_thickness_mm);
  for (const p of barPlans) {
    const name = materials.get(p.profile_id)?.name ?? p.profile_id;
    if (p.oversize.length) warnings.push(`${name}: ${p.oversize.length} cut(s) longer than the ${p.bar_length_mm} mm stock bar`);
  }

  const glassPlans = planGlass(glass, materials);
  for (const p of glassPlans) {
    const name = materials.get(p.material_id)?.name ?? p.material_id;
    if (p.oversize.length) warnings.push(`${name}: ${p.oversize.length} glass piece(s) larger than the stock sheet`);
  }

  const purchase = purchaseList(barPlans, glass, accessories, materials);
  const totals = quoteTotals(windows, materialCostByWindow(materials, cuts, glass, accessories), pricing);
  return { cuts, glass, accessories, barPlans, glassPlans, purchase, totals, warnings };
}

function planBars(cuts: CutPiece[], materials: Map<string, Material>, blade: number): BarPlan[] {
  const byProfile = new Map<string, CutPiece[]>();
  for (const c of cuts) byProfile.set(c.profile_id, [...(byProfile.get(c.profile_id) ?? []), c]);
  return [...byProfile].map(([profileId, pieces]) => {
    const barLength = materials.get(profileId)?.bar_length_mm ?? 0;
    const packed = packBars(expand(pieces), barLength, blade);
    return { profile_id: profileId, bar_length_mm: barLength, blade_mm: blade, ...packed };
  });
}

function planGlass(glass: GlassPiece[], materials: Map<string, Material>): SheetPlan[] {
  const byMaterial = new Map<string, SheetPiece[]>();
  for (const g of glass) {
    if (!g.glass_material_id || g.width_mm <= 0 || g.height_mm <= 0) continue;
    const list = byMaterial.get(g.glass_material_id) ?? [];
    for (let i = 0; i < g.qty; i++) list.push({ label: g.window_label, width_mm: g.width_mm, height_mm: g.height_mm });
    byMaterial.set(g.glass_material_id, list);
  }
  return [...byMaterial].flatMap(([id, pieces]) => {
    const m = materials.get(id);
    if (!m?.sheet_width_mm || !m.sheet_height_mm) return [];
    const packed = packSheets(pieces, m.sheet_width_mm, m.sheet_height_mm);
    return [{ material_id: id, sheet_width_mm: m.sheet_width_mm, sheet_height_mm: m.sheet_height_mm, ...packed }];
  });
}

function purchaseList(barPlans: BarPlan[], glass: GlassPiece[], accessories: AccessoryLine[], materials: Map<string, Material>): PurchaseLine[] {
  const lines: PurchaseLine[] = [];
  const line = (id: string, qty: number, fallback: PurchaseLine["unit"]) => {
    const m = materials.get(id);
    const unitPrice = m?.price ?? 0;
    lines.push({ material_id: id, qty, unit: m?.price_unit ?? fallback, unit_price: unitPrice, cost: round2(qty * unitPrice) });
  };

  for (const p of barPlans) line(p.profile_id, p.bars.length, "bar");

  const glassArea = new Map<string, number>();
  for (const g of glass) {
    if (!g.glass_material_id || g.width_mm <= 0 || g.height_mm <= 0) continue;
    glassArea.set(g.glass_material_id, (glassArea.get(g.glass_material_id) ?? 0) + (g.width_mm * g.height_mm * g.qty) / 1e6);
  }
  for (const [id, sqm] of glassArea) line(id, Math.round(sqm * 100) / 100, "sqm");

  const accQty = new Map<string, number>();
  for (const a of accessories) accQty.set(a.accessory_id, (accQty.get(a.accessory_id) ?? 0) + a.qty);
  for (const [id, qty] of accQty) line(id, qty, "piece");

  return lines;
}
