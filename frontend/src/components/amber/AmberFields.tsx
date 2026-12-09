import { For, Show } from "solid-js";
import { AMBER_DESIGN_BY_ID } from "../../lib/amber/catalog";
import { bracketTypes, hingeTypes, isSlider, lockTypes, optionsFor, panelCfgs, rollerTypes, SCREEN_OPTS } from "../../lib/amber/options";
import type { AmberUnit, PanelOptions } from "../../lib/amber/types";
import { Field } from "../ui/Bits";

export interface Choice { v: string; t: string }

export function AmberSelect(props: { label: string; value?: string; options: Choice[]; empty?: string; onChange: (value: string) => void }) {
  return (
    <Field label={props.label}>
      <select class="select w-full" aria-label={props.label} value={props.value ?? ""} onChange={(e) => props.onChange(e.currentTarget.value)}>
        <Show when={props.empty !== undefined}><option value="">{props.empty}</option></Show>
        <For each={props.options} keyed={(option) => option.v}>
          {(option) => <option value={option().v} selected={option().v === props.value}>{option().t}</option>}
        </For>
      </select>
    </Field>
  );
}

export function AmberInput(props: { label: string; value?: string | number | null; placeholder?: string; onInput?: (value: string) => void; onCommit?: (value: string) => void; numeric?: boolean }) {
  return (
    <Field label={props.label}>
      <input class="input w-full" aria-label={props.label} inputmode={props.numeric ? "decimal" : "text"} value={props.value ?? ""} placeholder={props.placeholder}
        onInput={(e) => props.onInput?.(e.currentTarget.value)} onChange={(e) => props.onCommit?.(e.currentTarget.value)} />
    </Field>
  );
}

export function AmberPanelFields(props: {
  designId: string; unit: AmberUnit; options: PanelOptions; cfg?: string;
  onChange: (value: Partial<PanelOptions>) => void; onCfg: (value: string) => void;
  showDimensions?: boolean;
}) {
  const design = () => AMBER_DESIGN_BY_ID.get(props.designId);
  const available = () => optionsFor(design());
  const input = (key: keyof PanelOptions, label: string) => <AmberInput label={label} value={props.options[key]} onInput={(value) => props.onChange({ [key]: value })} />;
  const select = (key: "lockType" | "rollerType" | "hingeType" | "bracket", label: string, choices: Choice[]) =>
    <AmberSelect label={label} value={props.options[key]} options={choices} empty="None selected" onChange={(value) => props.onChange({ [key]: value })} />;

  return (
    <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      <Show when={available().cfg}>
        <AmberSelect label="Panel configuration" value={props.cfg} options={panelCfgs(design())} empty="Default (all sliding)" onChange={props.onCfg} />
      </Show>
      <Show when={available().lock}>{select("lockType", "Lock type", lockTypes(design()))}</Show>
      <Show when={available().roller}>{select("rollerType", "Roller type", rollerTypes(design()))}</Show>
      <Show when={available().hinge}>{select("hingeType", "Hinge type", hingeTypes(design()))}</Show>
      <Show when={available().bracket}>{select("bracket", "Bracket type", bracketTypes(design()))}</Show>
      <Show when={available().screen}>
        <AmberSelect label="Screen" value={props.options.screen || "without"} options={SCREEN_OPTS} onChange={(value) => props.onChange({ screen: value })} />
      </Show>
      <Show when={isSlider(design())}>
        <AmberSelect label="Panel type" value={props.options.panelType || "plain"} options={[{ v: "plain", t: "Plain panel" }, { v: "french", t: "French grid" }]} onChange={(value) => props.onChange({ panelType: value })} />
        <Show when={props.options.panelType === "french"}>
          {input("frenchCols", "French grid columns")}
          {input("frenchRows", "French grid rows")}
        </Show>
      </Show>
      <Show when={props.showDimensions !== false}>
        <AmberPanelDimensions designId={props.designId} unit={props.unit} options={props.options} onChange={props.onChange} />
      </Show>
    </div>
  );
}


export function AmberPanelDimensions(props: {
  designId: string; unit: AmberUnit; options: PanelOptions; onChange: (value: Partial<PanelOptions>) => void;
}) {
  const design = () => AMBER_DESIGN_BY_ID.get(props.designId);
  const available = () => optionsFor(design());
  const input = (key: keyof PanelOptions, label: string) => <AmberInput label={label} value={props.options[key]} onInput={(value) => props.onChange({ [key]: value })} />;

  return (
    <>
      <Show when={available().sh}>{input("sh", `Sash height (${props.unit})`)}</Show>
      <Show when={available().dualH}>
        {input("h1", `Middle height (${props.unit})`)}
        {input("h2", `Bottom fixed height (${props.unit})`)}
      </Show>
      <For each={Array.from({ length: Math.max(0, (available().rowHeights ?? 0) - 1) }, (_, i) => i + 1)}>
        {(i) => input(`h${i}` as keyof PanelOptions, `Row ${i} height (${props.unit})`)}
      </For>
      <Show when={design()?.layout === "Mix"}>{input("w1", `Flanking panel width (${props.unit})`)}</Show>
    </>
  );
}
