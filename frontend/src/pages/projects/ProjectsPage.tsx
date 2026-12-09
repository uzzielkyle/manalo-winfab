import { createMemo, createSignal, For, Show } from "solid-js";
import { customersApi } from "../../api/customers";
import { projectsApi } from "../../api/projects";
import { PROJECT_STATUSES, type ProjectStatus } from "../../types";
import { PageHeader, StatusBadge } from "../../components/ui/Bits";
import Icon from "../../components/ui/Icon";
import { Async, EmptyState } from "../../components/ui/States";
import { date } from "../../lib/format";

export default function ProjectsPage() {
  const data = createMemo(() => Promise.all([projectsApi.listDetailed(), customersApi.list()]));
  const [query, setQuery] = createSignal("");
  const [status, setStatus] = createSignal<ProjectStatus | "">("");

  const rows = createMemo(() => {
    const [projects, customers] = data();
    const names = new Map(customers.map((c) => [c.id, c.name]));
    const q = query().trim().toLowerCase();
    return projects
      .map((p) => ({ ...p, customer: (p.customer_id ? names.get(p.customer_id) : undefined) ?? "No customer" }))
      .filter((p) => !status() || p.status === status())
      .filter((p) => !q || [p.name, p.customer, p.quote_number].some((v) => v.toLowerCase().includes(q)))
      .sort((a, b) => b.date.localeCompare(a.date));
  });

  return (
    <>
      <PageHeader
        title="Projects"
        actions={
          <a href="/projects/new" class="btn btn-primary">
            <Icon name="plus" /> New project
          </a>
        }
      />
      <div class="mb-4 flex flex-col gap-3 sm:flex-row">
        <label class="input w-full sm:max-w-md">
          <Icon name="search" class="h-5 w-5 opacity-60" />
          <input type="search" placeholder="Search project, customer, quote no." onInput={(e) => setQuery(e.currentTarget.value)} />
        </label>
        <select class="select w-full sm:w-56" aria-label="Filter by status" onChange={(e) => setStatus(e.currentTarget.value as ProjectStatus | "")}>
          <option value="">All statuses</option>
          <For each={PROJECT_STATUSES}>{(s) => <option value={s.value}>{s.label}</option>}</For>
        </select>
      </div>
      <Async label="Loading projects...">
        <Show
          when={rows().length > 0}
          fallback={
            <EmptyState
              title={query() || status() ? "No matching projects" : "No projects yet"}
              message={query() || status() ? "Try a different search or status." : "Create a project to compute materials and a quotation."}
              action={<a href="/projects/new" class="btn btn-primary">New project</a>}
            />
          }
        >
          <div class="overflow-x-auto border border-base-300 bg-base-100">
            <table class="table table-lg">
              <thead>
                <tr>
                  <th>Project</th>
                  <th class="hidden md:table-cell">Customer</th>
                  <th class="hidden sm:table-cell">Date</th>
                  <th class="hidden lg:table-cell">Windows</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                <For each={rows()} keyed={(p) => p.id}>
                  {(p) => (
                    <tr class="hover:bg-base-200">
                      <td>
                        <a href={`/projects/${p().id}`} class="font-medium link link-hover">
                          {p().name}
                        </a>
                        <div class="text-sm text-base-content/60">
                          {p().quote_number}
                          <span class="md:hidden"> · {p().customer}</span>
                        </div>
                      </td>
                      <td class="hidden md:table-cell">{p().customer}</td>
                      <td class="hidden sm:table-cell">{date(p().date)}</td>
                      <td class="hidden lg:table-cell">{p().windows.reduce((s, w) => s + w.quantity, 0)}</td>
                      <td>
                        <StatusBadge status={p().status} />
                      </td>
                    </tr>
                  )}
                </For>
              </tbody>
            </table>
          </div>
        </Show>
      </Async>
    </>
  );
}
