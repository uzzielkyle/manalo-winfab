import { createSignal, For } from "solid-js";
import { useNavigate } from "@solidjs/router";
import { DEMO_ACCOUNTS } from "../mock/seed";
import { errorMessage } from "../lib/format";
import { login } from "../stores/session";
import { ThemeToggle } from "../components/shell/HeaderBar";

export default function Login() {
  const navigate = useNavigate();
  const [username, setUsername] = createSignal("");
  const [password, setPassword] = createSignal("");
  const [error, setError] = createSignal("");
  const [busy, setBusy] = createSignal(false);

  const submit = async (e: SubmitEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await login(username(), password());
      navigate("/", { replace: true });
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const fill = (u: string, p: string) => {
    setUsername(u);
    setPassword(p);
  };

  return (
    <div class="flex min-h-screen flex-col items-center justify-center gap-6 bg-base-200 p-4">
      <div class="absolute top-3 right-3">
        <ThemeToggle />
      </div>
      <div class="flex items-center gap-3">
        <img src="/logo.png" alt="Manalo logo" class="h-14 w-14 object-contain" />
        <div>
          <p class="text-2xl font-semibold">Manalo WinFab System</p>
          <p class="text-sm text-base-content/70">Manalo Glass And Aluminum Trading</p>
        </div>
      </div>
      <form onSubmit={submit} class="card w-full max-w-sm border border-base-300 bg-base-100">
        <div class="card-body gap-4 p-6">
          <h1 class="card-title text-xl">Sign in</h1>
          <label class="flex flex-col gap-1.5">
            <span class="text-sm font-medium">Username</span>
            <input class="input w-full" autocomplete="username" value={username()} onInput={(e) => setUsername(e.currentTarget.value)} required />
          </label>
          <label class="flex flex-col gap-1.5">
            <span class="text-sm font-medium">Password</span>
            <input class="input w-full" type="password" autocomplete="current-password" value={password()} onInput={(e) => setPassword(e.currentTarget.value)} required />
          </label>
          {error() && <p role="alert" class="text-sm text-error">{error()}</p>}
          <button type="submit" class="btn btn-primary btn-lg w-full" disabled={busy()}>
            {busy() ? <span class="loading loading-spinner" /> : "Sign in"}
          </button>
        </div>
      </form>
      <div class="w-full max-w-sm border border-dashed border-base-300 bg-base-100 p-4 text-sm">
        <p class="mb-2 font-semibold">Demo accounts (prototype only)</p>
        <ul class="space-y-2">
          <For each={DEMO_ACCOUNTS}>
            {(a) => (
              <li class="flex items-center justify-between gap-2">
                <span>
                  <span class="badge badge-neutral badge-sm mr-2 uppercase">{a.role}</span>
                  <code>{a.username}</code> / <code>{a.password}</code>
                </span>
                <button type="button" class="btn btn-sm btn-ghost" onClick={() => fill(a.username, a.password)}>
                  Use
                </button>
              </li>
            )}
          </For>
        </ul>
      </div>
    </div>
  );
}
