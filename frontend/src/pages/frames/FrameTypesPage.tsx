import { createMemo, For, onFlush, refresh, Show } from "solid-js";
import { framesApi } from "../../api/frames";
import type { FrameTypeDetail } from "../../types";
import { PageHeader, SampleBadge } from "../../components/ui/Bits";
import { confirmAction, toast } from "../../components/ui/Feedback";
import Icon from "../../components/ui/Icon";
import { Async, EmptyState } from "../../components/ui/States";
import WindowDrawing from "../../components/drawings/WindowDrawing";
import RequireAdmin from "../../components/shell/RequireAdmin";
import { errorMessage } from "../../lib/format";

export default function FrameTypesPage() {
  return (
    <RequireAdmin>
      <FrameTypes />
    </RequireAdmin>
  );
}

const STYLE_LABEL = { fixed: "Fixed", sliding: "Sliding", casement: "Casement", awning: "Awning" } as const;

function FrameTypes() {
  const frames = createMemo(() => framesApi.list());

  const remove = async (f: FrameTypeDetail) => {
    if (!(await confirmAction({ title: "Delete frame type?", message: `${f.name} and its parts list will be removed.` }))) return;
    try {
      await framesApi.remove(f.id);
      onFlush(() => toast("Frame type deleted"));
      refresh(frames);
    } catch (err) {
      toast(errorMessage(err), "error");
    }
  };

  return (
    <>
      <PageHeader
        title="Frame types"
        badge={<SampleBadge />}
        subtitle="Parts, deductions, glass rule and accessories per frame type."
        actions={
          <a href="/frame-types/new" class="btn btn-primary">
            <Icon name="plus" /> New frame type
          </a>
        }
      />
      <Async label="Loading frame types...">
        <Show when={frames().length > 0} fallback={<EmptyState title="No frame types yet" action={<a href="/frame-types/new" class="btn btn-primary">New frame type</a>} />}>
          <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <For each={frames()} keyed={(f) => f.id}>
              {(f) => (
                <div class="card border border-base-300 bg-base-100">
                  <div class="card-body flex-row items-center gap-4 p-5">
                    <div class="w-24 shrink-0 text-base-content">
                      <WindowDrawing window={{ width_mm: 1200, height_mm: 1000, frame_type_id: f().id, layout_id: null }} frames={frames()} layouts={[]} />
                    </div>
                    <div class="min-w-0 flex-1">
                      <a href={`/frame-types/${f().id}`} class="link link-hover text-lg font-semibold">
                        {f().name}
                      </a>
                      <p class="text-sm text-base-content/70">
                        {STYLE_LABEL[f().opening_style]}
                        {f().opening_style === "sliding" ? `, ${f().panels} panels` : ""} · {f().cuts.length} parts · {f().accessories.length} accessories
                      </p>
                      <div class="mt-3 flex gap-2">
                        <a href={`/frame-types/${f().id}`} class="btn btn-sm btn-outline">
                          <Icon name="edit" class="h-4 w-4" /> Edit
                        </a>
                        <button type="button" class="btn btn-sm btn-ghost text-error" onClick={() => remove(f())}>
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
