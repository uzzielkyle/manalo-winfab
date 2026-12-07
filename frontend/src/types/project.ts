import type { ID, Timestamps } from "./common";

export type ProjectStatus = "draft" | "quoted" | "approved" | "in_production" | "completed" | "cancelled";

export const PROJECT_STATUSES: { value: ProjectStatus; label: string }[] = [
  { value: "draft", label: "Draft" },
  { value: "quoted", label: "Quoted" },
  { value: "approved", label: "Approved" },
  { value: "in_production", label: "In production" },
  { value: "completed", label: "Completed" },
  { value: "cancelled", label: "Cancelled" },
];

/** Table: projects */
export interface Project extends Timestamps {
  id: ID;
  customer_id: ID;
  name: string;
  /** ISO date (yyyy-mm-dd). */
  date: string;
  status: ProjectStatus;
  notes: string;
  quote_number: string;
  labor_amount: number;
  markup_pct: number;
  discount_amount: number;
}

/** Table: project_windows. Exactly one of frame_type_id / layout_id is set. */
export interface ProjectWindow {
  id: ID;
  project_id: ID;
  label: string;
  frame_type_id: ID | null;
  layout_id: ID | null;
  width_mm: number;
  height_mm: number;
  quantity: number;
  sort_order: number;
}

/** API shape: a project with its windows. */
export interface ProjectDetail extends Project {
  windows: ProjectWindow[];
}

export type WindowInput = Omit<ProjectWindow, "project_id" | "sort_order">;
