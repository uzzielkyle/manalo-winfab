import { For, Show } from "solid-js";
import type { Catalog, JobResult } from "../../types";
import SheetDiagram from "../drawings/SheetDiagram";
import { len } from "../../lib/format";

export default function GlassPlanTab(props: { result: JobResult; catalog: Catalog }) {
  const name = (id: string) => (props.result.amberMaterials?.[id]?.name ?? props.catalog.materials.find((m) => m.id === id)?.name) ?? id;
  return (
    <div class="space-y-6">
      <p class="text-sm text-base-content/70">
        Glass pieces packed onto stock sheets with straight edge-to-edge cuts (guillotine), the way glass is scored and snapped. Pieces may be turned to fit. Hatched area is offcut. Stock dimensions determine what fits on each sheet or roll.
      </p>
      <Show when={props.result.glassPlans.length > 0} fallback={<p class="text-base-content/60">No glass with a stock sheet size in this job.</p>}>
        <For each={props.result.glassPlans} keyed={false}>
          {(plan) => {
            const sheetArea = () => plan().sheet_width_mm * plan().sheet_height_mm * plan().sheets.length;
            const used = () => plan().sheets.reduce((s, x) => s + x.used_area_mm2, 0);
            const pieces = () => plan().sheets.reduce((s, x) => s + x.pieces.length, 0);
            return (
              <div class="border border-base-300 p-4">
                <div class="mb-3 flex flex-wrap items-baseline justify-between gap-2">
                  <h3 class="text-lg font-semibold">{name(plan().material_id)}</h3>
                  <p class="text-sm text-base-content/70">
                    {plan().sheets.length} {plan().stock_kind ?? "sheet"}(s) of {len(plan().sheet_width_mm)} x {len(plan().sheet_height_mm)} · {pieces()} pieces · waste{" "}
                    {sheetArea() > 0 ? Math.round((1 - used() / sheetArea()) * 100) : 0}%
                  </p>
                </div>
                <Show when={plan().oversize.length > 0}>
                  <p class="mb-2 text-sm text-error">
                    Larger than the stock sheet: {plan().oversize.map((o) => `${o.label} ${len(o.width_mm)} x ${len(o.height_mm)}`).join(", ")}
                  </p>
                </Show>
                <div class="grid gap-4 lg:grid-cols-2">
                  <For each={plan().sheets} keyed={false}>
                    {(sheet, i) => (
                      <figure>
                        <figcaption class="mb-1 text-sm text-base-content/70">Sheet #{i + 1}</figcaption>
                        <SheetDiagram sheet={sheet()} width={plan().sheet_width_mm} height={plan().sheet_height_mm} index={i} />
                      </figure>
                    )}
                  </For>
                </div>
              </div>
            );
          }}
        </For>
      </Show>
    </div>
  );
}
