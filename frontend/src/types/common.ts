export type ID = string;

export interface Timestamps {
  created_at: string;
  updated_at: string;
}

/** Display/input unit. All values are stored in mm. */
export type Unit = "mm" | "cm" | "in" | "ft";

/** Payload for create calls: server-owned fields are omitted. */
export type NewRecord<T> = Omit<T, "id" | "created_at" | "updated_at">;
