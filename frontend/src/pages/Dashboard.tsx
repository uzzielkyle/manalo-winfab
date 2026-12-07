import { createMemo, For, Show } from "solid-js";
import { loadCatalog } from "../api/catalog";
import { customersApi } from "../api/customers";
import { projectsApi } from "../api/projects";
import { PROJECT_STATUSES } from "../types";
import { Card, PageHeader, StatusBadge } from "../components/ui/Bits";
import Icon from "../components/ui/Icon";
import { Async, EmptyState } from "../components/ui/States";
import { calculateJob } from "../lib/calc";
import { date, money } from "../lib/format";
import { session } from "../stores/session";

const RECENT = 5;

export default function Dashboard() {
  const data = createMemo(async () => {
    const [projects, customers, catalog] = await Promise.all([projectsApi.listDetailed(), customersApi.list(), loadCatalog()]);
    const names = new Map(customers.map((c) => [c.id, c.name]));
    const recent = [...projects]
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, RECENT)
      .map((p) => ({ ...p, customer: names.get(p.customer_id) ?? "Unknown", total: calculateJob(p.windows, catalog, p).totals.total }));
    return { projects, customers, recent };
  });

  const byStatus = () => PROJECT_STATUSES.map((s) => ({ ...s, count: data().projects.filter((p) => p.status === s.value).length }));
  const recentValue = () => data().recent.reduce((s, p) => s + p.total, 0);

  return (
    <>
      <PageHeader title="Dashboard" subtitle={`Welcome, ${session()?.user.full_name ?? ""}`} />

      <div class="mb-6 flex flex-wrap gap-3">
        <a href="/projects/new" class="btn btn-primary btn-lg">
          <Icon name="plus" /> New project
        </a>
        <a href="/customers" class="btn btn-outline btn-lg">
          <Icon name="customers" /> New customer
        </a>
        <a href="/calculator" class="btn btn-outline btn-lg">
          <Icon name="calculator" /> Open calculator
        </a>
      </div>

      <Async label="Loading dashboard...">
        <div class="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <Card title="Projects by status" class="md:col-span-2">
            <div class="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <For each={byStatus()}>
                {(s) => (
                  <div class="border border-base-300 p-3">
                    <p class="text-2xl font-semibold">{s.count}</p>
                    <p class="text-sm text-base-content/70">{s.label}</p>
                  </div>
                )}
              </For>
            </div>
          </Card>
          <Card title="Customers">
            <p class="text-4xl font-semibold">{data().customers.length}</p>
            <a href="/customers" class="link link-primary">View customers</a>
          </Card>
          <Card title="Recent quotations">
            <p class="text-3xl font-semibold">{money(recentValue())}</p>
            <p class="text-sm text-base-content/70">Total of the latest {Math.min(RECENT, data().recent.length)} project(s)</p>
          </Card>
        </div>

        <div class="mt-4 grid gap-4 xl:grid-cols-3">
          <Card title="Recent projects" class="xl:col-span-2" actions={<a href="/projects" class="link link-primary">All projects</a>}>
            <Show when={data().recent.length > 0} fallback={<EmptyState title="No projects yet" action={<a href="/projects/new" class="btn btn-primary">New project</a>} />}>
              <ul class="divide-y divide-base-300">
                <For each={data().recent} keyed={(p) => p.id}>
                  {(p) => (
                    <li>
                      <a href={`/projects/${p().id}`} class="flex flex-wrap items-center justify-between gap-3 py-4 hover:bg-base-200 sm:px-2">
                        <div>
                          <p class="font-medium">{p().name}</p>
                          <p class="text-sm text-base-content/60">
                            {p().customer} · {date(p().date)} · {p().quote_number}
                          </p>
                        </div>
                        <div class="flex items-center gap-3">
                          <span class="font-semibold">{money(p().total)}</span>
                          <StatusBadge status={p().status} />
                        </div>
                      </a>
                    </li>
                  )}
                </For>
              </ul>
            </Show>
          </Card>

          <Card
            title={
              <span class="flex items-center gap-2">
                <Icon name="box" /> Inventory
              </span>
            }
            actions={<span class="badge badge-accent badge-soft">Phase 2 preview</span>}
            class="border-dashed"
          >
            <p class="text-sm text-base-content/70">Inventory is outside the current scope. Sample numbers only.</p>
            <div class="grid grid-cols-2 gap-3">
              <div class="border border-base-300 p-3">
                <p class="text-2xl font-semibold">128</p>
                <p class="text-sm text-base-content/70">Profile bars in stock</p>
              </div>
              <div class="border border-base-300 p-3">
                <p class="text-2xl font-semibold">42</p>
                <p class="text-sm text-base-content/70">Glass sheets</p>
              </div>
              <div class="border border-base-300 p-3">
                <p class="text-2xl font-semibold text-warning">3</p>
                <p class="text-sm text-base-content/70">Low stock items</p>
              </div>
              <div class="border border-base-300 p-3">
                <p class="text-2xl font-semibold">{money(186500)}</p>
                <p class="text-sm text-base-content/70">Stock value</p>
              </div>
            </div>
          </Card>
        </div>
      </Async>
    </>
  );
}
