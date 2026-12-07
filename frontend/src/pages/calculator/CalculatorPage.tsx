import { createMemo, createSignal } from "solid-js";
import { loadCatalog } from "../../api/catalog";
import type { Catalog, JobWindow, Pricing } from "../../types";
import { Card, PageHeader } from "../../components/ui/Bits";
import { Async } from "../../components/ui/States";
import ResultsTabs from "../../components/results/ResultsTabs";
import WindowsTable, { newWindow } from "../../components/windows/WindowsTable";

/** Quotes live in projects, so the calculator carries no pricing lines. */
const NO_PRICING: Pricing = { labor_amount: 0, markup_pct: 0, discount_amount: 0 };

/** Quick calculation. Nothing is saved. */
export default function CalculatorPage() {
  const catalog = createMemo(() => loadCatalog());
  return (
    <>
      <PageHeader title="Calculator" subtitle="Quick cutting and material check. Nothing here is saved. Create a project to make a quotation." />
      <Async label="Loading frame types and materials...">
        <Calculator catalog={catalog()} />
      </Async>
    </>
  );
}

function Calculator(props: { catalog: Catalog }) {
  const [windows, setWindows] = createSignal<JobWindow[]>(() => [newWindow(1, props.catalog.frames[0]?.id ?? null)]);

  return (
    <div class="space-y-6">
      <Card title="Windows" actions={<button type="button" class="btn btn-ghost" onClick={() => setWindows([])}>Clear all</button>}>
        <WindowsTable windows={windows()} frames={props.catalog.frames} layouts={props.catalog.layouts} onChange={setWindows} />
      </Card>
      <ResultsTabs windows={windows()} catalog={props.catalog} pricing={NO_PRICING} />
    </div>
  );
}
