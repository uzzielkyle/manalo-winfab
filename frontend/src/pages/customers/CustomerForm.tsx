import { createSignal } from "solid-js";
import type { Customer, NewRecord } from "../../types";
import { Field } from "../../components/ui/Bits";

export type CustomerDraft = NewRecord<Customer>;

export const emptyCustomer = (): CustomerDraft => ({ name: "", phone: "", email: "", address: "", notes: "" });

export default function CustomerForm(props: { initial: CustomerDraft; busy: boolean; onSubmit: (c: CustomerDraft) => void; onCancel: () => void }) {
  const [form, setForm] = createSignal(() => ({ ...props.initial }));
  const set = (key: keyof CustomerDraft, value: string) => setForm((f) => ({ ...f, [key]: value }));

  return (
    <form
      class="grid gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        props.onSubmit(form());
      }}
    >
      <Field label="Name">
        <input class="input w-full" required value={form().name} onInput={(e) => set("name", e.currentTarget.value)} />
      </Field>
      <div class="grid gap-4 sm:grid-cols-2">
        <Field label="Phone">
          <input class="input w-full" type="tel" value={form().phone} onInput={(e) => set("phone", e.currentTarget.value)} />
        </Field>
        <Field label="Email">
          <input class="input w-full" type="email" value={form().email} onInput={(e) => set("email", e.currentTarget.value)} />
        </Field>
      </div>
      <Field label="Address">
        <input class="input w-full" value={form().address} onInput={(e) => set("address", e.currentTarget.value)} />
      </Field>
      <Field label="Notes">
        <textarea class="textarea w-full" rows="3" value={form().notes} onInput={(e) => set("notes", e.currentTarget.value)} />
      </Field>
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
