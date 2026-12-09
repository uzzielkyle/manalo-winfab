import { createUniqueId, For } from "solid-js";
import type { CutSheet } from "../../types";
import { lenValue } from "../../lib/format";

/** One stock sheet drawn to scale: placed pieces and hatched offcut. */
export default function SheetDiagram(props: { sheet: CutSheet; width: number; height: number; index: number }) {
  const u = () => Math.max(props.width, props.height) / 100;
  const patternId = () => `offcut-${id}`;
  const id = createUniqueId();
  return (
    <svg viewBox={`0 0 ${props.width} ${props.height}`} class="h-auto w-full border border-base-300" role="img" aria-label={`Sheet ${props.index + 1} with ${props.sheet.pieces.length} pieces`}>
      <defs>
        <pattern id={patternId()} width={u() * 2} height={u() * 2} patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <line x1="0" y1="0" x2="0" y2={u() * 2} stroke="currentColor" stroke-width={u() * 0.3} opacity="0.25" />
        </pattern>
      </defs>
      <rect x="0" y="0" width={props.width} height={props.height} fill={`url(#${patternId()})`} />
      <For each={props.sheet.pieces} keyed={false}>
        {(p) => {
          const fs = () => Math.min(u() * 3.2, p().height_mm / 4, p().width_mm / 9);
          return (
            <g>
              <rect x={p().x} y={p().y} width={p().width_mm} height={p().height_mm} class="fill-info/25" stroke="currentColor" stroke-width={u() * 0.25} />
              <text x={p().x + p().width_mm / 2} y={p().y + p().height_mm / 2 - fs() * 0.2} font-size={String(fs())} text-anchor="middle" fill="currentColor">
                {lenValue(p().width_mm)} x {lenValue(p().height_mm)}
              </text>
              <text x={p().x + p().width_mm / 2} y={p().y + p().height_mm / 2 + fs()} font-size={String(fs() * 0.8)} text-anchor="middle" fill="currentColor" opacity="0.7">
                {p().label}
                {p().rotated ? " (turned)" : ""}
              </text>
            </g>
          );
        }}
      </For>
      <For each={props.sheet.cut_sequence} keyed={false}>
        {(cut) => (
          <g class="text-error">
            <line x1={cut().vertical ? cut().pos : cut().from} x2={cut().vertical ? cut().pos : cut().to}
              y1={cut().vertical ? cut().from : cut().pos} y2={cut().vertical ? cut().to : cut().pos}
              stroke="currentColor" stroke-width={u() * 0.3} stroke-dasharray={`${u() * 0.6} ${u() * 0.35}`} />
            <text x={cut().vertical ? cut().pos - u() : cut().from + u()} y={cut().vertical ? cut().from + u() * 2 : cut().pos - u() * 0.3}
              text-anchor={cut().vertical ? "end" : "start"} fill="currentColor" font-size={String(u() * 1.8)}>{cut().n}</text>
          </g>
        )}
      </For>
    </svg>
  );
}
