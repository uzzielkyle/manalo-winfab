import AmberDrawing from "../amber/AmberDrawing";
import { For, Show } from "solid-js";
import type { FrameType, JobWindow, Layout } from "../../types";
import { resolveLayout } from "../../lib/calc/layout";
import { len } from "../../lib/format";

interface Panel {
  x: number;
  y: number;
  w: number;
  h: number;
  frame: FrameType | undefined;
}

/** Opening symbols for one cell (a frame type in a rectangle). */
function CellSymbols(props: { panel: Panel; unit: number }) {
  const p = () => props.panel;
  const inset = () => props.unit * 0.6;
  const panes = () => Math.max(1, p().frame?.panels ?? 1);
  return (
    <g>
      <Show when={p().frame?.opening_style === "sliding"}>
        <For each={Array.from({ length: panes() }, (_, i) => i)}>
          {(i) => {
            const pw = () => p().w / panes();
            const px = () => p().x + i * pw();
            const cy = () => p().y + p().h / 2;
            const dir = () => (i % 2 === 0 ? 1 : -1);
            const a = () => props.unit * 1.2;
            const x1 = () => px() + pw() * 0.25;
            const x2 = () => px() + pw() * 0.75;
            const tip = () => (dir() > 0 ? x2() : x1());
            return (
              <g>
                <Show when={i > 0}>
                  <line x1={px()} y1={p().y} x2={px()} y2={p().y + p().h} stroke="currentColor" stroke-width={props.unit * 0.5} />
                </Show>
                <line x1={x1()} y1={cy()} x2={x2()} y2={cy()} stroke="currentColor" stroke-width={props.unit * 0.3} />
                <polyline
                  points={`${tip() - dir() * a()},${cy() - a() * 0.6} ${tip()},${cy()} ${tip() - dir() * a()},${cy() + a() * 0.6}`}
                  fill="none"
                  stroke="currentColor"
                  stroke-width={props.unit * 0.3}
                />
              </g>
            );
          }}
        </For>
      </Show>
      <Show when={p().frame?.opening_style === "casement"}>
        {/* Dashed lines meet at the hinge side (left). */}
        <polyline
          points={`${p().x + p().w - inset()},${p().y + inset()} ${p().x + inset()},${p().y + p().h / 2} ${p().x + p().w - inset()},${p().y + p().h - inset()}`}
          fill="none"
          stroke="currentColor"
          stroke-width={props.unit * 0.25}
          stroke-dasharray={`${props.unit * 1.2} ${props.unit * 0.8}`}
        />
      </Show>
      <Show when={p().frame?.opening_style === "awning"}>
        {/* Top hung: dashed lines meet at the top. */}
        <polyline
          points={`${p().x + inset()},${p().y + p().h - inset()} ${p().x + p().w / 2},${p().y + inset()} ${p().x + p().w - inset()},${p().y + p().h - inset()}`}
          fill="none"
          stroke="currentColor"
          stroke-width={props.unit * 0.25}
          stroke-dasharray={`${props.unit * 1.2} ${props.unit * 0.8}`}
        />
      </Show>
      <Show when={p().frame?.opening_style === "fixed"}>
        <text x={p().x + p().w / 2} y={p().y + p().h / 2} font-size={String(props.unit * 4)} text-anchor="middle" dominant-baseline="middle" fill="currentColor" opacity="0.55">
          FIXED
        </text>
      </Show>
    </g>
  );
}

function DimH(props: { x1: number; x2: number; y: number; unit: number; label: string }) {
  const t = () => props.unit * 0.8;
  return (
    <g stroke="currentColor" stroke-width={props.unit * 0.25}>
      <line x1={props.x1} y1={props.y} x2={props.x2} y2={props.y} />
      <line x1={props.x1} y1={props.y - t()} x2={props.x1} y2={props.y + t()} />
      <line x1={props.x2} y1={props.y - t()} x2={props.x2} y2={props.y + t()} />
      <text x={(props.x1 + props.x2) / 2} y={props.y + props.unit * 5} font-size={String(props.unit * 4.2)} text-anchor="middle" fill="currentColor" stroke="none">
        {props.label}
      </text>
    </g>
  );
}

function DimV(props: { y1: number; y2: number; x: number; unit: number; label: string }) {
  const t = () => props.unit * 0.8;
  const cy = () => (props.y1 + props.y2) / 2;
  const tx = () => props.x + props.unit * 3.8;
  return (
    <g stroke="currentColor" stroke-width={props.unit * 0.25}>
      <line x1={props.x} y1={props.y1} x2={props.x} y2={props.y2} />
      <line x1={props.x - t()} y1={props.y1} x2={props.x + t()} y2={props.y1} />
      <line x1={props.x - t()} y1={props.y2} x2={props.x + t()} y2={props.y2} />
      <text x={tx()} y={cy()} font-size={String(props.unit * 4.2)} text-anchor="middle" fill="currentColor" stroke="none" transform={`rotate(90 ${tx()} ${cy()})`}>
        {props.label}
      </text>
    </g>
  );
}

/**
 * SVG elevation drawn to scale in mm (viewBox units are mm).
 * Combination layouts show transoms and mullions as heavier bars.
 */
export default function WindowDrawing(props: {
  window: Pick<JobWindow, "width_mm" | "height_mm" | "frame_type_id" | "layout_id" | "amber">;
  frames: FrameType[];
  layouts: Layout[];
  dimensions?: boolean;
  class?: string;
}) {
  const W = () => Math.max(1, props.window.width_mm);
  const H = () => Math.max(1, props.window.height_mm);
  /** Drawing unit: 1% of the larger side, so line weights scale with the window. */
  const u = () => Math.max(W(), H()) / 100;
  const frameT = () => u() * 2.5;
  const frameById = (id: string) => props.frames.find((f) => f.id === id);
  const layout = () => (props.window.layout_id ? props.layouts.find((l) => l.id === props.window.layout_id) : undefined);

  const panels = (): Panel[] => {
    const l = layout();
    if (l) {
      return resolveLayout(l, W(), H()).cells.map((c) => ({ x: c.x, y: c.y, w: c.width_mm, h: c.height_mm, frame: frameById(c.frame_type_id) }));
    }
    return [{ x: 0, y: 0, w: W(), h: H(), frame: props.window.frame_type_id ? frameById(props.window.frame_type_id) : undefined }];
  };
  const bars = () => {
    const l = layout();
    if (!l) return { transoms: [], mullions: [] };
    const r = resolveLayout(l, W(), H());
    return {
      transoms: r.transoms,
      mullions: r.mullions.map((m) => ({ ...m, h: r.cells.find((c) => c.y === m.y)?.height_mm ?? 0 })),
    };
  };

  const pad = () => (props.dimensions ? u() * 14 : u() * 2);
  const viewBox = () => `${-u() * 2} ${-u() * 2} ${W() + u() * 2 + pad()} ${H() + u() * 2 + pad()}`;

  return (
    <Show when={props.window.amber} fallback={
    <svg viewBox={viewBox()} class={props.class ?? "h-auto w-full"} role="img" aria-label={`Window drawing ${len(W())} by ${len(H())}`}>
      {/* Glass */}
      <rect x="0" y="0" width={W()} height={H()} class="fill-info/15" />
      <For each={panels()} keyed={false}>
        {(p) => (
          <g>
            <rect x={p().x + frameT()} y={p().y + frameT()} width={Math.max(0, p().w - frameT() * 2)} height={Math.max(0, p().h - frameT() * 2)} fill="none" stroke="currentColor" stroke-width={u() * 0.3} />
            <CellSymbols panel={{ ...p(), x: p().x + frameT(), y: p().y + frameT(), w: p().w - frameT() * 2, h: p().h - frameT() * 2 }} unit={u()} />
          </g>
        )}
      </For>
      {/* Outer frame */}
      <rect x={frameT() / 2} y={frameT() / 2} width={W() - frameT()} height={H() - frameT()} fill="none" stroke="currentColor" stroke-width={frameT()} opacity="0.85" />
      <For each={bars().transoms} keyed={false}>{(t) => <rect x="0" y={t().y - frameT() / 2} width={W()} height={frameT()} fill="currentColor" opacity="0.85" />}</For>
      <For each={bars().mullions} keyed={false}>{(m) => <rect x={m().x - frameT() / 2} y={m().y} width={frameT()} height={m().h} fill="currentColor" opacity="0.85" />}</For>
      <Show when={props.dimensions}>
        <DimH x1={0} x2={W()} y={H() + u() * 3.5} unit={u()} label={len(W())} />
        <DimV y1={0} y2={H()} x={W() + u() * 3.5} unit={u()} label={len(H())} />
      </Show>
    </svg>
    }>
      {(item) => <AmberDrawing item={item()} size={props.dimensions ? 260 : 80} dimensions={props.dimensions} class={props.class} />}
    </Show>
  );
}
