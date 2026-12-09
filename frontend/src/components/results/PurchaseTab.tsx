import { For, Show } from "solid-js";
import type { Catalog, JobResult, MaterialKind } from "../../types";
import { money } from "../../lib/format";
import { Help } from "../ui/Bits";

const GROUPS: { kind: MaterialKind; title: string }[] = [
  { kind: "profile", title: "Aluminum profiles" },
  { kind: "glass", title: "Glass" },
  { kind: "accessory", title: "Accessories" },
];

export default function PurchaseTab(props: { result: JobResult; catalog: Catalog }) {
  const material = (id: string) => props.result.amberMaterials?.[id] ?? props.catalog.materials.find((m) => m.id === id);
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
                    <th class="text-right">Quantity</th>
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
                        <td class="text-right">{Number(l().qty.toFixed(3))} {l().unit}</td>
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
        <span class="mr-6 flex items-center gap-1.5 text-base-content/70">Materials to buy <Help text="Profiles are bought as whole bars, so this can be higher than the material cost in the quotation." /></span>
        <span class="font-semibold">{money(total())}</span>
      </div>
      <Show when={props.result.amberMaterialTotals}>
        {(totals) => <div class="grid gap-2 border-t border-base-300 pt-3 text-sm sm:grid-cols-3">
          <div><span class="text-base-content/70">Fabrication usable material</span><div>{money(totals().usable)}</div></div>
          <div><span class="text-base-content/70">Fabrication offcuts and waste</span><div>{money(totals().scrap)}</div></div>
          <div><span class="text-base-content/70">Fabrication material cost</span><div>{money(totals().materialTotal)}</div></div>
        </div>}
      </Show>
      <p class="text-sm text-base-content/60">Glass sheets needed: {props.result.glassPlans.filter((g) => material(g.material_id)?.kind === "glass").map((g) => `${material(g.material_id)?.name ?? ""} ${g.sheets.length}`).join(", ") || "none"}</p>
    </div>
  );
}
