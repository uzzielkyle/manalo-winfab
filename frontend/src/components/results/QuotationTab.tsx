import { createMemo, Show } from "solid-js";
import { settingsApi } from "../../api/settings";
import type { Catalog, JobWindow, QuoteTotals } from "../../types";
import QuotationDocument, { type QuoteInfo } from "../quotation/QuotationDocument";
import Icon from "../ui/Icon";
import { Async } from "../ui/States";

export default function QuotationTab(props: { info: QuoteInfo; windows: JobWindow[]; totals: QuoteTotals; catalog: Catalog; printHref?: string }) {
  const settings = createMemo(() => settingsApi.get());
  return (
    <div class="space-y-4">
      <div class="no-print flex flex-wrap items-center justify-between gap-3">
        <p class="text-sm text-base-content/70">Preview. Labor, markup and discount come from the Pricing fields above.</p>
        <Show
          when={props.printHref}
          fallback={
            <button type="button" class="btn btn-primary" onClick={() => window.print()}>
              <Icon name="print" /> Print
            </button>
          }
        >
          <a href={props.printHref} target="_blank" class="btn btn-primary">
            <Icon name="print" /> Open printable quotation
          </a>
        </Show>
      </div>
      <div class="overflow-x-auto border border-base-300 bg-neutral-100 p-2 sm:p-6 print:border-0 print:bg-white print:p-0">
        <Async label="Loading quotation...">
          <QuotationDocument info={props.info} windows={props.windows} totals={props.totals} catalog={props.catalog} settings={settings()} />
        </Async>
      </div>
    </div>
  );
}
