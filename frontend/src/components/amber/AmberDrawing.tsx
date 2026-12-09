import { Show } from "solid-js";
import { amberDrawing } from "../../lib/amber/drawing";
import { parseLen } from "../../lib/amber/numeric";
import type { AmberItem } from "../../lib/amber/types";

export default function AmberDrawing(props: { item: AmberItem; size?: number; dimensions?: boolean; class?: string }) {
  const dimension = (value: AmberItem["w"]) => `${value} ${props.item.unit}`;
  const ready = () => parseLen(props.item.w, props.item.unit) > 0 && parseLen(props.item.h, props.item.unit) > 0;
  return (
    <Show when={ready()}>
      <figure class={props.class ?? "mx-auto w-fit max-w-full"} aria-label={`Elevation, ${dimension(props.item.w)} by ${dimension(props.item.h)}`}>
        {/* The renderer emits SVG using numeric geometry, fixed styles and escaped IDs. */}
        <div class="flex justify-center [&_svg.glyph]:max-w-full [&>svg]:h-auto" style={{ "--surface": "#fff", "--steel": "#708090", "--ink": "#111820" }} innerHTML={amberDrawing(props.item, props.size ?? 260)} />
        <Show when={props.dimensions}>
          <figcaption class="mt-2 text-center font-mono text-sm">{dimension(props.item.w)} × {dimension(props.item.h)}</figcaption>
        </Show>
      </figure>
    </Show>
  );
}
