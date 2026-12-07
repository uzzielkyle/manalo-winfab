import { createSignal, Show } from "solid-js";
import type { Material, MaterialKind, NewRecord } from "../../types";
import { PRICE_UNIT_BY_KIND } from "../../types";
import { Field } from "../../components/ui/Bits";
import UnitInput from "../../components/ui/UnitInput";

export type MaterialDraft = NewRecord<Material>;

export const emptyMaterial = (kind: MaterialKind, barLength: number): MaterialDraft => ({
  kind,
  code: "",
  name: "",
  color: kind === "profile" ? "" : null,
  price: 0,
  price_unit: PRICE_UNIT_BY_KIND[kind],
  bar_length_mm: kind === "profile" ? barLength : null,
  thickness_mm: kind === "glass" ? 5 : null,
  sheet_width_mm: kind === "glass" ? 2440 : null,
  sheet_height_mm: kind === "glass" ? 1220 : null,
  is_sample: false,
});

const PRICE_LABEL: Record<MaterialKind, string> = { profile: "Price per bar (PHP)", glass: "Price per sqm (PHP)", accessory: "Price per piece (PHP)" };

export default function MaterialForm(props: { initial: MaterialDraft; busy: boolean; onSubmit: (m: MaterialDraft) => void; onCancel: () => void }) {
  const [form, setForm] = createSignal(() => ({ ...props.initial }));
  const set = <K extends keyof MaterialDraft>(key: K, value: MaterialDraft[K]) => setForm((f) => ({ ...f, [key]: value }));

  return (
    <form
      class="grid gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        props.onSubmit(form());
      }}
    >
      <div class="grid gap-4 sm:grid-cols-3">
        <Field label="Code">
          <input class="input w-full" required value={form().code} onInput={(e) => set("code", e.currentTarget.value)} />
        </Field>
        <Field label="Name" class="sm:col-span-2">
          <input class="input w-full" required value={form().name} onInput={(e) => set("name", e.currentTarget.value)} />
        </Field>
      </div>
      <div class="grid gap-4 sm:grid-cols-2">
        <Field label={PRICE_LABEL[form().kind]}>
          <input class="input w-full" type="number" min="0" step="0.01" required value={form().price} onChange={(e) => set("price", Math.max(0, Number(e.currentTarget.value) || 0))} />
        </Field>
        <Show when={form().kind === "profile"}>
          <Field label="Stock bar length">
            <UnitInput label="Stock bar length" value={form().bar_length_mm ?? 0} min={1} onChange={(mm) => set("bar_length_mm", mm)} />
          </Field>
          <Field label="Color / finish">
            <input class="input w-full" value={form().color ?? ""} onInput={(e) => set("color", e.currentTarget.value)} />
          </Field>
        </Show>
        <Show when={form().kind === "glass"}>
          <Field label="Thickness (mm)">
            <input class="input w-full" type="number" min="1" step="0.5" value={form().thickness_mm ?? 0} onChange={(e) => set("thickness_mm", Number(e.currentTarget.value) || null)} />
          </Field>
          <Field label="Stock sheet width">
            <UnitInput label="Sheet width" value={form().sheet_width_mm ?? 0} min={1} onChange={(mm) => set("sheet_width_mm", mm)} />
          </Field>
          <Field label="Stock sheet height">
            <UnitInput label="Sheet height" value={form().sheet_height_mm ?? 0} min={1} onChange={(mm) => set("sheet_height_mm", mm)} />
          </Field>
        </Show>
      </div>
      <div class="modal-action">
        <button type="button" class="btn btn-ghost" onClick={() => props.onCancel()}>
          Cancel
        </button>
        <button type="submit" class="btn btn-primary" disabled={props.busy}>
          {props.busy ? <span class="loading loading-spinner" /> : "Save"}
        </button>
      </div>
    </form>
  );
}
