import type { AccessoryLine, CutPiece, GlassPiece, Material, Pricing, QuoteTotals, WindowPrice } from "../../types";

/**
 * PLACEHOLDER pricing until the client confirms their method:
 * window unit price = material cost per unit,
 * total = subtotal + markup (subtotal x markup %) + labor - discount.
 * Profile cost is spread by length used (price / bar length per mm).
 */
export function materialCostByWindow(
  materials: Map<string, Material>,
  cuts: CutPiece[],
  glass: GlassPiece[],
  accessories: AccessoryLine[],
): Map<string, number> {
  const cost = new Map<string, number>();
  const add = (id: string, v: number) => cost.set(id, (cost.get(id) ?? 0) + v);

  for (const c of cuts) {
    const m = materials.get(c.profile_id);
    if (m?.bar_length_mm) add(c.window_id, (m.price / m.bar_length_mm) * c.length_mm * c.qty);
  }
  for (const g of glass) {
    const m = g.glass_material_id ? materials.get(g.glass_material_id) : undefined;
    if (m) add(g.window_id, ((g.width_mm * g.height_mm) / 1e6) * m.price * g.qty);
  }
  for (const a of accessories) {
    const m = materials.get(a.accessory_id);
    if (m) add(a.window_id, m.price * a.qty);
  }
  return cost;
}

export const round2 = (v: number) => Math.round(v * 100) / 100;

export function quoteTotals(windows: { id: string; quantity: number }[], costByWindow: Map<string, number>, pricing: Pricing): QuoteTotals {
  const prices: WindowPrice[] = windows.map((w) => {
    const material = costByWindow.get(w.id) ?? 0;
    const unit = round2(material / Math.max(1, w.quantity));
    return { window_id: w.id, material_cost: round2(material), unit_price: unit, amount: round2(unit * w.quantity) };
  });
  const subtotal = round2(prices.reduce((s, p) => s + p.amount, 0));
  const markup = round2((subtotal * pricing.markup_pct) / 100);
  const total = round2(subtotal + markup + pricing.labor_amount - pricing.discount_amount);
  return { windows: prices, subtotal, markup_pct: pricing.markup_pct, markup, labor: pricing.labor_amount, discount: pricing.discount_amount, total };
}
