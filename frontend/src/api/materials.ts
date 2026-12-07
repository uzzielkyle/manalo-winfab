import { ApiError, crud, delay, read } from "./http";

const base = crud("materials", "m", "Material");

/** Future: /api/materials */
export const materialsApi = {
  ...base,
  async remove(id: string): Promise<void> {
    const used =
      read("frame_cuts").some((c) => c.profile_id === id) ||
      read("frame_accessories").some((a) => a.accessory_id === id) ||
      read("frame_types").some((f) => f.glass_material_id === id) ||
      read("layouts").some((l) => l.mullion_profile_id === id || l.transom_profile_id === id);
    if (used) {
      await delay();
      throw new ApiError(409, "This material is used by a frame type or layout.");
    }
    return base.remove(id);
  },
};
