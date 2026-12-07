import { For } from "solid-js";
import { isAdmin } from "../../stores/session";
import Icon from "../ui/Icon";
import { NAV } from "./nav";

export default function Sidebar() {
  return (
    <aside class="no-print sticky top-16 hidden h-[calc(100vh-4rem)] w-64 shrink-0 overflow-y-auto border-r border-base-300 bg-base-100 lg:block">
      <nav aria-label="Main">
        <ul class="menu w-full gap-1 p-3 text-base">
          <For each={NAV.filter((n) => !n.admin || isAdmin())}>
            {(item) => (
              <li>
                <a href={item.href} class="nav-link gap-3 py-3">
                  <Icon name={item.icon} />
                  {item.label}
                </a>
              </li>
            )}
          </For>
        </ul>
        {!isAdmin() && <p class="px-6 py-2 text-xs text-base-content/60">Staff view: admin screens are hidden.</p>}
      </nav>
    </aside>
  );
}
