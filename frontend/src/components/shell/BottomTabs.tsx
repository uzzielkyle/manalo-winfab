import { createSignal, For, Show } from "solid-js";
import { isAdmin } from "../../stores/session";
import Icon from "../ui/Icon";
import Modal from "../ui/Modal";
import { NAV_GROUPS, visibleGroups } from "./nav";

/** Mobile: Workspace items as tabs; other groups under "More". */
export default function BottomTabs() {
  const [more, setMore] = createSignal(false);
  const main = NAV_GROUPS[0]!.items;
  const extra = () => visibleGroups(isAdmin()).slice(1);
  return (
    <>
      <nav class={["app-bar no-print fixed inset-x-0 bottom-0 z-30 grid h-16 border-t lg:hidden", extra().length > 0 ? "grid-cols-5" : "grid-cols-4"]} aria-label="Main">
        <For each={main}>
          {(item) => (
            <a href={item.href} class="bottom-tab flex flex-col items-center justify-center gap-0.5 text-xs">
              <Icon name={item.icon} class="h-6 w-6" />
              {item.label}
            </a>
          )}
        </For>
        <Show when={extra().length > 0}>
          <button type="button" class="flex flex-col items-center justify-center gap-0.5 text-xs" onClick={() => setMore(true)}>
            <Icon name="more" class="h-6 w-6" />
            More
          </button>
        </Show>
      </nav>
      <Modal open={more()} title="More" onClose={() => setMore(false)}>
        <For each={extra()}>
          {(g) => (
            <ul class="menu w-full gap-1 p-0 text-base">
              <li class="menu-title text-xs uppercase">{g.label}</li>
              <For each={g.items}>
                {(item) => (
                  <li>
                    <a href={item.href} class="nav-link gap-3 py-3" onClick={() => setMore(false)}>
                      <Icon name={item.icon} />
                      {item.label}
                    </a>
                  </li>
                )}
              </For>
            </ul>
          )}
        </For>
      </Modal>
    </>
  );
}
