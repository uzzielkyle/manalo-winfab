import { createMemo, createSignal } from "solid-js";
import { loadCatalog } from "../../api/catalog";
import { quickEstimateApi } from "../../api/quickEstimate";
import { toast } from "../../components/ui/Feedback";
import type { Catalog, Pricing } from "../../types";
import { Card, PageHeader } from "../../components/ui/Bits";
import { Async } from "../../components/ui/States";
import ResultsTabs from "../../components/results/ResultsTabs";
import JobItems from "../../components/amber/JobItems";
import AmberPricingFields from "../../components/amber/AmberPricingFields";
import { PricingFields } from "../projects/ProjectEditorPage";
import { today } from "../../lib/format";

export default function CalculatorPage() {
  const catalog = createMemo(() => loadCatalog());
  return (
    <>
      <PageHeader title="Calculator" help="Quick estimates are saved on this device." />
      <Async label="Loading frame types and materials...">
        <Calculator catalog={catalog()} />
      </Async>
    </>
  );
}

function Calculator(props: { catalog: Catalog }) {
  const [draft, setDraft] = createSignal(quickEstimateApi.get);
  const windows = () => draft().windows;
  const pricing = () => draft().pricing;
  const update = (patch: Partial<ReturnType<typeof quickEstimateApi.get>>) => {
    const next = { ...draft(), ...patch };
    setDraft(next);
    try {
      quickEstimateApi.save(next);
    } catch {
      toast("Estimate is open, but this device could not save it.", "error");
    }
  };
  const setPricing = (patch: Partial<Pricing>) => update({ pricing: { ...pricing(), ...patch } });

  return (
    <div class="space-y-6">
      <div class="no-print space-y-6">
        <Card title="Items" actions={<button type="button" class="btn btn-ghost" onClick={() => update({ windows: [] })}>Clear all</button>}>
          <JobItems windows={windows()} catalog={props.catalog} settings={pricing().amber_settings} onChange={(value) => update({ windows: value })} />
        </Card>
        <Card title="Pricing">
          <PricingFields
            labor={pricing().labor_amount} markup={pricing().markup_pct} discount={pricing().discount_amount} onChange={setPricing}
            hasFabrication={windows().some((window) => window.amber)} hasCustom={windows().some((window) => !window.amber)}
          />
          <div class="mt-4"><AmberPricingFields pricing={pricing()} onChange={setPricing} /></div>
        </Card>
      </div>
      <ResultsTabs
        windows={windows()}
        catalog={props.catalog}
        pricing={pricing()}
        quote={{ project: { name: "Quick estimate", date: today(), quote_number: "ESTIMATE", notes: "For estimate only." }, customer: null }}
      />
    </div>
  );
}
