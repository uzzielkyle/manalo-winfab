import { createMemo, createSignal, For, onFlush, refresh, Show } from "solid-js";
import { materialsApi } from "../../api/materials";
import { settingsApi } from "../../api/settings";
import type { AppSettings, Material, MaterialKind } from "../../types";
import { Card, Field, PageHeader, SampleBadge } from "../../components/ui/Bits";
import { confirmAction, toast } from "../../components/ui/Feedback";
import Icon from "../../components/ui/Icon";
import Modal from "../../components/ui/Modal";
import { Async, EmptyState } from "../../components/ui/States";
import UnitInput from "../../components/ui/UnitInput";
import RequireAdmin from "../../components/shell/RequireAdmin";
import { errorMessage, len, money } from "../../lib/format";
import MaterialForm, { emptyMaterial, type MaterialDraft } from "./MaterialForm";

const TABS: { kind: MaterialKind | "shop"; label: string }[] = [
  { kind: "profile", label: "Profiles" },
  { kind: "glass", label: "Glass" },
  { kind: "accessory", label: "Accessories" },
  { kind: "shop", label: "Cutting settings" },
];

export default function MaterialsPage() {
  return (
    <RequireAdmin>
      <Materials />
    </RequireAdmin>
  );
}

function Materials() {
  const data = createMemo(() => Promise.all([materialsApi.list(), settingsApi.get()]));
  const [tab, setTab] = createSignal<MaterialKind | "shop">("profile");
  const [editing, setEditing] = createSignal<{ id: string | null; draft: MaterialDraft } | null>(null);
  const [busy, setBusy] = createSignal(false);

  const rows = () => data()[0].filter((m) => m.kind === tab());

  const save = async (draft: MaterialDraft) => {
    const current = editing();
    if (!current) return;
    setBusy(true);
    try {
      // Edited values are the client's own, so they are no longer sample values.
      const data_ = { ...draft, is_sample: false };
      if (current.id) await materialsApi.update(current.id, data_);
      else await materialsApi.create(data_);
      onFlush(() => {
        setEditing(null);
        toast("Material saved");
      });
      refresh(data);
    } catch (err) {
      toast(errorMessage(err), "error");
    } finally {
      setBusy(false);
    }
  };

  const remove = async (m: Material) => {
    if (!(await confirmAction({ title: "Delete material?", message: `${m.code} ${m.name} will be removed.` }))) return;
    try {
      await materialsApi.remove(m.id);
      onFlush(() => toast("Material deleted"));
      refresh(data);
    } catch (err) {
      toast(errorMessage(err), "error");
    }
  };

  const openNew = () => {
    const kind = tab();
    if (kind !== "shop") setEditing({ id: null, draft: emptyMaterial(kind, data()[1].default_bar_length_mm) });
  };
  const openEdit = (m: Material) => {
    const { id, created_at: _c, updated_at: _u, ...draft } = m;
    setEditing({ id, draft });
  };

  return (
    <>
      <PageHeader title="Materials" badge={<SampleBadge />} subtitle="Profiles, glass and accessories with prices. Values come from the client." />
      <div role="tablist" class="tabs tabs-box mb-4 w-fit flex-wrap">
        <For each={TABS}>
          {(t) => (
            <button type="button" role="tab" class={["tab h-12 px-5", { "tab-active": tab() === t.kind }]} onClick={() => setTab(t.kind)}>
              {t.label}
            </button>
          )}
        </For>
      </div>
      <Async label="Loading materials...">
        <Show when={tab() !== "shop"} fallback={<CuttingSettings settings={data()[1]} onSaved={() => refresh(data)} />}>
          <div class="mb-4 flex justify-end">
            <button type="button" class="btn btn-primary" onClick={openNew}>
              <Icon name="plus" /> Add {TABS.find((t) => t.kind === tab())?.label.toLowerCase().replace(/s$/, "").replace("accessorie", "accessory")}
            </button>
          </div>
          <Show when={rows().length > 0} fallback={<EmptyState title="Nothing here yet" message="Add the first item for this category." />}>
            <div class="overflow-x-auto border border-base-300 bg-base-100">
              <table class="table table-lg">
                <thead>
                  <tr>
                    <th>Code</th>
                    <th>Name</th>
                    <Show when={tab() === "profile"}>
                      <th>Bar length</th>
                    </Show>
                    <Show when={tab() === "glass"}>
                      <th>Thickness</th>
                      <th>Sheet size</th>
                    </Show>
                    <th class="text-right">Price</th>
                    <th class="w-0" />
                  </tr>
                </thead>
                <tbody>
                  <For each={rows()} keyed={(m) => m.id}>
                    {(m) => (
                      <tr class="hover:bg-base-200">
                        <td class="font-mono">{m().code}</td>
                        <td>
                          {m().name}
                          <Show when={m().is_sample}>
                            <span class="badge badge-warning badge-soft badge-sm ml-2">sample</span>
                          </Show>
                        </td>
                        <Show when={tab() === "profile"}>
                          <td>{len(m().bar_length_mm ?? 0)}</td>
                        </Show>
                        <Show when={tab() === "glass"}>
                          <td>{m().thickness_mm} mm</td>
                          <td>
                            {len(m().sheet_width_mm ?? 0)} x {len(m().sheet_height_mm ?? 0)}
                          </td>
                        </Show>
                        <td class="text-right whitespace-nowrap">
                          {money(m().price)} <span class="text-sm text-base-content/60">/ {m().price_unit}</span>
                        </td>
                        <td>
                          <div class="flex justify-end gap-1">
                            <button type="button" class="btn btn-ghost btn-square" aria-label={`Edit ${m().name}`} onClick={() => openEdit(m())}>
                              <Icon name="edit" />
                            </button>
                            <button type="button" class="btn btn-ghost btn-square text-error" aria-label={`Delete ${m().name}`} onClick={() => remove(m())}>
                              <Icon name="trash" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    )}
                  </For>
                </tbody>
              </table>
            </div>
          </Show>
        </Show>
      </Async>
      <Modal open={editing() !== null} title={editing()?.id ? "Edit material" : "New material"} onClose={() => setEditing(null)}>
        <Show when={editing()}>{(e) => <MaterialForm initial={e().draft} busy={busy()} onSubmit={save} onCancel={() => setEditing(null)} />}</Show>
      </Modal>
    </>
  );
}

function CuttingSettings(props: { settings: AppSettings; onSaved: () => void }) {
  const [form, setForm] = createSignal(() => ({ blade: props.settings.blade_thickness_mm, bar: props.settings.default_bar_length_mm }));
  const [busy, setBusy] = createSignal(false);
  const save = async () => {
    setBusy(true);
    try {
      await settingsApi.update({ blade_thickness_mm: form().blade, default_bar_length_mm: form().bar });
      onFlush(() => toast("Cutting settings saved"));
      props.onSaved();
    } catch (err) {
      toast(errorMessage(err), "error");
    } finally {
      setBusy(false);
    }
  };
  return (
    <Card title="Cutting settings">
      <div class="grid max-w-2xl gap-4 sm:grid-cols-2">
        <Field label="Blade thickness (kerf)" hint="Used by the bar cutting plan for every cut.">
          <UnitInput label="Blade thickness" value={form().blade} onChange={(mm) => setForm((f) => ({ ...f, blade: mm }))} />
        </Field>
        <Field label="Default stock bar length" hint="Pre-filled when adding a new profile.">
          <UnitInput label="Default stock bar length" value={form().bar} min={1} onChange={(mm) => setForm((f) => ({ ...f, bar: mm }))} />
        </Field>
      </div>
      <div>
        <button type="button" class="btn btn-primary" disabled={busy()} onClick={save}>
          {busy() ? <span class="loading loading-spinner" /> : "Save settings"}
        </button>
      </div>
    </Card>
  );
}
