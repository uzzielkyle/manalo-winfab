import type { Role, Session, User } from "../types";
import { DEMO_ACCOUNTS } from "../mock/seed";
import { ApiError, delay, read } from "./http";

const SESSION_KEY = "winfab:session";

interface StoredSession {
  user_id: string;
  role: Role;
}

function load(): Session | null {
  const raw = localStorage.getItem(SESSION_KEY);
  if (!raw) return null;
  const stored = JSON.parse(raw) as StoredSession;
  const user = read("users").find((u) => u.id === stored.user_id);
  return user ? { user, role: stored.role } : null;
}

function store(user: User, role: Role): Session {
  localStorage.setItem(SESSION_KEY, JSON.stringify({ user_id: user.id, role } satisfies StoredSession));
  return { user, role };
}

/** Mock login. Future: POST /api/auth/login */
export async function login(username: string, password: string): Promise<Session> {
  await delay();
  const account = DEMO_ACCOUNTS.find((a) => a.username === username.trim().toLowerCase() && a.password === password);
  const user = account && read("users").find((u) => u.username === account.username);
  if (!user) throw new ApiError(401, "Wrong username or password");
  return store(user, user.role);
}

export async function logout(): Promise<void> {
  localStorage.removeItem(SESSION_KEY);
}

/** Current session, read synchronously at startup. Future: GET /api/auth/me */
export function currentSession(): Session | null {
  return load();
}

/** Demo only: flip the active role without logging out. */
export function switchRole(role: Role): Session | null {
  const s = load();
  return s ? store(s.user, role) : null;
}
