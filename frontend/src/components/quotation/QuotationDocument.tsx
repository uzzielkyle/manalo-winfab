import { amberName } from "../../lib/amber/estimate";
import { For, Show } from "solid-js";
import type { AppSettings, Catalog, Customer, JobWindow, QuoteTotals } from "../../types";
import WindowDrawing from "../drawings/WindowDrawing";
import { addDays, date, len, money } from "../../lib/format";

export interface QuoteInfo {
  project: { name: string; date: string; quote_number: string; notes: string };
  customer: Customer | null;
}

/** A4 quotation. Used by the Quotation tab and the print page. */
export default function QuotationDocument(props: { info: QuoteInfo; windows: JobWindow[]; totals: QuoteTotals; catalog: Catalog; settings: AppSettings }) {
  const typeName = (w: JobWindow) => w.amber ? amberName(w.amber) :
    (w.frame_type_id ? props.catalog.frames.find((f) => f.id === w.frame_type_id)?.name : props.catalog.layouts.find((l) => l.id === w.layout_id)?.name) ?? "Not set";
  const price = (id: string) => props.totals.windows.find((p) => p.window_id === id);

  return (
    <article class="quotation mx-auto w-full max-w-[210mm] bg-white p-6 text-[13px] leading-snug text-neutral-900 sm:p-10 print:max-w-none print:p-0">
      <header class="flex flex-wrap items-start justify-between gap-4 border-b-2 border-[#1f5fae] pb-4">
        <div class="flex items-start gap-3">
          <img src="/logo.png" alt="Logo" class="h-16 w-16 object-contain" />
          <div>
            <p class="text-lg font-bold">{props.settings.business_name}</p>
            <p>{props.settings.address}</p>
            <p>
              {props.settings.phone} · {props.settings.email}
            </p>
          </div>
        </div>
        <div class="text-right">
          <p class="text-2xl font-bold tracking-wide text-[#1f5fae]">QUOTATION</p>
          <table class="ml-auto mt-1">
            <tbody>
              <tr>
                <td class="pr-3 text-neutral-500">Quote no.</td>
                <td class="font-semibold">{props.info.project.quote_number}</td>
              </tr>
              <tr>
                <td class="pr-3 text-neutral-500">Date</td>
                <td>{date(props.info.project.date)}</td>
              </tr>
              <tr>
                <td class="pr-3 text-neutral-500">Valid until</td>
                <td>{date(addDays(props.info.project.date, props.settings.quote_validity_days))}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </header>

      <section class="mt-4 grid gap-4 sm:grid-cols-2 print:grid-cols-2">
        <div>
          <p class="text-xs font-semibold uppercase text-neutral-500">Customer</p>
          <p class="font-semibold">{props.info.customer?.name ?? "—"}</p>
          <p>{props.info.customer?.address}</p>
          <p>{props.info.customer?.phone}</p>
        </div>
        <div>
          <p class="text-xs font-semibold uppercase text-neutral-500">Project</p>
          <p class="font-semibold">{props.info.project.name || "Untitled project"}</p>
          <Show when={props.info.project.notes}>
            <p class="text-neutral-600">{props.info.project.notes}</p>
          </Show>
        </div>
      </section>

      <table class="mt-5 w-full border-collapse">
        <thead>
          <tr class="bg-[#1f5fae] text-left text-white">
            <th class="p-2">#</th>
            <th class="p-2">Drawing</th>
            <th class="p-2">Description</th>
            <th class="p-2">Size (W x H)</th>
            <th class="p-2 text-right">Qty</th>
            <th class="p-2 text-right">Unit price</th>
            <th class="p-2 text-right">Amount</th>
          </tr>
        </thead>
        <tbody>
          <For each={props.windows.filter((window) => window.amber?.enabled !== false)} keyed={(w) => w.id}>
            {(w, i) => (
              <tr class="break-inside-avoid border-b border-neutral-200 align-middle">
                <td class="p-2">{i() + 1}</td>
                <td class="w-24 p-2 text-[#1f3a5f]">
                  <WindowDrawing window={w()} frames={props.catalog.frames} layouts={props.catalog.layouts} class="max-h-20 w-20" />
                </td>
                <td class="p-2">
                  <p class="font-semibold">{w().label}</p>
                  <p class="text-neutral-600">{typeName(w())}</p>
                  <Show when={w().amber?.location}><p class="text-neutral-600">{w().amber?.location}</p></Show>
                </td>
                <td class="p-2 whitespace-nowrap">
                  {w().amber ? `${w().amber!.w} × ${w().amber!.h} ${w().amber!.unit}` : `${len(w().width_mm)} × ${len(w().height_mm)}`}
                </td>
                <td class="p-2 text-right">{w().quantity}</td>
                <td class="p-2 text-right whitespace-nowrap">{money(price(w().id)?.unit_price ?? 0)}</td>
                <td class="p-2 text-right whitespace-nowrap">{money(price(w().id)?.amount ?? 0)}</td>
              </tr>
            )}
          </For>
        </tbody>
      </table>

      <div class="mt-3 flex justify-end break-inside-avoid">
        <table class="w-full max-w-xs">
          <tbody>
            <tr>
              <td class="p-1 text-neutral-600">Subtotal</td>
              <td class="p-1 text-right">{money(props.totals.subtotal)}</td>
            </tr>
            <Show when={props.totals.vat === undefined || props.totals.markup !== 0}>
              <tr>
                <td class="p-1 text-neutral-600">Markup ({props.totals.markup_pct}%)</td>
                <td class="p-1 text-right">{money(props.totals.markup)}</td>
              </tr>
            </Show>
            <Show when={props.totals.vat === undefined || props.totals.labor !== 0}>
              <tr>
                <td class="p-1 text-neutral-600">Labor</td>
                <td class="p-1 text-right">{money(props.totals.labor)}</td>
              </tr>
            </Show>
            <tr>
              <td class="p-1 text-neutral-600">Discount</td>
              <td class="p-1 text-right">- {money(props.totals.discount)}</td>
            </tr>
            <Show when={props.totals.mobilization}>
              <tr><td class="p-1 text-neutral-600">Mobilization</td><td class="p-1 text-right">{money(props.totals.mobilization ?? 0)}</td></tr>
            </Show>
            <Show when={props.totals.vat !== undefined}>
              <tr><td class="p-1 text-neutral-600">VAT ({props.totals.vat_pct}%)</td><td class="p-1 text-right">{money(props.totals.vat ?? 0)}</td></tr>
            </Show>
            <tr class="border-t-2 border-[#1f5fae] text-base font-bold">
              <td class="p-1">Total</td>
              <td class="p-1 text-right">{money(props.totals.total)}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <section class="mt-6 break-inside-avoid">
        <p class="text-xs font-semibold uppercase text-neutral-500">Terms and conditions</p>
        <p class="whitespace-pre-line">{props.settings.quote_terms}</p>
      </section>

      <section class="mt-12 grid grid-cols-2 gap-10 break-inside-avoid">
        <div>
          <p class="text-xs uppercase text-neutral-500">Prepared by</p>
          <div class="mt-10 border-t border-neutral-800 pt-1 font-semibold">{props.settings.prepared_by}</div>
          <p class="text-xs text-neutral-500">{props.settings.business_name}</p>
        </div>
        <div>
          <p class="text-xs uppercase text-neutral-500">Conforme</p>
          <div class="mt-10 border-t border-neutral-800 pt-1 font-semibold">{props.info.customer?.name ?? "Customer"}</div>
          <p class="text-xs text-neutral-500">Signature over printed name and date</p>
        </div>
      </section>
    </article>
  );
}
