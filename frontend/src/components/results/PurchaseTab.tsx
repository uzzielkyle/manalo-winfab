import { For } from "solid-js";
import type { Catalog, JobResult, MaterialKind } from "../../types";
import { money } from "../../lib/format";

const GROUPS: { kind: MaterialKind; title: string; unit: string }[] = [
  { kind: "profile", title: "Aluminum profiles", unit: "bars" },
  { kind: "glass", title: "Glass", unit: "sqm" },
  { kind: "accessory", title: "Accessories", unit: "pcs" },
];

export default function PurchaseTab(props: { result: JobResult; catalog: Catalog }) {
  const material = (id: string) => props.catalog.materials.find((m) => m.id === id);
  const lines = (kind: MaterialKind) => props.result.purchase.filter((l) => material(l.material_id)?.kind === kind);
  const total = () => props.result.purchase.reduce((s, l) => s + l.cost, 0);
  return (
    <div class="space-y-6">
      <For each={GROUPS}>
        {(g) => (
          <div>
            <h3 class="mb-2 text-lg font-semibold">{g.title}</h3>
            <div class="overflow-x-auto">
              <table class="table">
                <thead>
                  <tr>
                    <th>Code</th>
                    <th>Material</th>
                    <th class="text-right">Qty ({g.unit})</th>
                    <th class="text-right">Unit price</th>
                    <th class="text-right">Cost</th>
                  </tr>
                </thead>
                <tbody>
                  <For each={lines(g.kind)} keyed={false} fallback={<tr><td colspan="5" class="text-base-content/60">None</td></tr>}>
                    {(l) => (
                      <tr>
                        <td class="font-mono text-sm">{material(l().material_id)?.code}</td>
                        <td>{material(l().material_id)?.name}</td>
                        <td class="text-right">{l().qty}</td>
                        <td class="text-right">{money(l().unit_price)}</td>
                        <td class="text-right">{money(l().cost)}</td>
                      </tr>
                    )}
                  </For>
                </tbody>
              </table>
            </div>
          </div>
        )}
      </For>
      <div class="flex justify-end border-t border-base-300 pt-4 text-lg">
        <span class="mr-6 text-base-content/70">Materials to buy</span>
        <span class="font-semibold">{money(total())}</span>
      </div>
      <p class="text-sm text-base-content/60">Glass sheets needed: {props.result.glassPlans.map((g) => `${material(g.material_id)?.name ?? ""} ${g.sheets.length}`).join(", ") || "none"} (see Glass cutting plan).</p>
      <p class="text-sm text-base-content/60">Profiles are bought as whole bars, so this cost can be higher than the material cost used in the quotation. Prices are sample values.</p>
    </div>
  );
}
