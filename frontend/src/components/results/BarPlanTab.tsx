import { For, Show } from "solid-js";
import type { Catalog, JobResult } from "../../types";
import BarDiagram from "../drawings/BarDiagram";
import { len } from "../../lib/format";

export default function BarPlanTab(props: { result: JobResult; catalog: Catalog }) {
  const name = (id: string) => (props.result.amberMaterials?.[id]?.name ?? props.catalog.materials.find((m) => m.id === id)?.name) ?? id;
  return (
    <div class="space-y-6">
      <p class="text-sm text-base-content/70">
        First-fit decreasing: longest cuts first, each placed on the first bar with room. Hatched area is leftover.
      </p>
      <For each={props.result.barPlans} keyed={false}>
        {(plan) => {
          const used = () => plan().bars.reduce((s, b) => s + b.cuts.reduce((x, c) => x + c, 0), 0);
          const stock = () => plan().bars.length * plan().bar_length_mm;
          return (
            <div class="border border-base-300 p-4">
              <div class="mb-3 flex flex-wrap items-baseline justify-between gap-2">
                <h3 class="text-lg font-semibold">{name(plan().profile_id)}</h3>
                <p class="text-sm text-base-content/70">
                  {plan().bars.length} bar(s) of {len(plan().bar_length_mm)} · {len(plan().blade_mm)} kerf · waste {stock() > 0 ? Math.round((1 - used() / stock()) * 100) : 0}%
                </p>
              </div>
              <Show when={plan().oversize.length > 0}>
                <p class="mb-2 text-sm text-error">Too long for stock bar: {plan().oversize.map((c) => len(c)).join(", ")}</p>
              </Show>
              <div class="space-y-2">
                <For each={plan().bars} keyed={false}>
                  {(bar, i) => <BarDiagram bar={bar()} index={i} barLength={plan().bar_length_mm} blade={plan().blade_mm} />}
                </For>
              </div>
            </div>
          );
        }}
      </For>
    </div>
  );
}
