import { For } from "solid-js";
import { AMBER_DEFAULTS } from "../../lib/amber/catalog";
import type { AmberSettings } from "../../lib/amber/types";
import type { Pricing } from "../../types";
import { Field } from "../ui/Bits";

const fields = [
  ["markupPct", "Item markup (%)", 0], ["contingencyPct", "Material contingency (%)", 0],
  ["productionPct", "Production and fabrication (%)", 0], ["vatPct", "VAT (%)", 0],
  ["kerf", "Saw blade kerf (mm)", 0], ["glassSheetW", "Glass sheet length (mm)", 1],
  ["glassSheetH", "Glass sheet width (mm)", 1], ["meshSheetW", "Screen mesh roll length (mm)", 1],
  ["meshSheetH", "Screen mesh roll width (mm)", 1], ["hardSheetW", "Hard mesh sheet length (mm)", 1],
  ["hardSheetH", "Hard mesh sheet width (mm)", 1],
] as const;

export default function AmberPricingFields(props: { pricing: Pricing; onChange: (patch: Partial<Pricing>) => void }) {
  const settings = () => ({ ...AMBER_DEFAULTS, ...props.pricing.amber_settings });
  const set = (patch: Partial<AmberSettings>) => props.onChange({ amber_settings: { ...props.pricing.amber_settings, ...patch } });
  return (
    <details class="border border-base-300 p-3">
      <summary class="cursor-pointer font-medium">Fabrication pricing and stock settings</summary>
      <div class="mt-3 grid gap-3 sm:grid-cols-3">
        <For each={fields}>
          {([key, label, min]) => (
            <Field label={label}>
              <input type="number" class="input w-full" min={min} step="any" value={settings()[key]} onChange={(e) => {
                const value = e.currentTarget.valueAsNumber;
                if (Number.isFinite(value) && value >= min) set({ [key]: value });
                else e.currentTarget.value = String(settings()[key]);
              }} />
            </Field>
          )}
        </For>
        <Field label="Mobilization charge (PHP)">
          <input type="number" class="input w-full" min="0" step="0.01" value={props.pricing.mobilization_amount ?? 0}
            onChange={(e) => props.onChange({ mobilization_amount: Math.max(0, e.currentTarget.valueAsNumber || 0) })} />
        </Field>
        <label class="flex items-center gap-2 sm:col-span-3">
          <input type="checkbox" class="checkbox checkbox-sm" checked={settings().chargeScrap} onChange={(e) => set({ chargeScrap: e.currentTarget.checked })} />
          Charge offcuts to the client
        </label>
      </div>
    </details>
  );
}
