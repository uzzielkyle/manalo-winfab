import type { JSX } from "@solidjs/web";
import { Loading, Show } from "solid-js";
import { useLocation, useNavigate } from "@solidjs/router";
import { prefs } from "../../stores/prefs";
import { session } from "../../stores/session";
import { ConfirmHost, ToastHost } from "../ui/Feedback";
import { LoadingBlock } from "../ui/States";
import BottomTabs from "./BottomTabs";
import HeaderBar from "./HeaderBar";
import Sidebar from "./Sidebar";
import Watermark from "./Watermark";

function RedirectToLogin() {
  const navigate = useNavigate();
  navigate("/login", { replace: true });
  return null;
}

/** Root layout: bare pages (login, print) or the full app shell. */
export default function AppShell(props: { children?: JSX.Element }) {
  const location = useLocation();
  const bare = () => location.pathname === "/login" || location.pathname.endsWith("/print");

  return (
    <>
      <Show when={!bare()} fallback={<Loading fallback={<LoadingBlock />}>{props.children}</Loading>}>
        <Show when={session()} fallback={<RedirectToLogin />}>
          <div class="min-h-screen bg-base-200">
            <HeaderBar />
            <div class="flex">
              <Show when={prefs().nav_mode === "sidebar"}>
                <Sidebar />
              </Show>
              <main class="min-w-0 flex-1 px-4 pt-6 pb-28 sm:px-6 lg:px-8 lg:pb-16">
                <div class="mx-auto max-w-7xl">
                  <Loading fallback={<LoadingBlock />}>{props.children}</Loading>
                </div>
              </main>
            </div>
            <BottomTabs />
          </div>
        </Show>
      </Show>
      <Watermark />
      <ConfirmHost />
      <ToastHost />
    </>
  );
}
