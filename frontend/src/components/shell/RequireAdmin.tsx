import type { JSX } from "@solidjs/web";
import { Show } from "solid-js";
import { isAdmin } from "../../stores/session";
import { EmptyState } from "../ui/States";

export default function RequireAdmin(props: { children: JSX.Element }) {
  return (
    <Show
      when={isAdmin()}
      fallback={
        <EmptyState
          title="Admin only"
          message="Only the Admin can open this screen."
          action={<a href="/" class="btn btn-primary">Back to dashboard</a>}
        />
      }
    >
      {props.children}
    </Show>
  );
}
