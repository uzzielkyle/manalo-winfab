import { createMemo, createSignal, For, onFlush, Show } from "solid-js";
import { useNavigate, useParams } from "@solidjs/router";
import { framesApi } from "../../api/frames";
import { layoutsApi } from "../../api/layouts";
import { materialsApi } from "../../api/materials";
import type { FrameTypeDetail, Layout, LayoutCell, LayoutRow, Material, NewRecord } from "../../types";
import { Card, Field, PageHeader, SampleBadge } from "../../components/ui/Bits";
import { toast } from "../../components/ui/Feedback";
import Icon from "../../components/ui/Icon";
import { Async } from "../../components/ui/States";
import UnitInput from "../../components/ui/UnitInput";
import WindowDrawing from "../../components/drawings/WindowDrawing";
import RequireAdmin from "../../components/shell/RequireAdmin";
import { resolveLayout } from "../../lib/calc";
import { errorMessage, len } from "../../lib/format";
import SizeSpecInput from "./SizeSpecInput";

type LayoutInput = NewRecord<Layout>;

export default function LayoutEditorPage() {
  const params = useParams();
  const data = createMemo(async () => {
    const [materials, frames, layout] = await Promise.all([materialsApi.list(), framesApi.list(), params.id ? layoutsApi.get(params.id) : Promise.resolve(null)]);
    return { materials, frames, layout };
  });
  return (
    <RequireAdmin>
      <Async label="Loading layout...">
        <Editor materials={data().materials} frames={data().frames} layout={data().layout} />
      </Async>
    </RequireAdmin>
  );
}

function toInput(layout: Layout | null, frames: FrameTypeDetail[], materials: Material[]): LayoutInput {
  if (layout) {
    const { id: _i, created_at: _c, updated_at: _u, ...row } = layout;
    return structuredClone(row);
  }
  const frame = frames[0]?.id ?? "";
  const bar = materials.find((m) => m.kind === "profile")?.id ?? null;
  return {
    name: "",
    rows: [{ height: { mode: "remaining" }, cells: [{ width: { mode: "remaining" }, frame_type_id: frame }] }],
    transom_profile_id: bar,
    transom_deduction_mm: 0,
    mullion_profile_id: bar,
    mullion_deduction_mm: 0,
    is_sample: false,
  };
}

function Editor(props: { materials: Material[]; frames: FrameTypeDetail[]; layout: Layout | null }) {
  const navigate = useNavigate();
  const [form, setForm] = createSignal(() => toInput(props.layout, props.frames, props.materials));
  const [size, setSize] = createSignal({ w: 1800, h: 2100 });
  const [busy, setBusy] = createSignal(false);
  const profiles = () => props.materials.filter((m) => m.kind === "profile");
  const defaultFrame = () => props.frames[0]?.id ?? "";

  const setRows = (rows: LayoutRow[]) => setForm((f) => ({ ...f, rows }));
  const setRow = (r: number, change: Partial<LayoutRow>) => setRows(form().rows.map((row, i) => (i === r ? { ...row, ...change } : row)));
  const setCell = (r: number, c: number, change: Partial<LayoutCell>) =>
    setRow(r, { cells: form().rows[r]!.cells.map((cell, j) => (j === c ? { ...cell, ...change } : cell)) });
  const moveRow = (r: number, d: -1 | 1) => {
    const rows = [...form().rows];
    const target = r + d;
    if (target < 0 || target >= rows.length) return;
    [rows[r], rows[target]] = [rows[target]!, rows[r]!];
    setRows(rows);
  };

  const preview = (): Layout => ({ ...form(), id: "preview", created_at: "", updated_at: "" });
  const resolved = () => resolveLayout(form(), size().w, size().h);
  const frameName = (id: string) => props.frames.find((f) => f.id === id)?.name ?? "Not set";

  const save = async (e: SubmitEvent) => {
    e.preventDefault();
    if (form().rows.some((r) => r.cells.some((c) => !c.frame_type_id))) {
      toast("Choose a frame type for every cell", "error");
      return;
    }
    setBusy(true);
    try {
      const input = { ...form(), is_sample: false };
      if (props.layout) await layoutsApi.update(props.layout.id, input);
      else await layoutsApi.create(input);
      onFlush(() => toast("Layout saved"));
      navigate("/layouts");
    } catch (err) {
      toast(errorMessage(err), "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={save} class="space-y-6">
      <PageHeader
        title={props.layout ? `Edit ${props.layout.name}` : "New layout"}
        badge={props.layout?.is_sample ? <SampleBadge /> : undefined}
        subtitle={<a href="/layouts" class="link link-hover">Layouts</a>}
        actions={
          <>
            <a href="/layouts" class="btn btn-ghost">
              Cancel
            </a>
            <button type="submit" class="btn btn-primary" disabled={busy()}>
              {busy() ? <span class="loading loading-spinner" /> : "Save layout"}
            </button>
          </>
        }
      />

      <div class="grid gap-6 lg:grid-cols-5">
        <div class="space-y-6 lg:col-span-3">
          <Card title="Basics">
            <Field label="Name">
              <input class="input w-full" required value={form().name} onInput={(e) => setForm((f) => ({ ...f, name: e.currentTarget.value }))} placeholder="e.g. Fixed transom + Sliding 2-panel" />
            </Field>
            <div class="grid gap-4 sm:grid-cols-2">
              <Field label="Transom profile (between rows)">
                <select class="select w-full" value={form().transom_profile_id ?? ""} onChange={(e) => setForm((f) => ({ ...f, transom_profile_id: e.currentTarget.value || null }))}>
                  <option value="">None</option>
                  <For each={profiles()}>{(p) => <option value={p.id}>{p.name}</option>}</For>
                </select>
              </Field>
              <Field label="Transom deduction">
                <UnitInput label="Transom deduction" allowNegative value={form().transom_deduction_mm} onChange={(mm) => setForm((f) => ({ ...f, transom_deduction_mm: mm }))} />
              </Field>
              <Field label="Mullion profile (between cells)">
                <select class="select w-full" value={form().mullion_profile_id ?? ""} onChange={(e) => setForm((f) => ({ ...f, mullion_profile_id: e.currentTarget.value || null }))}>
                  <option value="">None</option>
                  <For each={profiles()}>{(p) => <option value={p.id}>{p.name}</option>}</For>
                </select>
              </Field>
              <Field label="Mullion deduction">
                <UnitInput label="Mullion deduction" allowNegative value={form().mullion_deduction_mm} onChange={(mm) => setForm((f) => ({ ...f, mullion_deduction_mm: mm }))} />
              </Field>
            </div>
          </Card>

          <Card title="Rows and cells" actions={<span class="text-sm text-base-content/60">Top to bottom, left to right</span>}>
            <div class="space-y-4">
              <For each={form().rows} keyed={false}>
                {(row, r) => (
                  <div class="border border-base-300 p-4">
                    <div class="mb-3 flex flex-wrap items-center justify-between gap-3">
                      <div class="flex flex-wrap items-center gap-3">
                        <span class="font-semibold">Row {r + 1}</span>
                        <SizeSpecInput label={`Row ${r + 1} height`} value={row().height} onChange={(height) => setRow(r, { height })} />
                      </div>
                      <div class="flex gap-1">
                        <button type="button" class="btn btn-ghost btn-square" aria-label="Move row up" disabled={r === 0} onClick={() => moveRow(r, -1)}>
                          <Icon name="up" />
                        </button>
                        <button type="button" class="btn btn-ghost btn-square" aria-label="Move row down" disabled={r === form().rows.length - 1} onClick={() => moveRow(r, 1)}>
                          <Icon name="down" />
                        </button>
                        <button type="button" class="btn btn-ghost btn-square text-error" aria-label="Remove row" disabled={form().rows.length === 1} onClick={() => setRows(form().rows.filter((_, i) => i !== r))}>
                          <Icon name="trash" />
                        </button>
                      </div>
                    </div>
                    <div class="space-y-2">
                      <For each={row().cells} keyed={false}>
                        {(cell, c) => (
                          <div class="flex flex-wrap items-center gap-2 bg-base-200 p-2">
                            <span class="w-14 text-sm text-base-content/70">Cell {c + 1}</span>
                            <select class="select min-w-44 flex-1" aria-label="Frame type" value={cell().frame_type_id} onChange={(e) => setCell(r, c, { frame_type_id: e.currentTarget.value })}>
                              <For each={props.frames}>{(f) => <option value={f.id}>{f.name}</option>}</For>
                            </select>
                            <SizeSpecInput label={`Cell ${c + 1} width`} value={cell().width} onChange={(width) => setCell(r, c, { width })} />
                            <button
                              type="button"
                              class="btn btn-ghost btn-square text-error"
                              aria-label="Remove cell"
                              disabled={row().cells.length === 1}
                              onClick={() => setRow(r, { cells: row().cells.filter((_, j) => j !== c) })}
                            >
                              <Icon name="trash" />
                            </button>
                          </div>
                        )}
                      </For>
                    </div>
                    <button type="button" class="btn btn-sm btn-outline mt-3" onClick={() => setRow(r, { cells: [...row().cells, { width: { mode: "remaining" }, frame_type_id: defaultFrame() }] })}>
                      <Icon name="plus" class="h-4 w-4" /> Add cell (mullion)
                    </button>
                  </div>
                )}
              </For>
            </div>
            <div>
              <button
                type="button"
                class="btn btn-outline"
                onClick={() => setRows([...form().rows, { height: { mode: "remaining" }, cells: [{ width: { mode: "remaining" }, frame_type_id: defaultFrame() }] }])}
              >
                <Icon name="plus" /> Add row (transom)
              </button>
            </div>
          </Card>
        </div>

        <div class="lg:col-span-2 lg:sticky lg:top-24 lg:self-start">
          <Card title="Live preview">
            <div class="grid grid-cols-2 gap-3">
              <Field label="Sample width">
                <UnitInput label="Sample width" value={size().w} min={1} onChange={(mm) => setSize((s) => ({ ...s, w: mm }))} />
              </Field>
              <Field label="Sample height">
                <UnitInput label="Sample height" value={size().h} min={1} onChange={(mm) => setSize((s) => ({ ...s, h: mm }))} />
              </Field>
            </div>
            <div class="mx-auto w-full max-w-sm">
              <WindowDrawing window={{ width_mm: size().w, height_mm: size().h, frame_type_id: null, layout_id: "preview" }} frames={props.frames} layouts={[preview()]} dimensions />
            </div>
            <Show when={resolved().warnings.length > 0}>
              <div role="alert" class="alert alert-warning alert-soft block text-sm">
                <For each={resolved().warnings}>{(w) => <p>{w}</p>}</For>
              </div>
            </Show>
            <div class="text-sm">
              <p class="mb-1 font-semibold">Each cell is calculated as its own window:</p>
              <ul class="space-y-1">
                <For each={resolved().cells} keyed={false}>
                  {(c) => (
                    <li>
                      R{c().row + 1}C{c().col + 1}: {frameName(c().frame_type_id)}, {len(c().width_mm)} x {len(c().height_mm)}
                    </li>
                  )}
                </For>
              </ul>
              <p class="mt-2 text-base-content/70">
                Plus {resolved().transoms.length} transom(s) and {resolved().mullions.length} mullion(s).
              </p>
            </div>
          </Card>
        </div>
      </div>
    </form>
  );
}
