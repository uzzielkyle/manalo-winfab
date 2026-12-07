import { For } from "solid-js";
import { isAdmin } from "../../stores/session";
import Icon from "../ui/Icon";
import { visibleGroups } from "./nav";

export default function Sidebar() {
  return (
    <aside class="app-bar no-print sticky top-16 hidden h-[calc(100vh-4rem)] w-64 shrink-0 overflow-y-auto border-r lg:block">
      <nav aria-label="Main" class="p-3">
        <For each={visibleGroups(isAdmin())}>
          {(g) => (
            <ul class="menu w-full gap-1 p-0 pb-4 text-base">
              <li class="menu-title px-3 pt-2 text-xs tracking-wide uppercase">{g.label}</li>
              <For each={g.items}>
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
          )}
        </For>
        <ul class="menu w-full gap-1 border-t border-base-300 p-0 pt-4 text-base">
          <li>
            <a href="/settings" class="nav-link gap-3 py-3">
              <Icon name="settings" />
              Settings
            </a>
          </li>
        </ul>
        {!isAdmin() && <p class="px-3 py-2 text-xs opacity-70">Staff view: catalog screens are hidden.</p>}
      </nav>
    </aside>
  );
}
