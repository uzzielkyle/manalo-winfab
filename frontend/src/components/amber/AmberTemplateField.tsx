import { createMemo, createSignal, For, Show } from "solid-js";
import { Portal } from "@solidjs/web";
import { AMBER_DESIGN_BY_ID } from "../../lib/amber/catalog";
import { SHOP_TEMPLATES, shopSeries } from "../../lib/amber/shopTemplates";
import type { AmberDesign } from "../../lib/amber/types";
import Modal from "../ui/Modal";
import AmberDrawing from "./AmberDrawing";
import { AmberSelect } from "./AmberFields";

interface Props {
  label: string;
  designId?: string;
  color: string;
  glassId: string;
  templates?: AmberDesign[];
  onChoose: (design: AmberDesign) => void;
}

export default function AmberTemplateField(props: Props) {
  const [open, setOpen] = createSignal(false);
  let trigger: HTMLButtonElement | undefined;
  const close = () => {
    setOpen(false);
    queueMicrotask(() => trigger?.focus());
  };
  const selected = () => AMBER_DESIGN_BY_ID.get(props.designId ?? "");
  return (
    <div class="space-y-1.5">
      <div class="text-sm font-medium">{props.label}</div>
      <div class="flex flex-wrap items-center gap-3">
        <button ref={(element) => { trigger = element; }} type="button" class="btn btn-outline" aria-haspopup="dialog" onClick={() => setOpen(true)}>
          {selected() ? `Replace ${props.label.toLowerCase()}` : `Choose ${props.label.toLowerCase()}`}
        </button>
        <Show when={selected()}>
          {(design) => <span class="text-sm">{shopSeries(design())} · {design().name} ({design().code})</span>}
        </Show>
      </div>
      <Show when={open()}>
        <TemplatePicker {...props} onClose={close} />
      </Show>
    </div>
  );
}

function TemplatePicker(props: Props & { onClose: () => void }) {
  const templates = () => props.templates ?? SHOP_TEMPLATES;
  const initial = templates().find((design) => design.id === props.designId);
  const seriesChoices = () => [...new Set(templates().map(shopSeries))].map((v) => ({ v, t: v }));
  const [series, setSeries] = createSignal(initial ? shopSeries(initial) : seriesChoices().length === 1 ? seriesChoices()[0].v : "");
  const [family, setFamily] = createSignal(initial?.family ?? "");
  const [selection, setSelection] = createSignal(initial);
  const seriesTemplates = createMemo(() => templates().filter((design) => shopSeries(design) === series()));
  const familyChoices = () => [...new Set(seriesTemplates().map((design) => design.family))].map((v) => ({ v, t: v }));
  const cards = () => seriesTemplates().filter((design) => !family() || design.family === family());

  return (
    <Portal>
      <Modal open title={`Choose ${props.label.toLowerCase()}`} wide onClose={props.onClose} actions={<>
        <button type="button" class="btn btn-ghost" onClick={props.onClose}>Cancel</button>
        <button type="button" class="btn btn-primary" disabled={!selection()} onClick={() => {
          const design = selection();
          if (design) props.onChoose(design);
          props.onClose();
        }}>Done</button>
      </>}>
        <div class="space-y-4">
          <div class="grid gap-3 sm:grid-cols-2">
            <AmberSelect label="Series" value={series()} options={seriesChoices()} empty="Select series" onChange={(value) => {
              setSeries(value);
              setFamily("");
              setSelection(undefined);
            }} />
            <AmberSelect label="Design template" value={family()} options={familyChoices()} empty="All designs in series" onChange={(value) => {
              setFamily(value);
              setSelection(undefined);
            }} />
          </div>
          <Show when={series()} fallback={<p class="text-sm text-base-content/70">Select a series to see its templates.</p>}>
            <div class="grid max-h-[50dvh] grid-cols-2 gap-3 overflow-y-auto p-1 sm:grid-cols-3 lg:grid-cols-4">
              <For each={cards()} keyed={(design) => design.id}>
                {(design) => (
                  <button type="button" aria-pressed={selection()?.id === design().id ? "true" : "false"}
                    class={["rounded-box border p-3 text-center text-sm hover:border-primary", selection()?.id === design().id ? "border-primary bg-primary/10 ring-1 ring-primary" : "border-base-300"]}
                    onClick={() => setSelection(design())}>
                    <AmberDrawing item={{ designId: design().id, color: props.color, glassId: props.glassId, w: 1500, h: 1050, unit: "mm" }} size={112} />
                    <span class="mt-2 block">{design().name} ({design().code})</span>
                  </button>
                )}
              </For>
            </div>
          </Show>
        </div>
      </Modal>
    </Portal>
  );
}
