import { amberName } from "../../lib/amber/estimate";
import { For } from "solid-js";
import type { Catalog, JobWindow } from "../../types";
import WindowDrawing from "../drawings/WindowDrawing";
import { len } from "../../lib/format";

export default function DrawingsTab(props: { windows: JobWindow[]; catalog: Catalog }) {
  const typeName = (w: JobWindow) => w.amber ? amberName(w.amber) :
    (w.frame_type_id ? props.catalog.frames.find((f) => f.id === w.frame_type_id)?.name : props.catalog.layouts.find((l) => l.id === w.layout_id)?.name) ?? "Not set";
  return (
    <div class="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
      <For each={props.windows} keyed={(w) => w.id}>
        {(w) => (
          <figure class="border border-base-300 p-4">
            <div class="mx-auto max-w-xs">
              <WindowDrawing window={w()} frames={props.catalog.frames} layouts={props.catalog.layouts} dimensions />
            </div>
            <figcaption class="mt-3 text-center">
              <p class="font-semibold">{w().label}</p>
              <p class="text-sm text-base-content/70">
                {typeName(w())} · {w().amber ? `${w().amber!.w} × ${w().amber!.h} ${w().amber!.unit}` : `${len(w().width_mm)} × ${len(w().height_mm)}`} · qty {w().quantity}
              </p>
            </figcaption>
          </figure>
        )}
      </For>
    </div>
  );
}
