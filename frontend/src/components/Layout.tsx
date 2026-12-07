import type { JSX } from "@solidjs/web";
import { paths } from "../router";

const nav = [
  { href: paths(), label: "Dashboard" },
  { href: paths.materials, label: "Materials" },
  { href: paths["frame-types"], label: "Frame Types" },
  { href: paths.customers, label: "Customers" },
  { href: paths.projects, label: "Projects" },
];

export default function Layout(props: { children?: JSX.Element }) {
  return (
    <div class="drawer lg:drawer-open">
      <input id="app-drawer" type="checkbox" class="drawer-toggle" />
      <div class="drawer-content flex min-h-screen flex-col bg-base-200">
        <header class="navbar sticky top-0 z-10 bg-primary text-primary-content shadow-sm">
          <div class="flex-none lg:hidden">
            <label for="app-drawer" aria-label="Open menu" class="btn btn-square btn-ghost">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" class="h-6 w-6 stroke-current">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </label>
          </div>
          <a href={paths()} class="flex flex-1 items-center gap-3 px-2">
            <img src="/logo.png" alt="Manalo logo" class="h-9 w-9 rounded-md bg-base-100" />
            <span class="text-lg font-semibold tracking-wide">Manalo WinFab</span>
          </a>
          <div class="flex-none">
            <a href={paths.login} class="btn btn-ghost btn-sm">Login</a>
          </div>
        </header>
        <main class="flex-1 p-4 lg:p-6">{props.children}</main>
      </div>
      <div class="drawer-side z-20">
        <label for="app-drawer" aria-label="Close menu" class="drawer-overlay" />
        <aside class="min-h-full w-64 border-r border-base-300 bg-base-100">
          <ul class="sidebar-nav menu w-full gap-1 p-4">
            {nav.map((item) => (
              <li>
                <a href={item.href}>{item.label}</a>
              </li>
            ))}
          </ul>
        </aside>
      </div>
    </div>
  );
}
