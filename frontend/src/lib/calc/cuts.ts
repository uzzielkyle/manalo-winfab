import type { AccessoryLine, CutPiece, FrameCut, FrameTypeDetail, GlassPiece } from "../../types";

/** The opening being calculated: a whole window, or one cell of a layout. */
export interface Opening {
  window_id: string;
  window_label: string;
  width_mm: number;
  height_mm: number;
  quantity: number;
}

/** Cut length = dimension / divisor - deduction, rounded to 1 mm. */
export function cutLength(cut: Pick<FrameCut, "based_on" | "divisor" | "deduction_mm">, width: number, height: number): number {
  const dim = cut.based_on === "width" ? width : height;
  const divisor = cut.divisor > 0 ? cut.divisor : 1;
  return Math.round(dim / divisor - cut.deduction_mm);
}

export function frameCuts(frame: FrameTypeDetail, o: Opening): CutPiece[] {
  return frame.cuts.map((cut) => ({
    window_id: o.window_id,
    window_label: o.window_label,
    part: cut.label,
    profile_id: cut.profile_id,
    length_mm: cutLength(cut, o.width_mm, o.height_mm),
    qty: cut.quantity * o.quantity,
  }));
}

/** Glass per panel: W / divisor - width deduction, H - height deduction. */
export function frameGlass(frame: FrameTypeDetail, o: Opening): GlassPiece {
  const divisor = frame.glass_width_divisor > 0 ? frame.glass_width_divisor : 1;
  return {
    window_id: o.window_id,
    window_label: o.window_label,
    glass_material_id: frame.glass_material_id,
    width_mm: Math.round(o.width_mm / divisor - frame.glass_width_deduction_mm),
    height_mm: Math.round(o.height_mm - frame.glass_height_deduction_mm),
    qty: Math.max(1, frame.panels) * o.quantity,
  };
}

export function frameAccessories(frame: FrameTypeDetail, o: Opening): AccessoryLine[] {
  return frame.accessories.map((a) => ({
    window_id: o.window_id,
    window_label: o.window_label,
    accessory_id: a.accessory_id,
    qty: a.quantity * o.quantity,
  }));
}
