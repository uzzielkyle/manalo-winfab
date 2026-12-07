import type { FrameAccessory, FrameCut, FrameType, FrameTypeDetail, NewRecord } from "../types";
import { ApiError, delay, findOr404, newId, nowIso, read, write } from "./http";

export type FrameTypeInput = NewRecord<FrameType> & {
  cuts: Omit<FrameCut, "id" | "frame_type_id" | "sort_order">[];
  accessories: Omit<FrameAccessory, "id" | "frame_type_id">[];
};

function detail(frame: FrameType): FrameTypeDetail {
  return {
    ...frame,
    cuts: read("frame_cuts")
      .filter((c) => c.frame_type_id === frame.id)
      .sort((a, b) => a.sort_order - b.sort_order),
    accessories: read("frame_accessories").filter((a) => a.frame_type_id === frame.id),
  };
}

function saveChildren(frameId: string, input: FrameTypeInput) {
  write("frame_cuts", [
    ...read("frame_cuts").filter((c) => c.frame_type_id !== frameId),
    ...input.cuts.map((c, i) => ({ ...c, id: newId("fc"), frame_type_id: frameId, sort_order: i })),
  ]);
  write("frame_accessories", [
    ...read("frame_accessories").filter((a) => a.frame_type_id !== frameId),
    ...input.accessories.map((a) => ({ ...a, id: newId("fa"), frame_type_id: frameId })),
  ]);
}

function frameRow(input: FrameTypeInput): NewRecord<FrameType> {
  const { cuts: _c, accessories: _a, ...row } = input;
  return row;
}

/** Future: /api/frame-types (cuts and accessories nested in the payload) */
export const framesApi = {
  async list(): Promise<FrameTypeDetail[]> {
    await delay();
    return read("frame_types").map(detail);
  },
  async get(id: string): Promise<FrameTypeDetail> {
    await delay();
    return detail(findOr404(read("frame_types"), id, "Frame type"));
  },
  async create(input: FrameTypeInput): Promise<FrameTypeDetail> {
    await delay();
    const ts = nowIso();
    const frame: FrameType = { ...frameRow(input), id: newId("f"), created_at: ts, updated_at: ts };
    write("frame_types", [...read("frame_types"), frame]);
    saveChildren(frame.id, input);
    return detail(frame);
  },
  async update(id: string, input: FrameTypeInput): Promise<FrameTypeDetail> {
    await delay();
    const all = read("frame_types");
    const current = findOr404(all, id, "Frame type");
    const frame: FrameType = { ...current, ...frameRow(input), id, updated_at: nowIso() };
    write("frame_types", all.map((f) => (f.id === id ? frame : f)));
    saveChildren(id, input);
    return detail(frame);
  },
  async remove(id: string): Promise<void> {
    await delay();
    findOr404(read("frame_types"), id, "Frame type");
    const inUse =
      read("project_windows").some((w) => w.frame_type_id === id) ||
      read("layouts").some((l) => l.rows.some((r) => r.cells.some((c) => c.frame_type_id === id)));
    if (inUse) throw new ApiError(409, "This frame type is used by a project or layout.");
    write("frame_types", read("frame_types").filter((f) => f.id !== id));
    write("frame_cuts", read("frame_cuts").filter((c) => c.frame_type_id !== id));
    write("frame_accessories", read("frame_accessories").filter((a) => a.frame_type_id !== id));
  },
};
