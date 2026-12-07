import type { JSX } from "@solidjs/web";
import { Errored, Loading } from "solid-js";
import { errorMessage } from "../../lib/format";

export function LoadingBlock(props: { label?: string }) {
  return (
    <div class="flex items-center justify-center gap-3 p-10 text-base-content/70" role="status">
      <span class="loading loading-spinner loading-md" />
      <span>{props.label ?? "Loading..."}</span>
    </div>
  );
}

export function ErrorState(props: { error: unknown; onRetry?: () => void }) {
  return (
    <div role="alert" class="alert alert-error alert-soft flex flex-wrap items-center justify-between gap-3 p-5">
      <div>
        <p class="font-semibold">Something went wrong</p>
        <p class="text-sm">{errorMessage(props.error)}</p>
      </div>
      {props.onRetry && (
        <button type="button" class="btn btn-outline" onClick={() => props.onRetry?.()}>
          Try again
        </button>
      )}
    </div>
  );
}

export function EmptyState(props: { title: string; message?: string; action?: JSX.Element }) {
  return (
    <div class="flex flex-col items-center gap-3 border border-dashed border-base-300 p-10 text-center">
      <p class="text-lg font-semibold">{props.title}</p>
      {props.message && <p class="max-w-md text-base-content/70">{props.message}</p>}
      {props.action}
    </div>
  );
}

/** Loading + error boundary for async reads underneath. */
export function Async(props: { children: JSX.Element; label?: string }) {
  return (
    <Errored fallback={(err, reset) => <ErrorState error={err()} onRetry={reset} />}>
      <Loading fallback={<LoadingBlock label={props.label} />}>{props.children}</Loading>
    </Errored>
  );
}
