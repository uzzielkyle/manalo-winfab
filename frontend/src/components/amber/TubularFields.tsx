import { createMemo, createSignal, For, Show } from "solid-js";
import { AMBER_DESIGN_BY_ID, TUBULAR_INSERT_EXCLUDE } from "../../lib/amber/catalog";
import { SHOP_TEMPLATES } from "../../lib/amber/shopTemplates";
import { AMBER_MATERIALS } from "../../lib/amber/materials";
import { parseLen } from "../../lib/amber/numeric";
import { frameTypes, hingeTypes } from "../../lib/amber/options";
import { mergeTubularSplit, splitTubularLeaf, tubularRootTree, tubularTreeLayout, TUBULAR_THICKNESS } from "../../lib/amber/tubular";
import type { AmberItem, TubularLeaf, TubularNode } from "../../lib/amber/types";
import { AmberInput, AmberPanelFields, AmberSelect } from "./AmberFields";

import TubularDrawing from "./TubularDrawing";
import AmberTemplateField from "./AmberTemplateField";

const insertTemplates = SHOP_TEMPLATES.filter((design) => !TUBULAR_INSERT_EXCLUDE.includes(design.series));
const screenTemplates = SHOP_TEMPLATES.filter((design) => design.series === "SCREEN");
const glassChoices = AMBER_MATERIALS.filter((m) => m.category === "glass").map((m) => ({ v: m.id, t: m.name }));

function updateNode(node: TubularNode, id: string, update: (node: TubularNode) => TubularNode): TubularNode {
  if (node.id === id) return update(node);
  return node.leaf ? node : { ...node, a: updateNode(node.a, id, update), b: updateNode(node.b, id, update) };
}

export default function TubularFields(props: { item: AmberItem; onChange: (patch: Partial<AmberItem>) => void }) {
  const [active, setActive] = createSignal<string>();
  const openingControls = new Map<string, HTMLElement>();
  const dividerControls = new Map<string, HTMLElement>();
  const inspect = (id: string, kind: "leaf" | "divider" | "bottomseg") => {
    setActive(id);
    const control = (kind === "divider" ? dividerControls : openingControls).get(id);
    control?.focus({ preventScroll: true });
    control?.scrollIntoView({ block: "nearest" });
  };
  const tree = createMemo(() => tubularRootTree(props.item));
  const W = () => parseLen(props.item.w, props.item.unit);
  const H = () => parseLen(props.item.h, props.item.unit);
  const thick = () => TUBULAR_THICKNESS[props.item.frameType ?? ""] || 25;
  const layout = createMemo(() => tubularTreeLayout(tree(), 0, 0, Math.max(0, W() - 2 * thick()), Math.max(0, H() - 2 * thick()), thick()));
  const setTree = (panelTree: TubularNode) => props.onChange({ panelTree });
  const setLeaf = (id: string, patch: Partial<TubularLeaf>) => setTree(updateNode(tree(), id, (node) => node.leaf ? { ...node, ...patch } : node));
  const entered = (mm: number) => Number((props.item.unit === "in" ? mm / 25.4 : mm).toFixed(3));
  const screenEligible = (leaf: TubularLeaf) =>
    ["PTUBULA-03", "PTUBULA-05"].includes(props.item.frameType ?? "") &&
    ["YC-38", "YC-50"].includes(AMBER_DESIGN_BY_ID.get(leaf.designId ?? "")?.series ?? "");

  return (
    <div class="space-y-4">
      <div class="grid gap-3 sm:grid-cols-2">
        <AmberSelect label="Frame profile" value={props.item.frameType ?? "PTUBULA-01"} options={frameTypes()} onChange={(frameType) => props.onChange({ frameType })} />
        <AmberSelect label="Corner connection" value={props.item.cornerConnection || "overlap"} options={[{ v: "overlap", t: "Side frame overlap" }, { v: "miter", t: "45° cut connection" }]} onChange={(cornerConnection) => props.onChange({ cornerConnection })} />
      </div>
      <Show when={W() > 0 && H() > 0}>
        <TubularDrawing item={props.item}
          onSplit={(id, direction, fraction) => setTree(splitTubularLeaf(tree(), id, direction, fraction))}
          onMove={(id, frac) => setTree(updateNode(tree(), id, (node) => node.leaf ? node : { ...node, frac }))}
          onInspect={inspect} />
      </Show>
      <For each={layout().dividers} keyed={(divider) => divider.node.id}>
        {(divider, i) => {
          const vertical = () => divider().orient === "v";
          const center = () => thick() + (vertical() ? divider().x + divider().w / 2 : divider().y + divider().h / 2);
          const span = () => vertical() ? W() : H();
          const position = (value: string, fromFar: boolean) => {
            const input = parseLen(value, props.item.unit);
            const near = (fromFar ? span() - input : input) - thick();
            const d = divider();
            const dimension = vertical() ? d.boxW : d.boxH;
            const clearance = thick() / 2 + 20;
            if (dimension <= 2 * clearance) return;
            const origin = vertical() ? d.boxX : d.boxY;
            const frac = Math.min(dimension - clearance, Math.max(clearance, near - origin)) / dimension;
            setTree(updateNode(tree(), d.node.id, (node) => node.leaf ? node : { ...node, frac }));
          };
          return (
            <div ref={(element) => dividerControls.set(divider().node.id, element)} tabindex="-1"
              class={["grid items-end gap-3 border p-3 sm:grid-cols-[1fr_1fr_auto]", active() === divider().node.id ? "border-primary" : "border-base-300"]}>
              <AmberInput label={`Divider ${i() + 1} from ${vertical() ? "left" : "top"} (${props.item.unit})`} value={entered(center())} onCommit={(value) => position(value, false)} />
              <AmberInput label={`Divider ${i() + 1} from ${vertical() ? "right" : "bottom"} (${props.item.unit})`} value={entered(span() - center())} onCommit={(value) => position(value, true)} />
              <button type="button" class="btn btn-outline" onClick={() => setTree(mergeTubularSplit(tree(), divider().node.id))}>Remove divider</button>
            </div>
          );
        }}
      </For>
      <For each={layout().leaves} keyed={(box) => box.node.id}>
        {(box, i) => {
          const leaf = () => box().node;
          const set = (patch: Partial<TubularLeaf>) => setLeaf(leaf().id, patch);
          const mode = () => leaf().kind === "sections" ? "sections" : leaf().noGlassPanel ? "empty" : leaf().sobcOnly ? "sobc" : "glass";
          return (
            <fieldset ref={(element) => openingControls.set(leaf().id, element)} tabindex="-1"
              class={["space-y-3 border p-3", active() === leaf().id ? "border-primary" : "border-base-300"]}>
              <legend class="px-1 font-medium">Opening {i() + 1} · {entered(box().w)} × {entered(box().h)} {props.item.unit}</legend>
              <div class="flex flex-wrap gap-2">
                <button type="button" class="btn btn-sm btn-outline" onClick={() => setTree(splitTubularLeaf(tree(), leaf().id, "v", 0.5))}>Split vertically</button>
                <button type="button" class="btn btn-sm btn-outline" onClick={() => setTree(splitTubularLeaf(tree(), leaf().id, "h", 0.5))}>Split horizontally</button>
              </div>
              <AmberSelect label="Opening contents" value={mode()} options={[
                { v: "glass", t: "Fixed glass" }, { v: "sobc", t: "SOBC only" }, { v: "sections", t: "Section series insert" }, { v: "empty", t: "Open (no panel)" }
              ]} onChange={(value) => set({ kind: value === "sections" ? "sections" : "glass", noGlassPanel: value === "empty", sobcOnly: value === "sobc" })} />
              <Show when={box().y + box().h >= H() - 2 * thick() - 0.5}>
                <label class="flex items-center gap-2">
                  <input type="checkbox" class="checkbox checkbox-sm" checked={!!leaf().noBottomFrame} onChange={(e) => set({ noBottomFrame: e.currentTarget.checked })} />
                  Omit bottom frame segment
                </label>
              </Show>
              <Show when={leaf().kind === "sections"}>
                <div class="grid gap-3 sm:grid-cols-2">
                  <AmberTemplateField label="Insert template" templates={insertTemplates} designId={leaf().designId}
                    color={props.item.color} glassId={leaf().glassId || props.item.glassId}
                    onChoose={(design) => set({ designId: design.id, series: design.series, family: design.family })} />
                  <AmberSelect label="Insert glass" value={leaf().glassId} options={glassChoices} empty="Use frame glass" onChange={(glassId) => set({ glassId })} />
                </div>
                <AmberPanelFields designId={leaf().designId ?? ""} unit={props.item.unit} options={leaf()} cfg={leaf().cfgN} onCfg={(cfgN) => set({ cfgN })} onChange={set} />
                <Show when={screenEligible(leaf())}>
                  <label class="flex items-center gap-2">
                    <input type="checkbox" class="checkbox checkbox-sm" checked={leaf().frameScreen === "with"} onChange={(e) => set({ frameScreen: e.currentTarget.checked ? "with" : "without" })} />
                    Attach custom screen
                  </label>
                  <Show when={leaf().frameScreen === "with"}>
                    <AmberTemplateField label="Attached screen template" templates={screenTemplates} designId={leaf().frameScreenDesignId}
                      color={props.item.color} glassId={props.item.glassId}
                      onChoose={(design) => set({ frameScreenDesignId: design.id, frameScreenFamily: design.family })} />
                    <Show when={leaf().frameScreenDesignId}>
                      <AmberSelect label="Attached screen hinge" value={leaf().frameScreenHingeType} options={hingeTypes(AMBER_DESIGN_BY_ID.get(leaf().frameScreenDesignId ?? ""))} empty="None selected" onChange={(frameScreenHingeType) => set({ frameScreenHingeType })} />
                    </Show>
                  </Show>
                </Show>
              </Show>
            </fieldset>
          );
        }}
      </For>
    </div>
  );
}
