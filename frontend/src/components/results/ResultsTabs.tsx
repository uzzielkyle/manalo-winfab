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

const TABS = [
  { id: "cuts", label: "Cut list" },
  { id: "bars", label: "Bar cutting plan" },
  { id: "glass", label: "Glass cutting plan" },
  { id: "drawings", label: "Window drawings" },
  { id: "purchase", label: "Purchase list" },
  { id: "quote", label: "Quotation" },
] as const;

type TabId = (typeof TABS)[number]["id"];

/** Without `quote`, the Quotation tab is hidden. */
export default function ResultsTabs(props: { windows: JobWindow[]; catalog: Catalog; pricing: Pricing; quote?: QuoteInfo; printHref?: string }) {
  const [search, setSearch] = useSearchParams<{ tab: string }>();
  const tabs = () => TABS.filter((t) => t.id !== "quote" || props.quote);
  const tab = (): TabId => tabs().find((t) => t.id === search.tab)?.id ?? "cuts";
  const result = createMemo(() => calculateJob(props.windows, props.catalog, props.pricing));

  return (
    <section class="border border-base-300 bg-base-100">
      <div class="no-print overflow-x-auto border-b border-base-300">
        <div role="tablist" class="tabs tabs-border flex-nowrap px-2">
          <For each={tabs()}>
            {(t) => (
              <button
                type="button"
                role="tab"
                class={["tab h-14 shrink-0 px-5 text-base", { "tab-active font-semibold": tab() === t.id }]}
                aria-selected={tab() === t.id ? "true" : "false"}
                onClick={() => setSearch({ tab: t.id }, { replace: true })}
              >
                {t.label}
              </button>
            )}
          </For>
        </div>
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
