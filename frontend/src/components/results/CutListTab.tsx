import { createMemo, createSignal, For, Show } from "solid-js";
import type { Catalog, JobResult } from "../../types";
import { lenValue, money, unitLabel } from "../../lib/format";

export default function CutListTab(props: { result: JobResult; catalog: Catalog }) {
  const [view, setView] = createSignal<"window" | "profile">("window");
  const name = (id: string | null) => (id ? ((props.result.amberMaterials?.[id]?.name ?? props.catalog.materials.find((m) => m.id === id)?.name) ?? id) : "No glass set");

  const hasAmber = () => !!props.result.amberMaterials;

  const byProfile = createMemo(() => {
    const map = new Map<string, Map<number, { qty: number; windows: Set<string> }>>();
    for (const c of props.result.cuts) {
      const lengths = map.get(c.profile_id) ?? new Map();
      const entry = lengths.get(c.length_mm) ?? { qty: 0, windows: new Set<string>() };
      entry.qty += c.qty;
      entry.windows.add(c.window_label.split(" (")[0] ?? c.window_label);
      lengths.set(c.length_mm, entry);
      map.set(c.profile_id, lengths);
    }
    return [...map].map(([profile, lengths]) => ({
      profile,
      rows: [...lengths].sort((a, b) => b[0] - a[0]).map(([length, e]) => ({ length, qty: e.qty, windows: [...e.windows].join(", ") })),
    }));
  });

  return (
    <div class="space-y-6">
      <div class="join">
        <button type="button" class={["btn join-item", view() === "window" ? "btn-primary" : "btn-outline"]} onClick={() => setView("window")}>
          Per window
        </button>
        <button type="button" class={["btn join-item", view() === "profile" ? "btn-primary" : "btn-outline"]} onClick={() => setView("profile")}>
          Per profile
        </button>
      </div>

      {view() === "window" ? (
        <div class="overflow-x-auto">
          <table class="table">
            <thead>
              <tr>
                <th>Window</th>
                <th>Part</th>
                <th>Profile</th>
                <th class="text-right">Length ({unitLabel()})</th>
                <th class="text-right">Qty</th>
                <Show when={hasAmber()}><th>Billable</th><th class="text-right">Unit price</th><th class="text-right">Cost</th></Show>
              </tr>
            </thead>
            <tbody>
              <For each={props.result.cuts} keyed={false}>
                {(c) => (
                  <tr>
                    <td>{c().window_label}</td>
                    <td>{c().part}</td>
                    <td>{name(c().profile_id)}</td>
                    <td class="text-right font-mono">{lenValue(c().length_mm)}</td>
                    <td class="text-right">{c().qty}</td>
                    <Show when={hasAmber()}>
                      <td>{c().billable}</td>
                      <td class="text-right">{c().unit_price !== undefined ? money(c().unit_price!) + " / ft" : ""}</td>
                      <td class="text-right">{c().cost !== undefined ? money(c().cost!) : ""}</td>
                    </Show>
                  </tr>
                )}
              </For>
            </tbody>
          </table>
        </div>
      ) : (
        <div class="grid gap-4 lg:grid-cols-2">
          <For each={byProfile()} keyed={false}>
            {(g) => (
              <div class="border border-base-300">
                <h3 class="border-b border-base-300 bg-base-200 px-4 py-3 font-semibold">{name(g().profile)}</h3>
                <table class="table">
                  <thead>
                    <tr>
                      <th class="text-right">Length ({unitLabel()})</th>
                      <th class="text-right">Qty</th>
                      <th>Windows</th>
                    </tr>
                  </thead>
                  <tbody>
                    <For each={g().rows} keyed={false}>
                      {(r) => (
                        <tr>
                          <td class="text-right font-mono">{lenValue(r().length)}</td>
                          <td class="text-right">{r().qty}</td>
                          <td class="text-sm text-base-content/70">{r().windows}</td>
                        </tr>
                      )}
                    </For>
                  </tbody>
                </table>
              </div>
            )}
          </For>
        </div>
      )}

      <div>
        <h3 class="mb-2 text-lg font-semibold">Glass sizes</h3>
        <div class="overflow-x-auto">
          <table class="table">
            <thead>
              <tr>
                <th>Window</th>
                <th>Glass</th>
                <th class="text-right">Width ({unitLabel()})</th>
                <th class="text-right">Height ({unitLabel()})</th>
                <th class="text-right">Pieces</th>
                <Show when={hasAmber()}><th>Billable</th><th class="text-right">Unit price</th><th class="text-right">Cost</th></Show>
              </tr>
            </thead>
            <tbody>
              <For each={props.result.glass} keyed={false}>
                {(g) => (
                  <tr>
                    <td>{g().window_label}</td>
                    <td>{name(g().glass_material_id)}<Show when={g().part}><div class="text-sm text-base-content/70">{g().part}</div></Show></td>
                    <td class="text-right font-mono">{lenValue(g().width_mm)}</td>
                    <td class="text-right font-mono">{lenValue(g().height_mm)}</td>
                    <td class="text-right">{g().qty}</td>
                    <Show when={hasAmber()}>
                      <td>{g().billable}</td>
                      <td class="text-right">{g().unit_price !== undefined ? money(g().unit_price!) + " / sq.ft" : ""}</td>
                      <td class="text-right">{g().cost !== undefined ? money(g().cost!) : ""}</td>
                    </Show>
                  </tr>
                )}
              </For>
            </tbody>
          </table>
        </div>
      </div>
      <Show when={hasAmber() && props.result.accessories.some((accessory) => accessory.unit)}>
        <div class="overflow-x-auto">
          <h3 class="mb-2 text-lg font-semibold">Accessories</h3>
          <table class="table">
            <thead><tr><th>Item</th><th>Material</th><th>Cut size</th><th class="text-right">Billable quantity</th><th class="text-right">Unit price</th><th class="text-right">Cost</th></tr></thead>
            <tbody>
              <For each={props.result.accessories.filter((accessory) => accessory.unit)} keyed={false}>
                {(acc) => <tr>
                  <td>{acc().window_label}</td><td>{name(acc().accessory_id)}</td>
                  <td>{acc().width_mm && acc().height_mm ? `${acc().count} × ${lenValue(acc().width_mm!)} × ${lenValue(acc().height_mm!)} ${unitLabel()}` : ""}</td>
                  <td class="text-right">{Number(acc().qty.toFixed(3))} {acc().unit}</td>
                  <td class="text-right">{money(acc().unit_price ?? 0)}</td>
                  <td class="text-right">{money(acc().cost ?? 0)}</td>
                </tr>}
              </For>
            </tbody>
          </table>
        </div>
      </Show>
    </div>
  );
}
