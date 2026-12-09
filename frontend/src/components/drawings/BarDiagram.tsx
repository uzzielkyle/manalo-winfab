import { For, Show } from "solid-js";
import type { PackedBar } from "../../types";
import { lenValue } from "../../lib/format";

/** One stock bar: cuts as blocks, kerfs as gaps, leftover hatched. Widths are to scale. */
export default function BarDiagram(props: { bar: PackedBar; barLength: number; blade: number; index: number }) {
  const pct = (mm: number) => `${(mm / props.barLength) * 100}%`;
  return (
    <div class="flex items-center gap-3">
      <span class="w-10 shrink-0 text-right text-sm text-base-content/60">#{props.index + 1}</span>
      <div class="flex h-10 flex-1 overflow-hidden border border-base-300 bg-base-200" role="img" aria-label={`Bar ${props.index + 1}: cuts ${props.bar.cuts.join(", ")} mm, leftover ${Math.round(props.bar.leftover_mm)} mm`}>
        <For each={props.bar.cuts}>
          {(cut, i) => (
            <>
              <div class="flex shrink-0 items-center justify-center overflow-hidden border-r border-primary-content/40 bg-primary text-xs text-primary-content" style={{ width: pct(cut) }} title={`${props.bar.cut_labels?.[i()] ? props.bar.cut_labels[i()] + " · " : ""}${cut} mm`}>
                <span class="truncate px-1">{lenValue(cut)}</span>
              </div>
              <Show when={!props.bar.cut_labels || (props.blade > 0 && i() < props.bar.cuts.length - 1)}>
                <div class="shrink-0 bg-error/70" style={{ width: pct(props.blade), "min-width": props.bar.cut_labels ? undefined : "1px" }} />
              </Show>
            </>
          )}
        </For>
        <div
          class="flex flex-1 items-center justify-center text-xs text-base-content/60"
          style={{ "background-image": "repeating-linear-gradient(45deg, transparent 0 6px, color-mix(in oklab, currentColor 12%, transparent) 6px 8px)" }}
          title={`Leftover ${Math.round(props.bar.leftover_mm)} mm`}
        >
          <span class="truncate px-1">{lenValue(props.bar.leftover_mm)}</span>
        </div>
      </div>
    </div>
  );
}
