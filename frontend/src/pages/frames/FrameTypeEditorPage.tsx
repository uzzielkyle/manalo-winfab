import { createMemo, createSignal, For, onFlush, Show } from "solid-js";
import { useNavigate, useParams } from "@solidjs/router";
import { framesApi, type FrameTypeInput } from "../../api/frames";
import { materialsApi } from "../../api/materials";
import type { CutBasis, FrameTypeDetail, Material, OpeningStyle } from "../../types";
import { Card, Field, PageHeader, SampleBadge } from "../../components/ui/Bits";
import { toast } from "../../components/ui/Feedback";
import Icon from "../../components/ui/Icon";
import { Async } from "../../components/ui/States";
import UnitInput from "../../components/ui/UnitInput";
import WindowDrawing from "../../components/drawings/WindowDrawing";
import RequireAdmin from "../../components/shell/RequireAdmin";
import { cutLength, frameGlass } from "../../lib/calc";
import { errorMessage, len } from "../../lib/format";

const STYLES: { value: OpeningStyle; label: string }[] = [
  { value: "fixed", label: "Fixed" },
  { value: "sliding", label: "Sliding" },
  { value: "casement", label: "Casement" },
  { value: "awning", label: "Awning" },
];

const PREVIEW = { w: 1200, h: 1200 };

export default function FrameTypeEditorPage() {
  const params = useParams();
  const data = createMemo(async () => {
    const [materials, frame] = await Promise.all([materialsApi.list(), params.id ? framesApi.get(params.id) : Promise.resolve(null)]);
    return { materials, frame };
  });
  return (
    <RequireAdmin>
      <Async label="Loading frame type...">
        <Editor materials={data().materials} frame={data().frame} />
      </Async>
    </RequireAdmin>
  );
}

function toInput(frame: FrameTypeDetail | null, materials: Material[]): FrameTypeInput {
  if (frame) {
    const { id: _i, created_at: _c, updated_at: _u, cuts, accessories, ...row } = frame;
    return {
      ...row,
      cuts: cuts.map(({ label, profile_id, based_on, quantity, divisor, deduction_mm }) => ({ label, profile_id, based_on, quantity, divisor, deduction_mm })),
      accessories: accessories.map(({ accessory_id, quantity }) => ({ accessory_id, quantity })),
    };
  }
  return {
    name: "",
    opening_style: "fixed",
    panels: 1,
    glass_material_id: materials.find((m) => m.kind === "glass")?.id ?? null,
    glass_width_divisor: 1,
    glass_width_deduction_mm: 0,
    glass_height_deduction_mm: 0,
    is_sample: false,
    cuts: [],
    accessories: [],
  };
}

function Editor(props: { materials: Material[]; frame: FrameTypeDetail | null }) {
  const navigate = useNavigate();
  const [form, setForm] = createSignal(() => toInput(props.frame, props.materials));
  const [busy, setBusy] = createSignal(false);
  const profiles = () => props.materials.filter((m) => m.kind === "profile");
  const glasses = () => props.materials.filter((m) => m.kind === "glass");
  const accessories = () => props.materials.filter((m) => m.kind === "accessory");
  const set = <K extends keyof FrameTypeInput>(key: K, value: FrameTypeInput[K]) => setForm((f) => ({ ...f, [key]: value }));
  type CutRow = FrameTypeInput["cuts"][number];
  const setCut = (i: number, change: Partial<CutRow>) => set("cuts", form().cuts.map((c, j) => (j === i ? { ...c, ...change } : c)));
  const setAcc = (i: number, change: Partial<FrameTypeInput["accessories"][number]>) =>
    set("accessories", form().accessories.map((a, j) => (j === i ? { ...a, ...change } : a)));

  const setStyle = (style: OpeningStyle) => {
    const panels = style === "sliding" ? Math.max(2, form().panels) : 1;
    setForm((f) => ({ ...f, opening_style: style, panels, glass_width_divisor: style === "sliding" ? panels : f.glass_width_divisor }));
  };

  /** Preview frame built from the form, for the drawing and sample cuts. */
  const previewFrame = (): FrameTypeDetail => ({
    ...form(),
    id: "preview",
    created_at: "",
    updated_at: "",
    cuts: form().cuts.map((c, i) => ({ ...c, id: `c${i}`, frame_type_id: "preview", sort_order: i })),
    accessories: form().accessories.map((a, i) => ({ ...a, id: `a${i}`, frame_type_id: "preview" })),
  });
  const previewGlass = () => frameGlass(previewFrame(), { window_id: "p", window_label: "", width_mm: PREVIEW.w, height_mm: PREVIEW.h, quantity: 1 });

  const save = async (e: SubmitEvent) => {
    e.preventDefault();
    if (form().cuts.some((c) => !c.profile_id)) {
      toast("Choose a profile for every part", "error");
      return;
    }
    setBusy(true);
    try {
      const input = { ...form(), is_sample: false };
      if (props.frame) await framesApi.update(props.frame.id, input);
      else await framesApi.create(input);
      onFlush(() => toast("Frame type saved"));
      navigate("/frame-types");
    } catch (err) {
      toast(errorMessage(err), "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={save} class="space-y-6">
      <PageHeader
        title={props.frame ? `Edit ${props.frame.name}` : "New frame type"}
        badge={props.frame?.is_sample ? <SampleBadge /> : undefined}
        subtitle={<a href="/frame-types" class="link link-hover">Frame types</a>}
        actions={
          <>
            <a href="/frame-types" class="btn btn-ghost">
              Cancel
            </a>
            <button type="submit" class="btn btn-primary" disabled={busy()}>
              {busy() ? <span class="loading loading-spinner" /> : "Save frame type"}
            </button>
          </>
        }
      />

      <div class="grid gap-6">
        <div class="grid gap-6 lg:grid-cols-3">
          <Card title="Basics" class="lg:col-span-2">
            <div class="grid gap-4 sm:grid-cols-2">
              <Field label="Name">
                <input class="input w-full" required value={form().name} onInput={(e) => set("name", e.currentTarget.value)} placeholder="e.g. Sliding 2-panel" />
              </Field>
              <Field label="Glass">
                <select class="select w-full" value={form().glass_material_id ?? ""} onChange={(e) => set("glass_material_id", e.currentTarget.value || null)}>
                  <option value="">No glass</option>
                  <For each={glasses()}>{(g) => <option value={g.id}>{g.name}</option>}</For>
                </select>
              </Field>
            </div>
            <fieldset>
              <legend class="mb-2 text-sm font-medium">Opening style</legend>
              <div class="flex flex-wrap gap-2">
                <For each={STYLES}>
                  {(s) => (
                    <button type="button" class={["btn", form().opening_style === s.value ? "btn-primary" : "btn-outline"]} onClick={() => setStyle(s.value)}>
                      {s.label}
                    </button>
                  )}
                </For>
              </div>
            </fieldset>
            <Show when={form().opening_style === "sliding"}>
              <fieldset>
                <legend class="mb-2 text-sm font-medium">Panels</legend>
                <div class="join">
                  <For each={[2, 3, 4]}>
                    {(n) => (
                      <button
                        type="button"
                        class={["btn join-item w-16", form().panels === n ? "btn-primary" : "btn-outline"]}
                        onClick={() => setForm((f) => ({ ...f, panels: n, glass_width_divisor: n }))}
                      >
                        {n}
                      </button>
                    )}
                  </For>
                </div>
              </fieldset>
            </Show>
          </Card>
        <div>
            <Card title="Preview">
              <p class="text-sm text-base-content/70">
                Sample opening {len(PREVIEW.w)} x {len(PREVIEW.h)}
              </p>
              <div class="mx-auto w-full max-w-xs">
                <WindowDrawing window={{ width_mm: PREVIEW.w, height_mm: PREVIEW.h, frame_type_id: "preview", layout_id: null }} frames={[previewFrame()]} layouts={[]} dimensions />
              </div>
              <p class="text-sm">
                Glass per panel: <span class="font-mono">{len(previewGlass().width_mm)} x {len(previewGlass().height_mm)}</span> ({previewGlass().qty} pcs)
              </p>
            </Card>
          </div>
        </div>

          <Card title="Parts list" actions={<span class="text-sm text-base-content/60">Length = (width or height) / divisor - deduction</span>}>
            <div class="overflow-x-auto">
              <table class="table">
                <thead>
                  <tr>
                    <th class="min-w-36">Part</th>
                    <th class="min-w-48">Profile</th>
                    <th class="min-w-32">Based on</th>
                    <th class="min-w-24">Qty</th>
                    <th class="min-w-24">Divisor</th>
                    <th class="min-w-36">Deduction</th>
                    <th class="text-right">At {PREVIEW.w}</th>
                    <th class="w-0" />
                  </tr>
                </thead>
                <tbody>
                  <For each={form().cuts} keyed={false} fallback={<tr><td colspan="8" class="p-6 text-center text-base-content/60">No parts yet.</td></tr>}>
                    {(c, i) => (
                      <tr>
                        <td>
                          <input class="input w-full" aria-label="Part name" required value={c().label} onChange={(e) => setCut(i, { label: e.currentTarget.value })} />
                        </td>
                        <td>
                          <select class="select w-full" aria-label="Profile" value={c().profile_id} onChange={(e) => setCut(i, { profile_id: e.currentTarget.value })}>
                            <option value="" disabled>
                              Choose...
                            </option>
                            <For each={profiles()}>{(p) => <option value={p.id}>{p.name}</option>}</For>
                          </select>
                        </td>
                        <td>
                          <select class="select w-full" aria-label="Based on" value={c().based_on} onChange={(e) => setCut(i, { based_on: e.currentTarget.value as CutBasis })}>
                            <option value="width">Width</option>
                            <option value="height">Height</option>
                          </select>
                        </td>
                        <td>
                          <input class="input w-full" type="number" min="1" aria-label="Quantity" value={c().quantity} onChange={(e) => setCut(i, { quantity: Math.max(1, Math.round(Number(e.currentTarget.value) || 1)) })} />
                        </td>
                        <td>
                          <input class="input w-full" type="number" min="1" step="1" aria-label="Divisor" value={c().divisor} onChange={(e) => setCut(i, { divisor: Math.max(1, Number(e.currentTarget.value) || 1) })} />
                        </td>
                        <td>
                          <UnitInput label="Deduction" value={c().deduction_mm} allowNegative onChange={(mm) => setCut(i, { deduction_mm: mm })} />
                        </td>
                        <td class="text-right font-mono text-sm whitespace-nowrap">{len(cutLength(c(), PREVIEW.w, PREVIEW.h))}</td>
                        <td>
                          <button type="button" class="btn btn-ghost btn-square text-error" aria-label="Remove part" onClick={() => set("cuts", form().cuts.filter((_, j) => j !== i))}>
                            <Icon name="trash" />
                          </button>
                        </td>
                      </tr>
                    )}
                  </For>
                </tbody>
              </table>
            </div>
            <div>
              <button
                type="button"
                class="btn btn-outline"
                onClick={() => set("cuts", [...form().cuts, { label: "", profile_id: profiles()[0]?.id ?? "", based_on: "width", quantity: 2, divisor: 1, deduction_mm: 0 }])}
              >
                <Icon name="plus" /> Add part
              </button>
            </div>
            <p class="text-xs text-base-content/60">A negative deduction adds length (for example, sash overlap).</p>
          </Card>

          <div class="grid gap-6 lg:grid-cols-2">
          <Card title="Glass rule">
            <p class="text-sm text-base-content/60">Per panel: W / divisor - width deduction, H - height deduction</p>
            <div class="grid gap-4 sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3">
              <Field label="Width divisor">
                <input class="input w-full" type="number" min="1" step="1" value={form().glass_width_divisor} onChange={(e) => set("glass_width_divisor", Math.max(1, Number(e.currentTarget.value) || 1))} />
              </Field>
              <Field label="Width deduction">
                <UnitInput label="Glass width deduction" value={form().glass_width_deduction_mm} allowNegative onChange={(mm) => set("glass_width_deduction_mm", mm)} />
              </Field>
              <Field label="Height deduction">
                <UnitInput label="Glass height deduction" value={form().glass_height_deduction_mm} allowNegative onChange={(mm) => set("glass_height_deduction_mm", mm)} />
              </Field>
            </div>
          </Card>

          <Card title="Accessories per window">
            <div class="space-y-3">
              <For each={form().accessories} keyed={false} fallback={<p class="text-base-content/60">No accessories.</p>}>
                {(a, i) => (
                  <div class="flex flex-wrap items-center gap-3">
                    <select class="select min-w-0 flex-1" aria-label="Accessory" value={a().accessory_id} onChange={(e) => setAcc(i, { accessory_id: e.currentTarget.value })}>
                      <For each={accessories()}>{(m) => <option value={m.id}>{m.name}</option>}</For>
                    </select>
                    <input class="input w-24" type="number" min="1" aria-label="Quantity" value={a().quantity} onChange={(e) => setAcc(i, { quantity: Math.max(1, Math.round(Number(e.currentTarget.value) || 1)) })} />
                    <button type="button" class="btn btn-ghost btn-square text-error" aria-label="Remove accessory" onClick={() => set("accessories", form().accessories.filter((_, j) => j !== i))}>
                      <Icon name="trash" />
                    </button>
                  </div>
                )}
              </For>
            </div>
            <div>
              <button
                type="button"
                class="btn btn-outline"
                disabled={accessories().length === 0}
                onClick={() => set("accessories", [...form().accessories, { accessory_id: accessories()[0]?.id ?? "", quantity: 1 }])}
              >
                <Icon name="plus" /> Add accessory
              </button>
            </div>
          </Card>
        </div>

      </div>
    </form>
  );
}
