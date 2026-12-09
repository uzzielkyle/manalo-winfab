import { createMemo } from "solid-js";
import { useParams } from "@solidjs/router";
import { loadCatalog } from "../../api/catalog";
import { customersApi } from "../../api/customers";
import { projectsApi } from "../../api/projects";
import { settingsApi } from "../../api/settings";
import QuotationDocument from "../../components/quotation/QuotationDocument";
import Icon from "../../components/ui/Icon";
import { Async } from "../../components/ui/States";
import { calculateJob } from "../../lib/calc";

/** Standalone A4 quotation (no app shell). */
export default function QuotationPrintPage() {
  const params = useParams();
  const data = createMemo(async () => {
    const project = await projectsApi.get(params.id ?? "");
    const [catalog, settings, customer] = await Promise.all([loadCatalog(), settingsApi.get(), project.customer_id ? customersApi.get(project.customer_id).catch(() => null) : null]);
    return { project, catalog, settings, customer, result: calculateJob(project.windows, catalog, project) };
  });

  return (
    <div class="min-h-screen bg-neutral-200 print:bg-white">
      <div class="no-print sticky top-0 z-10 flex flex-wrap items-center justify-between gap-2 border-b border-base-300 bg-base-100 px-4 py-3">
        <a href={`/projects/${params.id}`} class="btn btn-ghost">
          <Icon name="back" /> Back to project
        </a>
        <button type="button" class="btn btn-primary" onClick={() => window.print()}>
          <Icon name="print" /> Print or save as PDF
        </button>
      </div>
      <div class="p-2 sm:p-8 print:p-0">
        <Async label="Preparing quotation...">
          <div class="mx-auto max-w-[210mm] shadow-lg print:shadow-none">
            <QuotationDocument
              info={{ project: data().project, customer: data().customer }}
              windows={data().project.windows}
              totals={data().result.totals}
              catalog={data().catalog}
              settings={data().settings}
            />
          </div>
        </Async>
      </div>
    </div>
  );
}
