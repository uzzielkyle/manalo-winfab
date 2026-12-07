import { ApiError, crud, delay, read } from "./http";

const base = crud("layouts", "l", "Layout");

/** Future: /api/layouts */
export const layoutsApi = {
  ...base,
  async remove(id: string): Promise<void> {
    if (read("project_windows").some((w) => w.layout_id === id)) {
      await delay();
      throw new ApiError(409, "This layout is used by a project.");
    }
    return base.remove(id);
  },
};
