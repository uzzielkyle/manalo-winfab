import { createMemo, createSignal, For, onFlush, refresh, Show } from "solid-js";
import { customersApi } from "../../api/customers";
import type { Customer } from "../../types";
import { PageHeader } from "../../components/ui/Bits";
import { confirmAction, toast } from "../../components/ui/Feedback";
import Icon from "../../components/ui/Icon";
import Modal from "../../components/ui/Modal";
import { Async, EmptyState } from "../../components/ui/States";
import { errorMessage } from "../../lib/format";
import CustomerForm, { emptyCustomer, type CustomerDraft } from "./CustomerForm";

export default function CustomersPage() {
  const customers = createMemo(() => customersApi.list());
  const [query, setQuery] = createSignal("");
  const [editing, setEditing] = createSignal<{ id: string | null; draft: CustomerDraft } | null>(null);
  const [busy, setBusy] = createSignal(false);

  const filtered = createMemo(() => {
    const q = query().trim().toLowerCase();
    const list = [...customers()].sort((a, b) => a.name.localeCompare(b.name));
    if (!q) return list;
    return list.filter((c) => [c.name, c.phone, c.email, c.address].some((v) => v.toLowerCase().includes(q)));
  });

  const openNew = () => setEditing({ id: null, draft: emptyCustomer() });
  const openEdit = (c: Customer) => setEditing({ id: c.id, draft: { name: c.name, phone: c.phone, email: c.email, address: c.address, notes: c.notes } });

  const save = async (draft: CustomerDraft) => {
    const current = editing();
    if (!current) return;
    setBusy(true);
    try {
      if (current.id) await customersApi.update(current.id, draft);
      else await customersApi.create(draft);
      onFlush(() => {
        setEditing(null);
        toast(current.id ? "Customer updated" : "Customer added");
      });
      refresh(customers);
    } catch (err) {
      toast(errorMessage(err), "error");
    } finally {
      setBusy(false);
    }
  };

  const remove = async (c: Customer) => {
    const ok = await confirmAction({ title: "Delete customer?", message: `${c.name} will be removed. This cannot be undone.` });
    if (!ok) return;
    try {
      await customersApi.remove(c.id);
      onFlush(() => toast("Customer deleted"));
      refresh(customers);
    } catch (err) {
      toast(errorMessage(err), "error");
    }
  };

  return (
    <>
      <PageHeader
        title="Customers"
        actions={
          <button type="button" class="btn btn-primary" onClick={openNew}>
            <Icon name="plus" /> New customer
          </button>
        }
      />
      <label class="input mb-4 w-full sm:max-w-md">
        <Icon name="search" class="h-5 w-5 opacity-60" />
        <input type="search" placeholder="Search name, phone, email, address" onInput={(e) => setQuery(e.currentTarget.value)} />
      </label>
      <Async label="Loading customers...">
        <Show
          when={filtered().length > 0}
          fallback={
            <EmptyState
              title={query() ? "No matching customers" : "No customers yet"}
              message={query() ? "Try a different search." : "Add your first customer to start a project."}
              action={!query() && <button type="button" class="btn btn-primary" onClick={openNew}>New customer</button>}
            />
          }
        >
          <div class="overflow-x-auto border border-base-300 bg-base-100">
            <table class="table table-lg">
              <thead>
                <tr>
                  <th>Name</th>
                  <th class="hidden md:table-cell">Phone</th>
                  <th class="hidden lg:table-cell">Email</th>
                  <th class="hidden md:table-cell">Address</th>
                  <th class="w-0" />
                </tr>
              </thead>
              <tbody>
                <For each={filtered()} keyed={(c) => c.id}>
                  {(item) => (
                    <tr class="hover:bg-base-200">
                      <td>
                        <div class="font-medium">{item().name}</div>
                        <div class="text-sm text-base-content/60 md:hidden">{item().phone}</div>
                      </td>
                      <td class="hidden md:table-cell">{item().phone}</td>
                      <td class="hidden lg:table-cell">{item().email}</td>
                      <td class="hidden md:table-cell">{item().address}</td>
                      <td>
                        <div class="flex justify-end gap-1">
                          <button type="button" class="btn btn-ghost btn-square" aria-label={`Edit ${item().name}`} onClick={() => openEdit(item())}>
                            <Icon name="edit" />
                          </button>
                          <button type="button" class="btn btn-ghost btn-square text-error" aria-label={`Delete ${item().name}`} onClick={() => remove(item())}>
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
      </Async>
      <Modal open={editing() !== null} title={editing()?.id ? "Edit customer" : "New customer"} onClose={() => setEditing(null)}>
        <CustomerForm initial={editing()?.draft ?? emptyCustomer()} busy={busy()} onSubmit={save} onCancel={() => setEditing(null)} />
      </Modal>
    </>
  );
}
