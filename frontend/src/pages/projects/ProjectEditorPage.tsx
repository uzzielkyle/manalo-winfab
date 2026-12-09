import { createMemo, createSignal, For, onFlush, Show } from "solid-js";
import { useNavigate, useParams } from "@solidjs/router";
import { loadCatalog } from "../../api/catalog";
import { customersApi } from "../../api/customers";
import { nextQuoteNumber, projectsApi } from "../../api/projects";
import { PROJECT_STATUSES, type Catalog, type Customer, type ProjectDetail, type ProjectStatus } from "../../types";
import { Card, Field, PageHeader, StatusBadge } from "../../components/ui/Bits";
import { confirmAction, toast } from "../../components/ui/Feedback";
import Icon from "../../components/ui/Icon";
import { Async } from "../../components/ui/States";
import JobItems from "../../components/amber/JobItems";
import AmberPricingFields from "../../components/amber/AmberPricingFields";
import ResultsTabs from "../../components/results/ResultsTabs";
import { errorMessage, today } from "../../lib/format";
import type { ProjectInput } from "../../api/projects";

interface EditorData {
  catalog: Catalog;
  customers: Customer[];
  project: ProjectDetail | null;
}

export default function ProjectEditorPage() {
  const params = useParams();
  const data = createMemo(async (): Promise<EditorData> => {
    const id = params.id;
    const [catalog, customers, project] = await Promise.all([loadCatalog(), customersApi.list(), id ? projectsApi.get(id) : Promise.resolve(null)]);
    return { catalog, customers, project };
  });
  return (
    <Async label="Loading project...">
      <Editor data={data()} />
    </Async>
  );
}

function toInput(d: EditorData): ProjectInput {
  const p = d.project;
  if (p) {
    const { id: _id, created_at: _c, updated_at: _u, windows, ...row } = p;
    return { ...row, windows: windows.map(({ project_id: _p, sort_order: _s, ...w }) => w) };
  }
  return {
    customer_id: null,
    name: "",
    date: today(),
    status: "draft",
    notes: "",
    quote_number: nextQuoteNumber(),
    labor_amount: 0,
    markup_pct: 20,
    discount_amount: 0,
    windows: [],
  };
}

function Editor(props: { data: EditorData }) {
  const navigate = useNavigate();
  const [form, setForm] = createSignal(() => toInput(props.data));
  const [busy, setBusy] = createSignal(false);
  const isNew = () => props.data.project === null;
  const set = <K extends keyof ProjectInput>(key: K, value: ProjectInput[K]) => setForm((f) => ({ ...f, [key]: value }));
  const customer = () => props.data.customers.find((c) => c.id === form().customer_id) ?? null;

  const save = async (e: SubmitEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const project = props.data.project;
      if (project) {
        await projectsApi.update(project.id, form());
        onFlush(() => toast("Project saved"));
      } else {
        const created = await projectsApi.create(form());
        onFlush(() => toast("Project created"));
        navigate(`/projects/${created.id}`, { replace: true });
      }
    } catch (err) {
      toast(errorMessage(err), "error");
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    const project = props.data.project;
    if (!project) return;
    const ok = await confirmAction({ title: "Delete project?", message: `${project.name} and its windows will be removed. This cannot be undone.` });
    if (!ok) return;
    try {
      await projectsApi.remove(project.id);
      onFlush(() => toast("Project deleted"));
      navigate("/projects", { replace: true });
    } catch (err) {
      toast(errorMessage(err), "error");
    }
  };

  return (
    <>
      <form onSubmit={save} class="no-print space-y-6">
        <PageHeader
          title={isNew() ? "New project" : form().name || "Project"}
          badge={<StatusBadge status={form().status} />}
          subtitle={
            <>
              <a href="/projects" class="link link-hover">Projects</a> · {form().quote_number}
            </>
          }
          actions={
            <>
              <Show when={!isNew()}>
                <a href={`/projects/${props.data.project?.id}/print`} class="btn btn-outline" target="_blank" title="Opens in a new tab. Save first to print your latest changes.">
                  <Icon name="print" /> Print quotation
                </a>
                <button type="button" class="btn btn-ghost text-error" onClick={remove}>
                  <Icon name="trash" /> Delete
                </button>
              </Show>
              <button type="submit" class="btn btn-primary" disabled={busy()}>
                {busy() ? <span class="loading loading-spinner" /> : isNew() ? "Create project" : "Save"}
              </button>
            </>
          }
        />

        <Card title="Project details">
          <div class="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <Field label="Customer (optional)">
              <select class="select w-full" value={form().customer_id ?? ""} onChange={(e) => set("customer_id", e.currentTarget.value || null)}>
                <option value="" selected={!customer()}>No customer</option>
                <For each={props.data.customers}>{(c) => <option value={c.id} selected={c.id === form().customer_id}>{c.name}</option>}</For>
              </select>
            </Field>
            <Field label="Project name">
              <input class="input w-full" required value={form().name} onInput={(e) => set("name", e.currentTarget.value)} placeholder="e.g. Santos residence windows" />
            </Field>
            <Field label="Date">
              <input class="input w-full" type="date" required value={form().date} onChange={(e) => set("date", e.currentTarget.value)} />
            </Field>
            <Field label="Status">
              <select class="select w-full" value={form().status} onChange={(e) => set("status", e.currentTarget.value as ProjectStatus)}>
                <For each={PROJECT_STATUSES}>{(s) => <option value={s.value}>{s.label}</option>}</For>
              </select>
            </Field>
            <Field label="Notes" class="md:col-span-2 xl:col-span-4">
              <textarea class="textarea w-full" rows="2" value={form().notes} onInput={(e) => set("notes", e.currentTarget.value)} />
            </Field>
          </div>
        </Card>

        <Card title="Items">
          <JobItems windows={form().windows} catalog={props.data.catalog} settings={form().amber_settings}
            onChange={(windows) => set("windows", windows)} />
        </Card>

        <Card title="Quotation pricing">
          <PricingFields
            labor={form().labor_amount}
            markup={form().markup_pct}
            discount={form().discount_amount}
            onChange={(p) => setForm((f) => ({ ...f, ...p }))}
            hasFabrication={form().windows.some((window) => window.amber)}
            hasCustom={form().windows.some((window) => !window.amber)}
          />
          <div class="mt-4"><AmberPricingFields pricing={form()} onChange={(patch) => setForm((f) => ({ ...f, ...patch }))} /></div>
        </Card>
      </form>

      <div class="mt-6">
        <ResultsTabs
          windows={form().windows}
          catalog={props.data.catalog}
          pricing={form()}
          quote={{ project: form(), customer: customer() }}
          printHref={props.data.project ? `/projects/${props.data.project.id}/print` : undefined}
        />
      </div>
    </>
  );
}

export function PricingFields(props: {
  labor: number;
  markup: number;
  discount: number;
  hasFabrication?: boolean;
  hasCustom?: boolean;
  onChange: (p: { labor_amount?: number; markup_pct?: number; discount_amount?: number }) => void;
}) {
  const num = (v: string) => Math.max(0, Number(v) || 0);
  return (
    <div class="grid gap-4 sm:grid-cols-3">
      <Show when={!props.hasFabrication || props.hasCustom}>
        <Field label={props.hasFabrication ? "Custom window labor (PHP)" : "Labor (PHP)"}>
          <input class="input w-full" type="number" min="0" step="0.01" value={props.labor} onChange={(e) => props.onChange({ labor_amount: num(e.currentTarget.value) })} />
        </Field>
        <Field label={props.hasFabrication ? "Custom window markup (%)" : "Markup (%)"}>
          <input class="input w-full" type="number" min="0" step="0.1" value={props.markup} onChange={(e) => props.onChange({ markup_pct: num(e.currentTarget.value) })} />
        </Field>
      </Show>
      <Field label="Discount (PHP)">
        <input class="input w-full" type="number" min="0" step="0.01" value={props.discount} onChange={(e) => props.onChange({ discount_amount: num(e.currentTarget.value) })} />
      </Field>
    </div>
  );
}
