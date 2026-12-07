import { createSignal, For } from "solid-js";
import { isAdmin } from "../../stores/session";
import Icon from "../ui/Icon";
import Modal from "../ui/Modal";
import { NAV } from "./nav";

export default function BottomTabs() {
  const [more, setMore] = createSignal(false);
  const extra = () => NAV.filter((n) => !n.tab && (!n.admin || isAdmin()));
  return (
    <>
      <nav class="no-print fixed inset-x-0 bottom-0 z-30 grid h-16 grid-cols-5 border-t border-base-300 bg-base-100 lg:hidden" aria-label="Main">
        <For each={NAV.filter((n) => n.tab)}>
          {(item) => (
            <a href={item.href} class="bottom-tab flex flex-col items-center justify-center gap-0.5 text-xs">
              <Icon name={item.icon} class="h-6 w-6" />
              {item.label}
            </a>
          )}
        </For>
        <button type="button" class="flex flex-col items-center justify-center gap-0.5 text-xs" onClick={() => setMore(true)}>
          <Icon name="more" class="h-6 w-6" />
          More
        </button>
      </nav>
      <Modal open={more()} title="More" onClose={() => setMore(false)}>
        <ul class="menu w-full gap-1 p-0 text-base">
          <For each={extra()}>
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
      </Modal>
    </>
  );
}
