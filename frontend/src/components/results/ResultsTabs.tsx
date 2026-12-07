import { createMemo, For, Match, Show, Switch } from "solid-js";
import { useSearchParams } from "@solidjs/router";
import { calculateJob } from "../../lib/calc";
import type { Catalog, JobWindow, Pricing } from "../../types";
import type { QuoteInfo } from "../quotation/QuotationDocument";
import BarPlanTab from "./BarPlanTab";
import CutListTab from "./CutListTab";
import DrawingsTab from "./DrawingsTab";
import GlassPlanTab from "./GlassPlanTab";
import PurchaseTab from "./PurchaseTab";
import QuotationTab from "./QuotationTab";

type TabId = "cuts" | "bars" | "glass" | "drawings" | "purchase" | "quote";

const GROUPS: { label: string; tabs: { id: TabId; label: string }[] }[] = [
  {
    label: "Cutting",
    tabs: [
      { id: "cuts", label: "Cut list" },
      { id: "bars", label: "Bar cutting plan" },
      { id: "glass", label: "Glass cutting plan" },
    ],
  },
  { label: "Drawings", tabs: [{ id: "drawings", label: "Window drawings" }] },
  {
    label: "Costing",
    tabs: [
      { id: "purchase", label: "Purchase list" },
      { id: "quote", label: "Quotation" },
    ],
  },
];

/** Result tabs grouped as Cutting, Drawings and Costing. Without `quote`, the Quotation tab is hidden. */
export default function ResultsTabs(props: { windows: JobWindow[]; catalog: Catalog; pricing: Pricing; quote?: QuoteInfo; printHref?: string }) {
  const [search, setSearch] = useSearchParams<{ tab: string }>();
  const groups = () =>
    GROUPS.map((g) => ({ ...g, tabs: g.tabs.filter((t) => t.id !== "quote" || props.quote) })).filter((g) => g.tabs.length > 0);
  const tab = (): TabId => groups().flatMap((g) => g.tabs).find((t) => t.id === search.tab)?.id ?? "cuts";
  const group = () => groups().find((g) => g.tabs.some((t) => t.id === tab())) ?? groups()[0]!;
  const select = (id: TabId) => setSearch({ tab: id }, { replace: true });
  const result = createMemo(() => calculateJob(props.windows, props.catalog, props.pricing));

  return (
    <section class="border border-base-300 bg-base-100">
      <div class="no-print border-b border-base-300">
        <div role="tablist" aria-label="Result groups" class="tabs tabs-border flex-nowrap overflow-x-auto px-2">
          <For each={groups()}>
            {(g) => (
              <button
                type="button"
                role="tab"
                class={["tab h-14 shrink-0 px-5 text-base", { "tab-active font-semibold": group().label === g.label }]}
                aria-selected={group().label === g.label ? "true" : "false"}
                onClick={() => select(g.tabs[0]!.id)}
              >
                {g.label}
              </button>
            )}
          </For>
        </div>
        <Show when={group().tabs.length > 1}>
          <div role="tablist" aria-label={group().label} class="flex flex-wrap gap-2 bg-base-200/60 px-4 py-3">
            <For each={group().tabs}>
              {(t) => (
                <button
                  type="button"
                  role="tab"
                  class={["btn btn-sm sm:btn-md", tab() === t.id ? "btn-primary" : "btn-ghost"]}
                  aria-selected={tab() === t.id ? "true" : "false"}
                  onClick={() => select(t.id)}
                >
                  {t.label}
                </button>
              )}
            </For>
          </div>
        </Show>
      </div>
      <div class="p-4 sm:p-6">
        <Show when={result().warnings.length > 0}>
          <div role="alert" class="no-print alert alert-warning alert-soft mb-4 block">
            <p class="font-semibold">Check these before using the results:</p>
            <ul class="mt-1 list-disc pl-5">
              <For each={result().warnings}>{(w) => <li>{w}</li>}</For>
            </ul>
          </div>
        </Show>
        <Show when={props.windows.length > 0} fallback={<p class="p-8 text-center text-base-content/60">Add windows to see results.</p>}>
          <Switch>
            <Match when={tab() === "cuts"}>
              <CutListTab result={result()} catalog={props.catalog} />
            </Match>
            <Match when={tab() === "bars"}>
              <BarPlanTab result={result()} catalog={props.catalog} />
            </Match>
            <Match when={tab() === "glass"}>
              <GlassPlanTab result={result()} catalog={props.catalog} />
            </Match>
            <Match when={tab() === "drawings"}>
              <DrawingsTab windows={props.windows} catalog={props.catalog} />
            </Match>
            <Match when={tab() === "purchase"}>
              <PurchaseTab result={result()} catalog={props.catalog} />
            </Match>
            <Match when={tab() === "quote" ? props.quote : undefined}>
              {(quote) => <QuotationTab info={quote()} windows={props.windows} totals={result().totals} catalog={props.catalog} printHref={props.printHref} />}
            </Match>
          </Switch>
        </Show>
      </div>
    </section>
  );
}
