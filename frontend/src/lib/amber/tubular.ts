// Ported from the authorized AmberGold calculator.
import type { TubularLeaf, TubularNode, TubularSplit, AmberItem } from "./types.ts";

interface TubularLayout {
  leaves: { node: TubularLeaf; x: number; y: number; w: number; h: number }[];
  dividers: { node: TubularSplit; orient: "v" | "h"; x: number; y: number; w: number; h: number; len: number; boxX: number; boxY: number; boxW: number; boxH: number; aLen: number }[];
  splits: { node: TubularSplit; bx: number; by: number; bw: number; bh: number }[];
}
export var TUBULAR_THICKNESS: Record<string, number> = { "PTUBULA-01": 25, "PTUBULA-02": 25, "PTUBULA-03": 25, "PTUBULA-04": 45, "PTUBULA-05": 45, "PTUBULA-08": 45 };

export function newTubularLeaf(id: string): TubularLeaf {
  return {
    leaf: true, id: id, kind: "glass", series: "", family: "", designId: "",
    cfgN: "", lockType: "", rollerType: "", hingeType: "", bracket: "", screen: "without", sh: "",
    panelType: "", frenchCols: 2, frenchRows: 3,
    h1: "", h2: "", h3: "", h4: "", h5: "", h6: "", h7: "", h8: "", w1: "",
    frameScreen: "without", frameScreenFamily: "", frameScreenDesignId: "", frameScreenHingeType: ""
  };
}

export function tubularRootTree(it?: AmberItem): TubularNode {
  if (it && it.panelTree) return it.panelTree;
  return {
    leaf: true, id: "root", kind: (it && it.panelKind) || "glass",
    series: (it && it.panelSeries) || "", family: (it && it.panelFamily) || "", designId: (it && it.panelDesignId) || "",
    cfgN: (it && it.panelCfgN) || "", lockType: (it && it.panelLockType) || "", rollerType: (it && it.panelRollerType) || "",
    hingeType: (it && it.panelHingeType) || "", bracket: (it && it.panelBracket) || "", screen: (it && it.panelScreen) || "without",
    sh: (it && it.panelSh) || "", panelType: (it && it.panelPanelType) || "",
    frenchCols: (it && it.frenchCols) || 2, frenchRows: (it && it.frenchRows) || 3,
    h1: (it && it.panelH1) || "", h2: (it && it.panelH2) || "", h3: (it && it.panelH3) || "", h4: (it && it.panelH4) || "",
    h5: (it && it.panelH5) || "", h6: (it && it.panelH6) || "", h7: (it && it.panelH7) || "", h8: (it && it.panelH8) || "",
    w1: (it && it.panelW1) || "",
    frameScreen: (it && it.frameScreen) || "without", frameScreenFamily: (it && it.frameScreenFamily) || "",
    frameScreenDesignId: (it && it.frameScreenDesignId) || "", frameScreenHingeType: (it && it.frameScreenHingeType) || ""
  };
}

export function tubularLeafList(node: TubularNode | null, out: TubularLeaf[] = []): TubularLeaf[] {
  out = out || [];
  if (!node) return out;
  if (node.leaf) { out.push(node); return out; }
  tubularLeafList(node.a, out); tubularLeafList(node.b, out);
  return out;
}

function tdivNewId() { return "T" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }

export function splitTubularLeaf(root: TubularNode, id: string, orient: TubularSplit["split"], frac: number): TubularNode {
  function rec(node: TubularNode): TubularNode {
    if (!node) return node;
    if (node.leaf) {
      if (node.id !== id) return node;
      return { leaf: false, id: "S" + tdivNewId(), split: orient, frac: frac, a: newTubularLeaf(tdivNewId()), b: newTubularLeaf(tdivNewId()) };
    }
    return { ...node, a: rec(node.a), b: rec(node.b) };
  }
  return rec(root);
}

export function mergeTubularSplit(root: TubularNode, splitId: string): TubularNode {
  function rec(node: TubularNode): TubularNode {
    if (!node || node.leaf) return node;
    if (node.id === splitId) return newTubularLeaf(tdivNewId());
    return { ...node, a: rec(node.a), b: rec(node.b) };
  }
  return rec(root);
}

function tubularBottomExtend(node: TubularNode, thick: number): number {
  if (!node) return 0;
  if (node.leaf) return node.noBottomFrame ? thick : 0;
  if (node.split === "v") return Math.max(tubularBottomExtend(node.a, thick), tubularBottomExtend(node.b, thick));
  return tubularBottomExtend(node.b, thick);
}

export function tubularTreeLayout(node: TubularNode | null, bx: number, by: number, bw: number, bh: number, thick: number, out?: TubularLayout): TubularLayout {
  out = out || { leaves: [], dividers: [], splits: [] };
  if (!node || node.leaf) {
    var leafExt = (node && node.noBottomFrame) ? thick : 0;
    out.leaves.push({ node: node || newTubularLeaf("root"), x: bx, y: by, w: Math.max(0, bw), h: Math.max(0, bh + leafExt) });
    return out;
  }
  if (node.split === "v") {
    var aw = Math.max(0, bw * node.frac - thick / 2), bw2 = Math.max(0, bw * (1 - node.frac) - thick / 2);
    var dxv = bx + aw + thick / 2;
    var vExt = Math.max(tubularBottomExtend(node.a, thick), tubularBottomExtend(node.b, thick));
    out.dividers.push({ node: node, orient: "v", x: dxv - thick / 2, y: by, w: thick, h: bh + vExt, len: bh + vExt, boxX: bx, boxY: by, boxW: bw, boxH: bh, aLen: aw });
    out.splits.push({ node: node, bx: bx, by: by, bw: bw, bh: bh });
    tubularTreeLayout(node.a, bx, by, aw, bh, thick, out);
    tubularTreeLayout(node.b, dxv + thick / 2, by, bw2, bh, thick, out);
  } else {
    var ah = Math.max(0, bh * node.frac - thick / 2), bh2 = Math.max(0, bh * (1 - node.frac) - thick / 2);
    var dyh = by + ah + thick / 2;
    out.dividers.push({ node: node, orient: "h", x: bx, y: dyh - thick / 2, w: bw, h: thick, len: bw, boxX: bx, boxY: by, boxW: bw, boxH: bh, aLen: ah });
    out.splits.push({ node: node, bx: bx, by: by, bw: bw, bh: bh });
    tubularTreeLayout(node.a, bx, by, bw, ah, thick, out);
    tubularTreeLayout(node.b, bx, dyh + thick / 2, bw, bh2, thick, out);
  }
  return out;
}
