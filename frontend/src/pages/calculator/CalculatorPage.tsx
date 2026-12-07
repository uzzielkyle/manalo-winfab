import { createMemo, createSignal } from "solid-js";
import { loadCatalog } from "../../api/catalog";
import type { Catalog, JobWindow, Pricing } from "../../types";
import { Card, PageHeader } from "../../components/ui/Bits";
import { Async } from "../../components/ui/States";
import ResultsTabs from "../../components/results/ResultsTabs";
import WindowsTable, { newWindow } from "../../components/windows/WindowsTable";
import { PricingFields } from "../projects/ProjectEditorPage";
import { today } from "../../lib/format";

/** Quick calculation. Nothing is saved. */
export default function CalculatorPage() {
  const catalog = createMemo(() => loadCatalog());
  return (
    <>
      <PageHeader title="Calculator" subtitle="Quick calculation. Nothing here is saved." />
      <Async label="Loading frame types and materials...">
        <Calculator catalog={catalog()} />
      </Async>
    </>
  );
}

function Calculator(props: { catalog: Catalog }) {
  const [windows, setWindows] = createSignal<JobWindow[]>(() => [newWindow(1, props.catalog.frames[0]?.id ?? null)]);
  const [pricing, setPricing] = createSignal<Pricing>({ labor_amount: 0, markup_pct: 20, discount_amount: 0 });

  return (
    <div class="space-y-6">
      <div class="no-print space-y-6">
        <Card title="Windows" actions={<button type="button" class="btn btn-ghost" onClick={() => setWindows([])}>Clear all</button>}>
          <WindowsTable windows={windows()} frames={props.catalog.frames} layouts={props.catalog.layouts} onChange={setWindows} />
        </Card>
        <Card title="Pricing">
          <PricingFields
            labor={pricing().labor_amount}
            markup={pricing().markup_pct}
            discount={pricing().discount_amount}
            onChange={(p) => setPricing((cur) => ({ ...cur, ...p }))}
          />
        </Card>
      </div>
      <ResultsTabs
        windows={windows()}
        catalog={props.catalog}
        pricing={pricing()}
        quote={{ project: { name: "Quick estimate", date: today(), quote_number: "ESTIMATE", notes: "Not saved. For estimate only." }, customer: null }}
      />
    </div>
  );
}
