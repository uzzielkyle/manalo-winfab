import { createSignal, For, Show } from "solid-js";
import { AMBER_COLORS } from "../../lib/amber/catalog";
import { AMBER_MATERIALS } from "../../lib/amber/materials";
import { money } from "../../lib/format";
import { Field } from "../../components/ui/Bits";

const kinds = [
  { value: "profile", label: "Aluminum profiles" },
  { value: "glass", label: "Glass" },
  { value: "accessory", label: "Hardware and consumables" },
];

export default function AmberCatalog() {
  const [kind, setKind] = createSignal("profile");
  const [query, setQuery] = createSignal("");
  const profiles = () => kind() === "profile";
  const rows = () => {
    const term = query().trim().toLowerCase();
    return AMBER_MATERIALS.filter((material) =>
      material.category === kind() && `${material.code} ${material.series} ${material.name}`.toLowerCase().includes(term));
  };
  const price = (value?: number) => value === undefined ? "—" : money(value);
  return (
    <div class="space-y-4">
      <p class="text-sm text-base-content/70">Shop prices from the December 9, 2026 export, used for fabrication templates. A dash indicates a blank price in the export.</p>
      <div class="grid gap-3 sm:grid-cols-2">
        <Field label="Material category">
          <select class="select w-full" value={kind()} onChange={(e) => setKind(e.currentTarget.value)}>
            <For each={kinds}>{(entry) => <option value={entry.value}>{entry.label}</option>}</For>
          </select>
        </Field>
        <Field label="Search fabrication materials">
          <input class="input w-full" type="search" placeholder="Code, name or series" value={query()} onInput={(e) => setQuery(e.currentTarget.value)} />
        </Field>
      </div>
      <div class="overflow-x-auto border border-base-300 bg-base-100">
        <table class="table">
          <thead>
            <tr><th>Code</th><th>Material</th><th>Series</th><th>Unit</th>
              <Show when={profiles()} fallback={<th class="text-right">Price</th>}>
                <th class="text-right">Bar length (mm)</th>
                <For each={AMBER_COLORS}>{(color) => <th class="text-right whitespace-nowrap">{color}</th>}</For>
              </Show>
            </tr>
          </thead>
          <tbody>
            <For each={rows()} keyed={(m) => m.id} fallback={<tr><td colspan={profiles() ? 10 : 5}>No matching materials.</td></tr>}>
              {(m) => (
                <tr>
                  <td class="font-mono">{m().code}</td><td>{m().name}</td><td>{m().series}</td><td>{m().unit}</td>
                  <Show when={profiles()} fallback={<td class="text-right whitespace-nowrap">{price(m().price)}</td>}>
                    <td class="text-right">{m().stock ?? "—"}</td>
                    <For each={AMBER_COLORS}>{(color) => <td class="text-right whitespace-nowrap">{price(m().prices?.[color])}</td>}</For>
                  </Show>
                </tr>
              )}
            </For>
          </tbody>
        </table>
      </div>
    </div>
  );
}
