import { createSignal } from "solid-js";
import * as auth from "../api/auth";
import type { Role, Session } from "../types";

const [session, setSession] = createSignal<Session | null>(auth.currentSession());

export { session };

export const isAdmin = () => session()?.role === "admin";

export async function login(username: string, password: string) {
  setSession(await auth.login(username, password));
}

export async function logout() {
  await auth.logout();
  setSession(null);
}

export function switchRole(role: Role) {
  setSession(auth.switchRole(role));
}
