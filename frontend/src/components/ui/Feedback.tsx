import { createSignal, For, Show } from "solid-js";
import Modal from "./Modal";

/* Confirm dialog: one host, called imperatively. */
interface ConfirmRequest {
  title: string;
  message: string;
  confirmLabel?: string;
  danger?: boolean;
  resolve: (ok: boolean) => void;
}

const [request, setRequest] = createSignal<ConfirmRequest | null>(null);

export function confirmAction(opts: Omit<ConfirmRequest, "resolve">): Promise<boolean> {
  return new Promise((resolve) => setRequest({ ...opts, resolve }));
}

export function ConfirmHost() {
  const close = (ok: boolean) => {
    request()?.resolve(ok);
    setRequest(null);
  };
  return (
    <Modal
      open={request() !== null}
      title={request()?.title ?? ""}
      onClose={() => close(false)}
      actions={
        <>
          <button type="button" class="btn btn-ghost" onClick={() => close(false)}>
            Cancel
          </button>
          <button type="button" class={["btn", request()?.danger === false ? "btn-primary" : "btn-error"]} onClick={() => close(true)}>
            {request()?.confirmLabel ?? "Delete"}
          </button>
        </>
      }
    >
      <p>{request()?.message}</p>
    </Modal>
  );
}

/* Toasts */
interface Toast {
  id: number;
  kind: "success" | "error" | "info";
  text: string;
}

const [toasts, setToasts] = createSignal<Toast[]>([]);
let nextId = 1;

export function toast(text: string, kind: Toast["kind"] = "success") {
  const id = nextId++;
  setToasts((t) => [...t, { id, kind, text }]);
  setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3500);
}

export function ToastHost() {
  return (
    <Show when={toasts().length > 0}>
      <div class="toast toast-top toast-center top-16 z-[70] no-print">
        <For each={toasts()}>
          {(t) => (
            <div role="status" class={["alert", { "alert-success": t.kind === "success", "alert-error": t.kind === "error", "alert-info": t.kind === "info" }]}>
              <span>{t.text}</span>
            </div>
          )}
        </For>
      </div>
    </Show>
  );
}
