import { createMemo, createSignal, For, Show } from "solid-js";
import { Portal } from "@solidjs/web";
import { AMBER_COLORS, AMBER_DEFAULTS, AMBER_DESIGNS, AMBER_DESIGN_BY_ID } from "../../lib/amber/catalog";
import { estimateAmber } from "../../lib/amber/estimate";
import { AMBER_MATERIALS } from "../../lib/amber/materials";
import { num, parseLen } from "../../lib/amber/numeric";
import { optionsFor } from "../../lib/amber/options";
import { tubularLeafList, tubularRootTree } from "../../lib/amber/tubular";
import type { AmberItem, AmberSettings, AmberUnit } from "../../lib/amber/types";
import { money } from "../../lib/format";
import type { JobWindow } from "../../types";
import Modal from "../ui/Modal";
import { AmberInput, AmberPanelFields, AmberSelect, templateChoices } from "./AmberFields";
import AmberDrawing from "./AmberDrawing";
import TubularFields from "./TubularFields";

const seriesChoices = [...new Set(AMBER_DESIGNS.map((design) => design.series))].map((v) => ({ v, t: v }));
const colorChoices = AMBER_COLORS.map((v) => ({ v, t: v }));
const glassChoices = AMBER_MATERIALS.filter((m) => m.category === "glass").map((m) => ({ v: m.id, t: m.name }));

export default function AmberItemEditor(props: {
  item: JobWindow; settings?: Partial<AmberSettings>; onSave: (item: JobWindow) => void;
  onClose: () => void;
}) {
  const initial = props.item.amber!;
  const [draft, setDraft] = createSignal(initial);
  const [series, setSeries] = createSignal(AMBER_DESIGN_BY_ID.get(initial.designId)?.series ?? "");
  const [family, setFamily] = createSignal(AMBER_DESIGN_BY_ID.get(initial.designId)?.family ?? "");
  const [label, setLabel] = createSignal(props.item.label);
  const [qty, setQty] = createSignal(String(props.item.quantity));
  const [error, setError] = createSignal("");
  const settings = () => ({ ...AMBER_DEFAULTS, ...props.settings });
  const patch = (change: Partial<AmberItem>) => setDraft((item) => ({ ...item, ...change }));
  const designs = () => AMBER_DESIGNS.filter((design) => !series() || design.series === series());
  const families = () => [...new Set(designs().map((design) => design.family))].map((v) => ({ v, t: v }));
  const templates = () => designs().filter((design) => !family() || design.family === family());
  const selected = () => AMBER_DESIGN_BY_ID.get(draft().designId);
  const width = () => parseLen(draft().w, draft().unit);
  const height = () => parseLen(draft().h, draft().unit);
  const preview = createMemo(() => selected() && width() > 0 && height() > 0
    ? estimateAmber([{ ...draft(), id: props.item.id, tag: label(), qty: 1, enabled: true }], settings())
    : null);
  const root = () => preview()?.items[0];
  const formatDimension = (value: number) => `${Number((draft().unit === "in" ? value / 25.4 : value).toFixed(3))} ${draft().unit}`;
  const save = () => {
    const design = selected();
    if (!design || width() <= 0 || height() <= 0 || num(qty()) < 1 || !label().trim()) {
      setError("Enter a tag, template, positive dimensions and quantity.");
      return;
    }
    if ((design.series !== "SCREEN" && !draft().glassId) || (design.id !== "DGLASSONLY-1" && !draft().color)) {
      setError("Select the glass type and frame finish.");
      return;
    }
    if (optionsFor(design).sh && parseLen(draft().sh, draft().unit) <= 0) {
      setError("Enter a positive sash height for the transom or fixed band.");
      return;
    }
    if (design.series === "TUBULAR" && tubularLeafList(tubularRootTree(draft())).some((leaf) =>
      leaf.kind === "sections" && (!leaf.designId || (["PTUBULA-03", "PTUBULA-05"].includes(draft().frameType ?? "") &&
        ["YC-38", "YC-50"].includes(AMBER_DESIGN_BY_ID.get(leaf.designId)?.series ?? "") &&
        leaf.frameScreen === "with" && !leaf.frameScreenDesignId)))) {
      setError("Select a template for each section series insert and attached screen.");
      return;
    }
    props.onSave({ ...props.item, label: label().trim(), quantity: Math.round(num(qty())), width_mm: width(), height_mm: height(), amber: draft() });
  };
  const setDesign = (designId: string) => {
    const design = AMBER_DESIGN_BY_ID.get(designId);
    if (design) {
      setSeries(design.series);
      setFamily(design.family);
    }
    patch({ designId, ...(design?.series === "TUBULAR" && !draft().frameType ? { frameType: "PTUBULA-01" } : {}) });
  };

  return (
    <Portal>
      <Modal open title={props.item.amber?.designId ? "Edit fabrication item" : "Add fabrication item"} wide onClose={props.onClose}
        actions={<><button type="button" class="btn btn-ghost" onClick={props.onClose}>Cancel</button><button type="button" class="btn btn-primary" onClick={save}>Save item</button></>}>
        <div class="space-y-4">
          <Show when={error()}><p role="alert" class="alert alert-error alert-soft">{error()}</p></Show>
          <div class="grid gap-3 sm:grid-cols-3">
            <AmberSelect label="Series" value={series()} options={seriesChoices} empty="All series" onChange={(value) => {
              setSeries(value);
              setFamily("");
              patch({ designId: "" });
            }} />
            <AmberSelect label="Design family" value={family()} options={families()} empty="All families" onChange={(value) => {
              setFamily(value);
              patch({ designId: "" });
            }} />
            <AmberSelect label="Template" value={draft().designId} options={templateChoices(templates())} empty="Select template" onChange={setDesign} />
            <AmberInput label="Tag" value={label()} onInput={setLabel} />
            <AmberInput label="Location" value={draft().location} onInput={(location) => patch({ location })} />
            <AmberInput label="Quantity" value={qty()} numeric onInput={setQty} />
            <AmberSelect label="Measurement unit" value={draft().unit} options={[{ v: "mm", t: "Millimeters" }, { v: "in", t: "Inches" }]} onChange={(unit) => patch({ unit: unit as AmberUnit })} />
            <AmberInput label={`Width (${draft().unit})`} value={draft().w} placeholder={draft().unit === "in" ? "e.g. 48 1/4" : "e.g. 1200"} onInput={(w) => patch({ w })} />
            <AmberInput label={`Height (${draft().unit})`} value={draft().h} onInput={(h) => patch({ h })} />
            <Show when={selected()?.id !== "DGLASSONLY-1"}>
              <AmberSelect label="Frame finish" value={draft().color} options={colorChoices} onChange={(color) => patch({ color })} />
            </Show>
            <Show when={selected()?.series !== "SCREEN"}>
              <AmberSelect label="Glass type" value={draft().glassId} options={glassChoices} onChange={(glassId) => patch({ glassId })} />
            </Show>
          </div>
          <Show when={family() && !draft().designId && templates().length > 1}>
            <div class="grid max-h-64 grid-cols-2 gap-2 overflow-y-auto sm:grid-cols-3">
              <For each={templates()}>
                {(design) => (
                  <button type="button" class="rounded-box border border-base-300 p-2 text-center text-xs hover:border-primary" onClick={() => setDesign(design.id)}>
                    <AmberDrawing item={{ ...draft(), designId: design.id, w: 1500, h: 1050, unit: "mm" }} size={112} />
                    <span class="mt-2 block">{design.name} ({design.code})</span>
                  </button>
                )}
              </For>
            </div>
          </Show>
          <AmberPanelFields designId={draft().designId} unit={draft().unit} options={draft()} cfg={draft().panelCfg} onCfg={(panelCfg) => patch({ panelCfg })} onChange={patch} />
          <Show when={selected()?.series === "TUBULAR"}>
            <TubularFields item={draft()} onChange={patch} />
          </Show>
          <Show when={preview()}>
            <div class="border border-base-300 bg-base-200 p-4">
              <AmberDrawing item={draft()} dimensions />
            </div>
            <div class="overflow-x-auto">
              <table class="table table-sm">
                <thead><tr><th>Cut list per set</th><th>Size / billable quantity</th><th class="text-right">Cost</th></tr></thead>
                <tbody>
                  <For each={preview()?.items.flatMap((item) => item.pieces)} keyed={false}>
                    {(piece) => <tr><td>{piece().label}</td><td>{piece().count} × {formatDimension(piece().len)} · {piece().ft} ft {piece().material.id === "PTUBULA-07" ? "total" : "per cut"}</td><td class="text-right">{money(piece().cost)}</td></tr>}
                  </For>
                  <For each={preview()?.items.flatMap((item) => item.panes).filter((pane) => pane.count)} keyed={false}>
                    {(pane) => <tr><td>{pane().label}</td><td>{pane().count} × {formatDimension(pane().w)} × {formatDimension(pane().h)} · {pane().sqft} sq.ft</td><td class="text-right">{money(pane().cost)}</td></tr>}
                  </For>
                  <For each={preview()?.items.flatMap((item) => item.accs)} keyed={false}>
                    {(acc) => <tr><td>{acc().material.name}</td><td>{Number(acc().qty.toFixed(3))} {acc().material.unit === "kg" || acc().material.per ? "ft" : acc().material.unit}</td><td class="text-right">{money(acc().cost)}</td></tr>}
                  </For>
                </tbody>
              </table>
            </div>
            <Show when={root()}>{(line) => (
              <dl class="grid gap-2 border border-base-300 p-3 text-sm sm:grid-cols-5">
                <div><dt>Base cost</dt><dd>{money(line().chargedBase)}</dd></div>
                <div><dt>Contingency</dt><dd>{money(line().contingency)}</dd></div>
                <div><dt>Fabrication</dt><dd>{money(line().labor)}</dd></div>
                <div><dt>Markup</dt><dd>{money(line().markupAmt)}</dd></div>
                <div><dt>Price per set</dt><dd class="font-semibold">{money(line().offered)}</dd></div>
              </dl>
            )}</Show>
          </Show>
          <div class="grid gap-3 sm:grid-cols-2">
            <AmberInput label="Material contingency (%)" value={draft().contingency} placeholder={String(settings().contingencyPct)} numeric onInput={(contingency) => patch({ contingency })} />
            <AmberInput label="Production and fabrication (%)" value={draft().production} placeholder={String(settings().productionPct)} numeric onInput={(production) => patch({ production })} />
            <AmberInput label="Item markup (%)" value={draft().markup} placeholder={String(settings().markupPct)} numeric onInput={(markup) => patch({ markup })} />
            <AmberInput label="Offered amount (PHP, whole line)" value={draft().offeredPrice} numeric onInput={(offeredPrice) => patch({ offeredPrice })} />
          </div>
        </div>
      </Modal>
    </Portal>
  );
}
