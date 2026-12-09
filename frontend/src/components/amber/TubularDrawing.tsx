import { createSignal, Show } from "solid-js";
import type { AmberItem, TubularSplit } from "../../lib/amber/types";
import AmberDrawing from "./AmberDrawing";

type Direction = TubularSplit["split"];
type HitKind = "leaf" | "divider" | "bottomseg";
type Gesture = { pointer: number; x: number; y: number; id: string; kind: HitKind; bounds: DOMRect; direction?: Direction };
type Guide = { direction: Direction; bounds: DOMRect; fraction: number };

export default function TubularDrawing(props: {
  item: AmberItem;
  onSplit: (id: string, direction: Direction, fraction: number) => void;
  onMove: (id: string, fraction: number) => void;
  onInspect: (id: string, kind: HitKind) => void;
}) {
  const [direction, setDirection] = createSignal<Direction>();
  const [guide, setGuide] = createSignal<Guide>();
  let gesture: Gesture | undefined;
  let surface!: HTMLDivElement;

  const target = (event: PointerEvent | MouseEvent) => {
    const region = (event.target as Element).closest<SVGRectElement>("[data-tleaf-kind]");
    const kind = region?.getAttribute("data-tleaf-kind");
    const id = region?.getAttribute("data-tleaf");
    if (region && id && (kind === "leaf" || kind === "divider" || kind === "bottomseg")) return { region, id, kind } as const;
  };

  const start = (event: PointerEvent) => {
    if (event.button !== 0 || gesture) return;
    const hit = target(event);
    if (!hit) return;
    let bounds = hit.region.getBoundingClientRect();
    let orient = direction();
    if (hit.kind === "divider") {
      const matrix = hit.region.getScreenCTM();
      if (!matrix) return;
      const read = (key: string) => Number(hit.region.getAttribute(`data-tb${key}`));
      const start = new DOMPoint(read("x"), read("y")).matrixTransform(matrix);
      const end = new DOMPoint(read("x") + read("w"), read("y") + read("h")).matrixTransform(matrix);
      bounds = new DOMRect(start.x, start.y, end.x - start.x, end.y - start.y);
      orient = hit.region.getAttribute("data-tdir") === "v" ? "v" : "h";
    }
    gesture = { pointer: event.pointerId, x: event.clientX, y: event.clientY, id: hit.id, kind: hit.kind, bounds, direction: orient };
    surface.setPointerCapture(event.pointerId);
    event.preventDefault();
  };

  const position = (event: PointerEvent, current: Gesture): Guide | undefined => {
    const dx = event.clientX - current.x;
    const dy = event.clientY - current.y;
    if (current.kind === "bottomseg" || (!current.direction && Math.max(Math.abs(dx), Math.abs(dy)) < 5)) return;
    if (current.kind === "divider" && Math.max(Math.abs(dx), Math.abs(dy)) < 3) return;
    // Match the original gesture: pull sideways to place a vertical divider, or down for a horizontal one.
    const orient = current.direction ?? (Math.abs(dx) >= Math.abs(dy) ? "v" : "h");
    const box = current.bounds;
    const fraction = orient === "v" ? (event.clientX - box.left) / box.width : (event.clientY - box.top) / box.height;
    if (!Number.isFinite(fraction)) return;
    return { direction: orient, bounds: box, fraction: Math.min(0.9, Math.max(0.1, fraction)) };
  };

  const clear = () => {
    gesture = undefined;
    setGuide(undefined);
  };

  const finish = (event: PointerEvent) => {
    const current = gesture;
    if (!current || current.pointer !== event.pointerId) return;
    const next = position(event, current);
    clear();
    if (!next) props.onInspect(current.id, current.kind);
    else if (current.kind === "divider") props.onMove(current.id, next.fraction);
    else {
      props.onSplit(current.id, next.direction, next.fraction);
      setDirection(undefined);
    }
  };

  return (
    <div class="space-y-3">
      <div class="flex flex-wrap gap-2" aria-label="Divider drawing tools">
        <button type="button" class={["btn btn-sm", direction() === "v" ? "btn-primary" : "btn-outline"]}
          aria-pressed={direction() === "v" ? "true" : "false"} onClick={() => setDirection(direction() === "v" ? undefined : "v")}>Draw vertical divider</button>
        <button type="button" class={["btn btn-sm", direction() === "h" ? "btn-primary" : "btn-outline"]}
          aria-pressed={direction() === "h" ? "true" : "false"} onClick={() => setDirection(direction() === "h" ? undefined : "h")}>Draw horizontal divider</button>
      </div>
      <p class="text-sm text-base-content/70">
        {direction() ? "Tap an opening to place the divider." : "Drag inside an opening to split it. Drag a divider to move it. Tap an opening to edit it."}
      </p>
      <div ref={surface} class="relative select-none [&_svg]:touch-none"
        onPointerDown={start}
        onPointerMove={(event) => {
          if (gesture?.pointer === event.pointerId) setGuide(position(event, gesture));
        }}
        onPointerUp={finish} onPointerCancel={clear} onLostPointerCapture={clear}
        onContextMenu={(event) => {
          const hit = target(event);
          if (!hit) return;
          event.preventDefault();
          props.onInspect(hit.id, hit.kind);
        }}>
        <AmberDrawing item={props.item} dimensions />
        <Show when={guide()}>
          {(line) => {
            const edge = () => surface.getBoundingClientRect();
            const box = () => line().bounds;
            const vertical = () => line().direction === "v";
            const x = () => box().left - edge().left + (vertical() ? box().width * line().fraction : 0);
            const y = () => box().top - edge().top + (vertical() ? 0 : box().height * line().fraction);
            return <div aria-hidden="true" class="pointer-events-none absolute bg-primary ring-1 ring-base-100"
              style={{ left: `${x()}px`, top: `${y()}px`, width: `${vertical() ? 2 : box().width}px`, height: `${vertical() ? box().height : 2}px` }} />;
          }}
        </Show>
      </div>
    </div>
  );
}
