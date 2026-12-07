import { For, Show } from "solid-js";
import type { FrameTypeDetail, JobWindow, Layout } from "../../types";
import { prefs } from "../../stores/prefs";
import Icon from "../ui/Icon";
import UnitInput from "../ui/UnitInput";

export const newWindow = (n: number, frameId: string | null): JobWindow => ({
  id: `tmp-${Math.random().toString(36).slice(2, 10)}`,
  label: `W${n}`,
  frame_type_id: frameId,
  layout_id: null,
  width_mm: 1200,
  height_mm: 1200,
  quantity: 1,
});

function typeValue(w: JobWindow) {
  if (w.frame_type_id) return `f:${w.frame_type_id}`;
  if (w.layout_id) return `l:${w.layout_id}`;
  return "";
}

/** Editable windows table: label, frame type or layout, W, H, qty. */
export default function WindowsTable(props: {
  windows: JobWindow[];
  frames: FrameTypeDetail[];
  layouts: Layout[];
  onChange: (windows: JobWindow[]) => void;
  readonly?: boolean;
}) {
  const patch = (id: string, change: Partial<JobWindow>) => props.onChange(props.windows.map((w) => (w.id === id ? { ...w, ...change } : w)));
  const remove = (id: string) => props.onChange(props.windows.filter((w) => w.id !== id));
  const duplicate = (w: JobWindow) => {
    const i = props.windows.findIndex((x) => x.id === w.id);
    const copy = { ...w, id: newWindow(0, null).id, label: `${w.label} copy` };
    props.onChange([...props.windows.slice(0, i + 1), copy, ...props.windows.slice(i + 1)]);
  };
  const add = () => props.onChange([...props.windows, newWindow(props.windows.length + 1, props.frames[0]?.id ?? null)]);
  const setType = (id: string, value: string) => {
    const [kind, ref] = value.split(":");
    patch(id, { frame_type_id: kind === "f" ? ref : null, layout_id: kind === "l" ? ref : null });
  };

  return (
    <div class="space-y-3">
      <div class="overflow-x-auto border border-base-300">
        <table class="table">
          <thead>
            <tr>
              <th class="min-w-36">Label</th>
              <th class="min-w-52">Frame type or layout</th>
              <th class="min-w-36">Width ({prefs().unit})</th>
              <th class="min-w-36">Height ({prefs().unit})</th>
              <th class="w-24">Qty</th>
              <Show when={!props.readonly}>
                <th class="w-0" />
              </Show>
            </tr>
          </thead>
          <tbody>
            <For each={props.windows} keyed={(w) => w.id} fallback={<tr><td colspan="6" class="p-8 text-center text-base-content/60">No windows yet. Add one below.</td></tr>}>
              {(w) => (
                <tr>
                  <td>
                    <input class="input w-full" aria-label="Label" value={w().label} disabled={props.readonly} onChange={(e) => patch(w().id, { label: e.currentTarget.value })} />
                  </td>
                  <td>
                    <select class="select w-full" aria-label="Frame type or layout" value={typeValue(w())} disabled={props.readonly} onChange={(e) => setType(w().id, e.currentTarget.value)}>
                      <option value="" disabled>
                        Choose...
                      </option>
                      <optgroup label="Frame types">
                        <For each={props.frames}>{(f) => <option value={`f:${f.id}`}>{f.name}</option>}</For>
                      </optgroup>
                      <Show when={props.layouts.length > 0}>
                        <optgroup label="Combination layouts">
                          <For each={props.layouts}>{(l) => <option value={`l:${l.id}`}>{l.name}</option>}</For>
                        </optgroup>
                      </Show>
                    </select>
                  </td>
                  <td>
                    <UnitInput label="Width" value={w().width_mm} min={1} onChange={(mm) => patch(w().id, { width_mm: mm })} />
                  </td>
                  <td>
                    <UnitInput label="Height" value={w().height_mm} min={1} onChange={(mm) => patch(w().id, { height_mm: mm })} />
                  </td>
                  <td>
                    <input
                      class="input w-full"
                      type="number"
                      min="1"
                      step="1"
                      aria-label="Quantity"
                      value={w().quantity}
                      disabled={props.readonly}
                      onChange={(e) => {
                        const q = Math.max(1, Math.round(Number(e.currentTarget.value) || 1));
                        e.currentTarget.value = String(q);
                        patch(w().id, { quantity: q });
                      }}
                    />
                  </td>
                  <Show when={!props.readonly}>
                    <td>
                      <div class="flex gap-1">
                        <button type="button" class="btn btn-ghost btn-square" aria-label="Duplicate window" title="Duplicate" onClick={() => duplicate(w())}>
                          <Icon name="copy" />
                        </button>
                        <button type="button" class="btn btn-ghost btn-square text-error" aria-label="Remove window" title="Remove" onClick={() => remove(w().id)}>
                          <Icon name="trash" />
                        </button>
                      </div>
                    </td>
                  </Show>
                </tr>
              )}
            </For>
          </tbody>
        </table>
      </div>
      <Show when={!props.readonly}>
        <button type="button" class="btn btn-outline" onClick={add}>
          <Icon name="plus" /> Add window
        </button>
      </Show>
    </div>
  );
}
