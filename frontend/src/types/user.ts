import type { ID, Timestamps } from "./common";

export type Role = "admin" | "staff";

/** Table: users */
export interface User extends Timestamps {
  id: ID;
  username: string;
  full_name: string;
  role: Role;
}

export interface Session {
  user: User;
  /** Demo only: role currently in effect (header role switcher). */
  role: Role;
}
