import { createSignal, For, Show } from "solid-js";
import { amberName } from "../../lib/amber/estimate";
import type { AmberSettings } from "../../lib/amber/types";
import { prefs } from "../../stores/prefs";
import type { Catalog, JobWindow } from "../../types";
import Icon from "../ui/Icon";
import WindowsTable, { newWindow } from "../windows/WindowsTable";
import AmberItemEditor from "./AmberItemEditor";

export default function JobItems(props: {
  windows: JobWindow[]; catalog: Catalog; settings?: Partial<AmberSettings>; onChange: (windows: JobWindow[]) => void;
}) {
  const [editing, setEditing] = createSignal<JobWindow | null>(null);
  const custom = () => props.windows.filter((window) => !window.amber);
  const items = () => props.windows.filter((window) => window.amber);
  const update = (window: JobWindow) => props.onChange(props.windows.some((item) => item.id === window.id)
    ? props.windows.map((item) => item.id === window.id ? window : item)
    : [...props.windows, window]);
  const add = () => {
    let index = items().length + 1;
    while (props.windows.some((window) => window.label === `A${index}`)) index++;
    const preferred = prefs().unit;
    const unit = props.settings?.units ?? (preferred === "in" || preferred === "ft" ? "in" : "mm");
    setEditing({
      ...newWindow(index, null), label: `A${index}`,
      amber: { designId: "", color: "White", glassId: "G-1", w: "", h: "", unit, frenchCols: 2, frenchRows: 3 },
    });
  };

  return (
    <div class="space-y-4">
      <Show when={items().length} fallback={<p class="text-sm text-base-content/70">Add a fabrication item to calculate its materials and price.</p>}>
        <div class="overflow-x-auto border border-base-300">
          <table class="table">
            <thead><tr><th>Include</th><th>Tag</th><th>Template</th><th>Size</th><th>Qty</th><th>Actions</th></tr></thead>
            <tbody>
              <For each={items()} keyed={(item) => item.id}>
                {(item) => {
                  const amber = () => item().amber!;
                  return (
                    <tr>
                      <td><input type="checkbox" aria-label={`Include ${item().label} in estimate`} class="checkbox checkbox-sm" checked={amber().enabled !== false}
                        onChange={(e) => update({ ...item(), amber: { ...amber(), enabled: e.currentTarget.checked } })} /></td>
                      <td>{item().label}<Show when={amber().location}><div class="text-xs text-base-content/70">{amber().location}</div></Show></td>
                      <td>{amberName(amber())}</td>
                      <td class="whitespace-nowrap">{amber().w} × {amber().h} {amber().unit}</td>
                      <td>{item().quantity}</td>
                      <td>
                        <div class="flex gap-1">
                          <button type="button" class="btn btn-sm btn-outline" onClick={() => setEditing(item())}>Edit</button>
                          <button type="button" class="btn btn-sm btn-ghost btn-square" title="Duplicate item" aria-label={`Duplicate ${item().label}`} onClick={() => {
                            const copy = { ...item(), id: newWindow(0, null).id, label: `${item().label} copy` };
                            update(copy);
                          }}><Icon name="copy" /></button>
                          <button type="button" class="btn btn-sm btn-ghost btn-square text-error" title="Remove item" aria-label={`Remove ${item().label}`} onClick={() =>
                            props.onChange(props.windows.filter((window) => window.id !== item().id))}><Icon name="trash" /></button>
                        </div>
                      </td>
                    </tr>
                  );
                }}
              </For>
            </tbody>
          </table>
        </div>
      </Show>
      <button type="button" class="btn btn-primary" onClick={add}><Icon name="plus" /> Add item</button>
      <details class="border border-base-300 p-3" open={custom().length > 0}>
        <summary class="cursor-pointer font-medium">Custom windows and layouts</summary>
        <div class="mt-3">
          <WindowsTable windows={custom()} frames={props.catalog.frames} layouts={props.catalog.layouts} onChange={(windows) => {
            const ids = new Map(windows.map((window) => [window.id, window]));
            const current = new Set(custom().map((window) => window.id));
            props.onChange([
              ...props.windows.flatMap((window) => window.amber ? [window] : ids.has(window.id) ? [ids.get(window.id)!] : []),
              ...windows.filter((window) => !current.has(window.id)),
            ]);
          }} />
        </div>
      </details>
      <Show when={editing()}>
        {(item) => <AmberItemEditor item={item()} settings={props.settings} onClose={() => setEditing(null)} onSave={(window) => {
          update(window);
          setEditing(null);
        }} />}
      </Show>
    </div>
  );
}
