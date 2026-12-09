import { createHash } from "node:crypto";

export const referenceDoor = {
  id: "door", tag: "DR-A1", designId: "D900-DRA1", w: "48", h: "48", unit: "in", qty: 1,
  color: "White", glassId: "G-1", panelCfg: "S|S", lockType: "A900-05", rollerType: "A900-09", screen: "without",
};

export function templateCases(design, api) {
  const options = api.optionsFor(design);
  const choices = (valid, list) => valid ? ["", ...list(design).map((choice) => choice.v)] : [""];
  const fields = {
    panelCfg: choices(options.cfg, api.panelCfgs),
    lockType: choices(options.lock, api.lockTypes),
    rollerType: choices(options.roller, api.rollerTypes),
    hingeType: choices(options.hinge, api.hingeTypes),
    bracket: choices(options.bracket, api.bracketTypes),
    screen: options.screen ? ["without", "with"] : ["without"],
    panelType: api.isSlider(design) ? ["plain", "french"] : ["plain"],
  };
  const baseline = {
    id: "sample", tag: design.code, designId: design.id, color: "White", glassId: "G-1",
    unit: "mm", w: 1800, h: 2000, qty: 1, frenchCols: 4, frenchRows: 5,
    sh: design.transom && design.transom !== "both" ? 1450 : "",
    frameType: design.series === "TUBULAR" ? "PTUBULA-01" : "",
  };
  let configs = [{}];
  for (const [key, values] of Object.entries(fields)) {
    configs = configs.flatMap((config) => values.map((value) => ({ ...config, [key]: value })));
  }
  const rows = configs.map((config) => ({ ...baseline, ...config }));
  rows.push({ ...baseline, unit: "in", w: "73 3/8", h: "80 1/2", qty: 3, sh: baseline.sh ? "51 1/4" : "",
    color: "Wood Finish", glassId: "G-20", h1: "16 1/8", h2: "10", h3: "7", h4: "6", h5: "5", h6: "4", h7: "3", h8: "2",
    w1: "14 3/8", production: 12.5, markup: 0, contingency: 7 });
  if (options.rowHeights) rows.push({ ...baseline, h1: "500", h3: "300" });
  if (design.transom === "both") rows.push({ ...baseline, h1: "900", h2: "250" }, { ...baseline, h2: "300" });
  if (design.series === "TUBULAR") {
    for (const { v: frameType } of api.frameTypes()) {
      for (const cornerConnection of ["overlap", "miter"]) rows.push({ ...baseline, frameType, cornerConnection });
    }
  }
  return rows;
}

export function tubularCase(designs) {
  const window = designs.find((d) => d.series === "YC-38" && d.family === "Awning" && !d.transom);
  const screen = designs.find((d) => d.series === "SCREEN");
  const leaves = {
    left: { leaf: true, id: "left", kind: "glass", sobcOnly: true },
    upper: { leaf: true, id: "upper", kind: "sections", designId: window.id, glassId: "G-3", hingeType: "AYC38-H13",
      frameScreen: "with", frameScreenDesignId: screen.id, frameScreenHingeType: "ASCREEN-H09" },
    lower: { leaf: true, id: "lower", kind: "glass", noBottomFrame: true },
  };
  return {
    ...referenceDoor, id: "tube", tag: "TB-1", designId: "DTUBULAR-1", frameType: "PTUBULA-03",
    w: "92 3/4", h: "64 1/2", qty: 2, cornerConnection: "miter", panelTree: {
      leaf: false, id: "split", split: "v", frac: .34, a: leaves.left,
      b: { leaf: false, id: "split-2", split: "h", frac: .61, a: leaves.upper, b: leaves.lower },
    },
  };
}

export function snapshot(estimate, settings, nestGlass, guillotineSequence) {
  const maps = [...estimate.glassSets, ...estimate.meshSets].map(({ material, pieces }) => {
    const hard = /hard/i.test(material.name);
    const mesh = material.category !== "glass";
    const w = mesh ? (hard ? settings.hardSheetW : settings.meshSheetW) : settings.glassSheetW;
    const h = mesh ? (hard ? settings.hardSheetH : settings.meshSheetH) : settings.glassSheetH;
    return nestGlass(pieces, w, h).map((sheet) => ({ ...sheet, cuts: guillotineSequence(sheet.placed, w, h) }));
  });
  return { estimate, maps };
}

export function fingerprint(value) {
  return createHash("sha256").update(JSON.stringify(value, (_key, data) =>
    data && typeof data === "object" && !Array.isArray(data)
      ? Object.fromEntries(Object.keys(data).sort().map((key) => [key, data[key]]))
      : data)).digest("hex");
}
