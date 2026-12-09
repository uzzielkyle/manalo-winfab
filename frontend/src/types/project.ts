import type { JobWindow, Pricing } from "./calc";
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
export interface Project extends Timestamps, Pricing {
  id: ID;
  customer_id: ID | null;
  name: string;
  /** ISO date (yyyy-mm-dd). */
  date: string;
  status: ProjectStatus;
  notes: string;
  quote_number: string;
}

/** Table: project_windows. One of amber, frame_type_id or layout_id identifies the design. */
export interface ProjectWindow extends JobWindow {
  project_id: ID;
  sort_order: number;
}

/** API shape: a project with its windows. */
export interface ProjectDetail extends Project {
  windows: ProjectWindow[];
}

export type WindowInput = Omit<ProjectWindow, "project_id" | "sort_order">;
