import type { JobResult, JobWindow, MaterialKind, Pricing, PurchaseLine } from "../../types";
import { AMBER_DEFAULTS, AMBER_DESIGNS, AMBER_DESIGN_BY_ID } from "./catalog.ts";
import { compute, tubularDisplayName } from "./engine.ts";
import { AMBER_MATERIALS } from "./materials.ts";
import { guillotineSequence, nestGlass } from "./nesting.ts";
import { matPrice } from "./options.ts";
import { num } from "./numeric.ts";
import type { AmberMaterial, AmberRow, AmberSettings } from "./types.ts";

export const AMBER_MATERIAL_BY_ID = new Map(AMBER_MATERIALS.map((material) => [material.id, material]));

export function amberName(item: NonNullable<JobWindow["amber"]>) {
  const design = AMBER_DESIGN_BY_ID.get(item.designId);
  return design ? `${design.series} · ${tubularDisplayName(design, item)} (${design.code})` : item.designId;
}

export function estimateAmber(rows: AmberRow[], settings: AmberSettings = AMBER_DEFAULTS, discountAmt = 0, mobilizationCharge = 0) {
  return compute({ materials: AMBER_MATERIALS, designs: AMBER_DESIGNS, settings }, rows, { discountAmt, mobilizationCharge });
}

export function amberJob(windows: JobWindow[], pricing: Pricing, custom: JobResult): JobResult {
  const settings = { ...AMBER_DEFAULTS, ...pricing.amber_settings };
  const rows: AmberRow[] = windows.flatMap((window) => window.amber
    ? [{ ...window.amber, id: window.id, tag: window.label, qty: window.quantity }]
    : []);
  if (!rows.length) return custom;

  const combinedSubtotal = custom.totals.subtotal + custom.totals.markup + custom.totals.labor;
  const estimate = estimateAmber(rows, settings, pricing.discount_amount, pricing.mobilization_amount);
  const { items, nests, totals } = estimate;
  const warnings = [...custom.warnings];
  const cuts = [...custom.cuts], glass = [...custom.glass], accessories = [...custom.accessories];
  const barPlans = [...custom.barPlans], glassPlans = [...custom.glassPlans];
  const materials: NonNullable<JobResult["amberMaterials"]> = {};
  const purchase = new Map<string, PurchaseLine>();
  const unpriced = new Set<string>();
  const addMaterial = (m: AmberMaterial, color?: string) => {
    const id = ["amber", m.id, color].filter(Boolean).join(":");
    const kind: MaterialKind = m.category === "profile" || m.category === "glass" ? m.category : "accessory";
    materials[id] = { code: m.code, name: color ? `${m.name} · ${color}` : m.name, kind };
    if (m.prices ? !Object.keys(m.prices).length : m.price === undefined) unpriced.add(`${m.code} ${m.name}`);
    return id;
  };
  const addPurchase = (id: string, qty: number, unit: string, unit_price: number, cost: number) => {
    const previous = purchase.get(id);
    purchase.set(id, { material_id: id, qty: qty + (previous?.qty ?? 0), unit, unit_price, cost: cost + (previous?.cost ?? 0) });
  };

  for (const row of rows) {
    if (!AMBER_DESIGN_BY_ID.has(row.designId)) warnings.push(`${row.tag}: template ${row.designId} is unavailable`);
  }

  for (const line of items) {
    if (line.item.enabled === false) continue;
    const window_id = line.item.parentId ?? line.item.id;
    const window_label = line.item.tag;
    for (const piece of line.pieces) {
      const profile_id = addMaterial(piece.material, line.item.color);
      cuts.push({
        window_id, window_label, profile_id, part: piece.label, length_mm: piece.len, qty: piece.count,
        billable: `${piece.ft} ft${piece.material.id === "PTUBULA-07" ? " total" : " / cut"}`,
        unit_price: piece.perFt, cost: piece.cost,
      });
    }
    for (const pane of line.panes) {
      if (!pane.count) continue;
      const id = pane.material ? addMaterial(pane.material) : null;
      glass.push({
        window_id, window_label, glass_material_id: id, part: pane.label, width_mm: pane.w, height_mm: pane.h,
        qty: pane.count, billable: `${pane.sqft} sq.ft`, unit_price: pane.material?.price ?? 0, cost: pane.cost,
      });
      if (id && pane.material) addPurchase(id, pane.sqft, "sq.ft", num(pane.material.price), pane.cost);
      if (pane.w <= 0 || pane.h <= 0) warnings.push(`${window_label}: ${pane.label} has a zero dimension`);
    }
    for (const entry of line.accs) {
      const id = addMaterial(entry.material);
      const saleUnit = entry.material.unit.toLowerCase();
      const unit = saleUnit === "kg" || (saleUnit === "pc" && num(entry.material.per) > 0) ? "ft" : entry.material.unit;
      accessories.push({
        window_id, window_label, accessory_id: id, qty: entry.qty, unit, unit_price: matPrice(entry.material), cost: entry.cost,
        width_mm: entry.w, height_mm: entry.h, count: entry.count, billable: entry.sqft,
      });
      addPurchase(id, entry.qty, unit, matPrice(entry.material), entry.cost);
    }
  }

  for (const plan of nests) {
    const id = addMaterial(plan.material, plan.color);
    const oversize = plan.bars.filter((bar) => bar.over).flatMap((bar) => bar.cuts.map((cut) => cut.len));
    barPlans.push({
      profile_id: id, bar_length_mm: plan.stock, blade_mm: settings.kerf,
      bars: plan.bars.filter((bar) => !bar.over).map((bar) => ({
        cuts: bar.cuts.map((cut) => cut.len), cut_labels: bar.cuts.map((cut) => `${cut.tag} · ${cut.label}`), leftover_mm: bar.remaining,
      })), oversize,
    });
    if (oversize.length) warnings.push(`${materials[id].name}: ${oversize.length} cut(s) exceed stock length`);
    addPurchase(id, plan.bars.length, "bar", plan.barPrice, plan.purchased);
  }
  for (const set of [...estimate.glassSets, ...estimate.meshSets]) {
    const isRoll = /screen\s*mesh/i.test(set.material.name);
    const isHardMesh = /hard\s*mesh/i.test(set.material.name);
    const width = isRoll ? settings.meshSheetW || 30480 : isHardMesh ? settings.hardSheetW || 2438 : settings.glassSheetW || 2133;
    const height = isRoll ? settings.meshSheetH || 1219 : isHardMesh ? settings.hardSheetH || 1219 : settings.glassSheetH || 1219;
    const id = addMaterial(set.material);
    glassPlans.push({
      material_id: id, sheet_width_mm: width, sheet_height_mm: height, stock_kind: isRoll ? "roll" : "sheet",
      oversize: set.pieces.filter(({ w, h }) => !((w <= width && h <= height) || (h <= width && w <= height)))
        .map((piece) => ({ label: [piece.tag, piece.label].filter(Boolean).join(" · "), width_mm: piece.w, height_mm: piece.h })),
      sheets: nestGlass(set.pieces, width, height).filter((sheet) => !sheet.over).map((sheet) => ({
        pieces: sheet.placed.map((p) => ({
          x: p.x, y: p.y, width_mm: p.w, height_mm: p.h, label: [p.tag, p.label].filter(Boolean).join(" · "), rotated: Boolean(p.rot),
        })),
        used_area_mm2: sheet.used, cut_sequence: guillotineSequence(sheet.placed, width, height),
      })),
    });
  }
  for (const entry of Object.values(estimate.meshLinear)) {
    const id = addMaterial(entry.material);
    if (entry.ft) purchase.set(id, { material_id: id, qty: entry.ft, unit: "ft", unit_price: num(entry.material.price), cost: entry.cost });
    else purchase.delete(id);
  }
  for (const entry of Object.values(estimate.hardMeshSheets)) {
    const id = addMaterial(entry.material);
    if (entry.sheets) purchase.set(id, { material_id: id, qty: entry.sheets, unit: "sheet", unit_price: num(entry.material.price) * 32, cost: entry.cost });
    else purchase.delete(id);
  }
  for (const entry of [...Object.values(estimate.jrubPool), ...Object.values(estimate.pcorkPool)]) {
    const id = addMaterial(entry.material);
    const lengthPerUnit = num(entry.material.per) * 3.28084;
    const qty = Math.max(1, Math.ceil((lengthPerUnit > 0 ? entry.totalFt / lengthPerUnit : 1) - 1e-9));
    const price = num(entry.material.price);
    purchase.set(id, { material_id: id, qty, unit: entry.material.unit, unit_price: price, cost: qty * price });
  }

  if (unpriced.size) warnings.push(`No catalog price for ${[...unpriced].join(", ")}. These materials contribute ₱0.`);

  const combined = combinedSubtotal > 0 || custom.totals.windows.length > 0;
  const subtotal = totals.subtotal + custom.totals.subtotal;
  const discount = combined ? Math.min(totals.subtotal + combinedSubtotal, pricing.discount_amount) : totals.discount;
  const net = totals.subtotal + combinedSubtotal - discount + totals.mobilization;
  const vat = combined ? net * (settings.vatPct / 100) : totals.vat;
  return {
    cuts, glass, accessories, barPlans, glassPlans, warnings,
    purchase: [...custom.purchase, ...purchase.values()], amberMaterials: materials,
    amberMaterialTotals: { usable: totals.usable, scrap: totals.scrap, materialTotal: totals.materialTotal },
    totals: {
      ...custom.totals, subtotal, discount, vat, vat_pct: settings.vatPct, mobilization: totals.mobilization,
      total: combined ? net + vat : totals.grand,
      windows: [...custom.totals.windows, ...items.filter((line) => !line.item.parentId && line.item.enabled !== false).map((line) => ({
        window_id: line.item.id, material_cost: line.chargedBase, unit_price: line.offered / line.qty, amount: line.offered,
      }))],
    },
  };
}
