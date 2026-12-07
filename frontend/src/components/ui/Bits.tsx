import type { JSX } from "@solidjs/web";
import type { ProjectStatus } from "../../types";
import { PROJECT_STATUSES } from "../../types";

/** A small (?) that shows help text on hover or focus. */
export function Help(props: { text: string }) {
  return (
    <span class="tooltip tooltip-bottom font-normal normal-case" data-tip={props.text}>
      <span
        tabindex="0"
        role="img"
        aria-label={props.text}
        class="inline-flex size-4 cursor-help items-center justify-center rounded-full border border-current text-[10px] font-semibold leading-none opacity-60"
      >
        ?
      </span>
    </span>
  );
}

export function PageHeader(props: { title: string; subtitle?: JSX.Element; actions?: JSX.Element; badge?: JSX.Element; help?: string }) {
  return (
    <div class="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 class="flex flex-wrap items-center gap-3 text-2xl font-semibold">
          {props.title}
          {props.help && <Help text={props.help} />}
          {props.badge}
        </h1>
        {props.subtitle && <p class="mt-1 text-base-content/70">{props.subtitle}</p>}
      </div>
      {props.actions && <div class="flex flex-wrap gap-2">{props.actions}</div>}
    </div>
  );
}

const statusClass: Record<ProjectStatus, string> = {
  draft: "badge-ghost",
  quoted: "badge-info",
  approved: "badge-primary",
  in_production: "badge-warning",
  completed: "badge-success",
  cancelled: "badge-error",
};

export function StatusBadge(props: { status: ProjectStatus }) {
  return (
    <span class={["badge badge-soft", statusClass[props.status]]}>
      {PROJECT_STATUSES.find((s) => s.value === props.status)?.label ?? props.status}
    </span>
  );
}

export function Card(props: { title?: JSX.Element; actions?: JSX.Element; help?: string; children: JSX.Element; class?: string }) {
  return (
    <section class={["card border border-base-300 bg-base-100", props.class]}>
      <div class="card-body gap-4 p-5 sm:p-6">
        {(props.title || props.actions) && (
          <div class="flex flex-wrap items-center justify-between gap-3">
            {props.title && (
              <h2 class="card-title text-lg">
                {props.title}
                {props.help && <Help text={props.help} />}
              </h2>
            )}
            {props.actions}
          </div>
        )}
        {props.children}
      </div>
    </section>
  );
}

export function Field(props: { label: string; hint?: string; children: JSX.Element; class?: string }) {
  return (
    <label class={["flex flex-col gap-1.5", props.class]}>
      <span class="flex items-center gap-1.5 text-sm font-medium">
        {props.label}
        {props.hint && <Help text={props.hint} />}
      </span>
      {props.children}
    </label>
  );
}
