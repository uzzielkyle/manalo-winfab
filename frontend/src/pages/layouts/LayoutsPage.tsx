import { createMemo, For, onFlush, refresh, Show } from "solid-js";
import { framesApi } from "../../api/frames";
import { layoutsApi } from "../../api/layouts";
import type { Layout } from "../../types";
import { PageHeader, SampleBadge } from "../../components/ui/Bits";
import { confirmAction, toast } from "../../components/ui/Feedback";
import Icon from "../../components/ui/Icon";
import { Async, EmptyState } from "../../components/ui/States";
import WindowDrawing from "../../components/drawings/WindowDrawing";
import RequireAdmin from "../../components/shell/RequireAdmin";
import { errorMessage } from "../../lib/format";

export default function LayoutsPage() {
  return (
    <RequireAdmin>
      <Layouts />
    </RequireAdmin>
  );
}

function Layouts() {
  const data = createMemo(() => Promise.all([layoutsApi.list(), framesApi.list()]));

  const remove = async (l: Layout) => {
    if (!(await confirmAction({ title: "Delete layout?", message: `${l.name} will be removed.` }))) return;
    try {
      await layoutsApi.remove(l.id);
      onFlush(() => toast("Layout deleted"));
      refresh(data);
    } catch (err) {
      toast(errorMessage(err), "error");
    }
  };

  return (
    <>
      <PageHeader
        title="Combination layouts"
        badge={<SampleBadge />}
        subtitle="Split an opening into rows and columns, each cell with its own frame type."
        actions={
          <a href="/layouts/new" class="btn btn-primary">
            <Icon name="plus" /> New layout
          </a>
        }
      />
      <Async label="Loading layouts...">
        <Show when={data()[0].length > 0} fallback={<EmptyState title="No layouts yet" action={<a href="/layouts/new" class="btn btn-primary">New layout</a>} />}>
          <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <For each={data()[0]} keyed={(l) => l.id}>
              {(l) => (
                <div class="card border border-base-300 bg-base-100">
                  <div class="card-body flex-row items-center gap-4 p-5">
                    <div class="w-24 shrink-0">
                      <WindowDrawing window={{ width_mm: 1800, height_mm: 2100, frame_type_id: null, layout_id: l().id }} frames={data()[1]} layouts={data()[0]} />
                    </div>
                    <div class="min-w-0 flex-1">
                      <a href={`/layouts/${l().id}`} class="link link-hover text-lg font-semibold">
                        {l().name}
                      </a>
                      <p class="text-sm text-base-content/70">
                        {l().rows.length} row(s) · {l().rows.reduce((s, r) => s + r.cells.length, 0)} cell(s)
                      </p>
                      <div class="mt-3 flex gap-2">
                        <a href={`/layouts/${l().id}`} class="btn btn-sm btn-outline">
                          <Icon name="edit" class="h-4 w-4" /> Edit
                        </a>
                        <button type="button" class="btn btn-sm btn-ghost text-error" onClick={() => remove(l())}>
                          <Icon name="trash" class="h-4 w-4" /> Delete
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </For>
          </div>
        </Show>
      </Async>
    </>
  );
}
