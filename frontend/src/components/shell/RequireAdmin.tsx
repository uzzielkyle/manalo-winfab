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
          message="Materials, frame types and layouts are managed by the Admin. Switch to Admin in the header to view this screen (demo)."
          action={<a href="/" class="btn btn-primary">Back to dashboard</a>}
        />
      }
    >
      {props.children}
    </Show>
  );
}
