import type { NewRecord, Project, ProjectDetail, WindowInput } from "../types";
import { crud, delay, findOr404, newId, read, write } from "./http";

const base = crud("projects", "pr", "Project");

export type ProjectInput = NewRecord<Project> & { windows: WindowInput[] };

function windowsOf(projectId: string) {
  return read("project_windows")
    .filter((w) => w.project_id === projectId)
    .sort((a, b) => a.sort_order - b.sort_order);
}

function saveWindows(projectId: string, windows: WindowInput[]) {
  write("project_windows", [
    ...read("project_windows").filter((w) => w.project_id !== projectId),
    ...windows.map((w, i) => ({ ...w, id: w.id.startsWith("tmp-") ? newId("w") : w.id, project_id: projectId, sort_order: i })),
  ]);
}

function splitInput(input: ProjectInput): [NewRecord<Project>, WindowInput[]] {
  const { windows, ...row } = input;
  return [row, windows];
}

export function nextQuoteNumber(): string {
  const year = new Date().getFullYear();
  const n = read("projects").length + 1;
  return `Q-${year}-${String(n).padStart(4, "0")}`;
}

/** Future: /api/projects (windows nested in the payload) */
export const projectsApi = {
  list: base.list,
  /** Projects with their windows. Future: GET /api/projects?include=windows */
  async listDetailed(): Promise<ProjectDetail[]> {
    await delay();
    return read("projects").map((p) => ({ ...p, windows: windowsOf(p.id) }));
  },
  async get(id: string): Promise<ProjectDetail> {
    await delay();
    const project = findOr404(read("projects"), id, "Project");
    return { ...project, windows: windowsOf(id) };
  },
  async create(input: ProjectInput): Promise<ProjectDetail> {
    const [row, windows] = splitInput(input);
    const project = await base.create(row);
    saveWindows(project.id, windows);
    return { ...project, windows: windowsOf(project.id) };
  },
  async update(id: string, input: ProjectInput): Promise<ProjectDetail> {
    const [row, windows] = splitInput(input);
    const project = await base.update(id, row);
    saveWindows(id, windows);
    return { ...project, windows: windowsOf(id) };
  },
  async remove(id: string): Promise<void> {
    await base.remove(id);
    write("project_windows", read("project_windows").filter((w) => w.project_id !== id));
  },
};
