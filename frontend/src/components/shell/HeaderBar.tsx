import { For, Show } from "solid-js";
import { useNavigate } from "@solidjs/router";
import { isAdmin, logout, session, switchRole } from "../../stores/session";
import { prefs, toggleTheme } from "../../stores/prefs";
import Icon from "../ui/Icon";
import { visibleGroups } from "./nav";

export function ThemeToggle() {
  return (
    <button
      type="button"
      class="btn btn-ghost btn-square"
      aria-label="Toggle light or dark theme"
      title="Toggle theme"
      onClick={toggleTheme}
    >
      <Icon name={prefs().theme === "winfab" ? "moon" : "sun"} />
    </button>
  );
}

export function RoleSwitcher() {
  return (
    <div class="join" title="Demo only: switch role without logging out">
      <button
        type="button"
        class={["btn join-item btn-sm sm:btn-md", isAdmin() ? "btn-primary" : "btn-ghost border-base-300"]}
        aria-pressed={isAdmin() ? "true" : "false"}
        onClick={() => switchRole("admin")}
      >
        Admin
      </button>
      <button
        type="button"
        class={["btn join-item btn-sm sm:btn-md", !isAdmin() ? "btn-primary" : "btn-ghost border-base-300"]}
        aria-pressed={isAdmin() ? "false" : "true"}
        onClick={() => switchRole("staff")}
      >
        Staff
      </button>
    </div>
  );
}

export default function HeaderBar() {
  const navigate = useNavigate();
  const onLogout = async () => {
    await logout();
    navigate("/login", { replace: true });
  };
  const topbar = () => prefs().nav_mode === "topbar";

  return (
    <header class="app-bar no-print sticky top-0 z-30 border-b">
      <div class="flex h-16 items-center gap-3 px-3 sm:px-5">
        <a href="/" class="flex items-center gap-3">
          <img src="/logo.png" alt="" class="h-10 w-10 object-contain" />
          <span class={["hidden text-lg font-semibold whitespace-nowrap", topbar() ? "xl:inline" : "sm:inline"]}>Manalo WinFab System</span>
        </a>
        <Show when={topbar()}>
          <nav class="ml-2 hidden min-w-0 flex-1 items-center gap-1 lg:flex" aria-label="Main">
            <For each={visibleGroups(isAdmin())}>
              {(g) =>
                !g.admin ? (
                  <For each={g.items}>
                    {(item) => (
                      <a href={item.href} class="nav-link btn btn-ghost shrink-0 px-3 font-medium">
                        {item.label}
                      </a>
                    )}
                  </For>
                ) : (
                  <div class="dropdown dropdown-hover shrink-0">
                    <button type="button" tabindex="0" class="btn btn-ghost px-3 font-medium">
                      {g.label}
                      <Icon name="down" class="h-4 w-4" />
                    </button>
                    <ul tabindex="0" class="menu dropdown-content z-40 w-52 border border-base-300 bg-base-100 p-2 shadow">
                      <For each={g.items}>
                        {(item) => (
                          <li>
                            <a href={item.href} class="nav-link gap-3">
                              <Icon name={item.icon} />
                              {item.label}
                            </a>
                          </li>
                        )}
                      </For>
                    </ul>
                  </div>
                )
              }
            </For>
          </nav>
        </Show>
        <div class={["flex items-center gap-2", topbar() ? "ml-auto lg:ml-0" : "ml-auto"]}>
          <RoleSwitcher />
          <ThemeToggle />
          <div class="dropdown dropdown-end">
            <button type="button" tabindex="0" class="btn btn-ghost px-2 sm:px-3" aria-label="Account menu">
              <span class="hidden max-w-32 truncate md:inline">{session()?.user.full_name}</span>
              <span class="badge badge-neutral badge-sm uppercase">{session()?.role}</span>
            </button>
            <ul tabindex="0" class="menu dropdown-content text-base-content z-40 mt-2 w-56 border border-base-300 bg-base-100 p-2 shadow">
              <li class="menu-title">Signed in as {session()?.user.username}</li>
              <li>
                <a href="/settings">
                  <Icon name="settings" /> Settings
                </a>
              </li>
              <li>
                <button type="button" onClick={onLogout}>
                  <Icon name="logout" /> Log out
                </button>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </header>
  );
}
