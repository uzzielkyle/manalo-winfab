import type { JSX } from "@solidjs/web";
import { createEffect, Show } from "solid-js";

export default function Modal(props: { open: boolean; title: string; onClose: () => void; children: JSX.Element; actions?: JSX.Element; wide?: boolean }) {
  let dialog: HTMLDialogElement | undefined;
  createEffect(
    () => props.open,
    (open) => {
      if (!dialog) return;
      if (open && !dialog.open) dialog.showModal();
      if (!open && dialog.open) dialog.close();
    },
  );
  return (
    <dialog ref={(el) => (dialog = el)} class="modal modal-bottom sm:modal-middle" onClose={() => props.onClose()}>
      <div class={["modal-box p-6", props.wide ? "sm:max-w-3xl" : "sm:max-w-lg"]}>
        <h3 class="mb-4 text-lg font-semibold">{props.title}</h3>
        <Show when={props.open}>{props.children}</Show>
        {props.actions && <div class="modal-action">{props.actions}</div>}
      </div>
      <form method="dialog" class="modal-backdrop">
        <button type="submit">close</button>
      </form>
    </dialog>
  );
}
