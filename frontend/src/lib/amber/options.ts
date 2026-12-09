// Ported from the authorized AmberGold calculator.
import type { AmberDesign, AmberItem, AmberMaterial } from "./types.ts";
import { num } from "./numeric.ts";
import { TUBULAR_THICKNESS } from "./tubular.ts";
import { AMBER_MATERIALS } from "./materials.ts";
var YC38_LOCKS = ["AYC38-H08", "AYC38-H09", "AYC38-H10"];

var YC38_LOCKS_AWNING = ["AYC38-H08", "AYC38-H09"];

var YC38_HINGES = ["AYC38-H12", "AYC38-H13", "AYC38-H14", "AYC38-H15", "AYC38-H16"];

var YC38_BRACKETS = [{ v: "angular", t: "Angular Bracket" }, { v: "stake", t: "Corner Stake" }];

var YC50_BRACKETS = YC38_BRACKETS.concat([{ v: "special", t: "Special Bracket" }]);

export function bracketTypes(d?: AmberDesign) {
  return (d && d.series === "YC-50") ? YC50_BRACKETS : YC38_BRACKETS;
}

var TUBULAR_FRAME_TYPES = ["PTUBULA-01", "PTUBULA-02", "PTUBULA-03", "PTUBULA-04", "PTUBULA-05", "PTUBULA-08"];

export function frameTypes() {
  return TUBULAR_FRAME_TYPES.map(function (id) { return { v: id, t: serMat(id) + " (" + TUBULAR_THICKNESS[id] + "mm)" }; });
}

export var FIXED_WINDOW_LIKE_FAMILIES = ["Fixed Window", "Fix", "Glass Only", "Glass w/ SOBC"];

var PANEL_CFG_2 = [{ v: "S|S", t: "S \u01C0 S" }, { v: "F|S", t: "F \u01C0 S" }];

var PANEL_CFG_4 = [{ v: "S|S|S|S", t: "S \u01C0 S \u01C0 S \u01C0 S" }, { v: "F|S|S|F", t: "F \u01C0 S \u01C0 S \u01C0 F" }];

var LOCK_TYPES = [
  { v: "A798-CL908", t: "Center Lock 908" },
  { v: "A798-CL907", t: "Center Lock 907" },
  { v: "A798-FL12", t: "Flushlock #12" },
  { v: "A798-NFL", t: "New Flushlock" }
];

var ROLLER_TYPES = [
  { v: "A798-RORD", t: "Single Roller ORD" },
  { v: "A798-RBRG", t: "Single Roller w/ Bearing" },
  { v: "A798-RDHD", t: "Double Roller HD" },
  { v: "A798-RBSR", t: "Blue Single Roller" },
  { v: "A798-RBDR", t: "Blue Double Roller" }
];

export var SCREEN_OPTS = [{ v: "without", t: "w/o screen" }, { v: "with", t: "w/ screen" }];

var LOCKS_900 = ["A900-01", "A900-02", "A900-03", "A900-04", "A900-05", "A900-06", "A900-07", "A900-08"];

var LOCKS_900_DOOR = ["A900-01", "A900-05", "A900-07"];

var LOCKS_900_WINDOW = ["A900-01", "A900-02", "A900-06"];

export function doorFlushlockCompanions(panels: number, allSliding: boolean) {
  if (panels === 4) {
    return allSliding
      ? [{ id: "A900-03", qty: 1 }, { id: "A900-04", qty: 3 }, { id: "A900-02", qty: 2 }]
      : [{ id: "A900-03", qty: 1 }, { id: "A900-04", qty: 1 }];
  }
  return allSliding ? [{ id: "A900-03", qty: 1 }, { id: "A900-04", qty: 1 }] : null;
}

export var LOCKS_900_DOOR_SPECIAL_FLUSHLOCKS = ["A900-05", "A900-07"];

var ROLLERS_900 = ["A900-09", "A900-10", "A900-11"];

function serMat(id: string) {
  var f = AMBER_MATERIALS.find(function (m) { return m.id === id; });
  return f ? f.name : id;
}

export function hingeTypes(d?: AmberDesign) {
  // YC-50 shares YC-38's own hinge hardware - same physical products, same materials.
  if (d && d.series === "SCREEN") return ["ASCREEN-H09", "ASCREEN-H14"].map(function (id) { return { v: id, t: serMat(id) }; });
  if (d && d.series === "68") return ["A68-H08"].map(function (id) { return { v: id, t: serMat(id) }; });
  if (d && d.series === "ALCO") return ["AALCO-H13", "AALCO-H14"].map(function (id) { return { v: id, t: serMat(id) }; });
  if (d && d.series === "60" && (d.family === "Awning Window" || d.family === "Casement Window")) {
    return ["A60-H14", "A60-H15", "A60-H16"].map(function (id) { return { v: id, t: serMat(id) }; });
  }
  return YC38_HINGES.map(function (id) { return { v: id, t: serMat(id) }; });
}

export function lockTypes(d?: AmberDesign) {
  if (d && (d.series === "YC-50" || d.series === "YC-38")) return (d.opening === "A" ? YC38_LOCKS_AWNING : YC38_LOCKS).map(function (id) { return { v: id, t: serMat(id) }; });
  if (d && d.series === "900" && d.family === "Sliding Door") return LOCKS_900_DOOR.map(function (id) { return { v: id, t: serMat(id) }; });
  if (d && d.series === "900" && d.family === "Sliding Window") return LOCKS_900_WINDOW.map(function (id) { return { v: id, t: serMat(id) }; });
  if (d && d.series === "900") return LOCKS_900.map(function (id) { return { v: id, t: serMat(id) }; });
  if (d && d.series === "68") return ["A68-H09"].map(function (id) { return { v: id, t: serMat(id) }; });
  if (d && d.series === "60" && d.family === "Swing Door") return ["A60-H28"].map(function (id) { return { v: id, t: serMat(id) }; });
  if (d && d.series === "60" && (d.family === "Awning Window" || d.family === "Casement Window")) {
    return ["A60-H22", "A60-H21"].map(function (id) { return { v: id, t: serMat(id) }; });
  }
  // These four 868 window designs get their own full set of 7 lock choices -
  // every 868 window/door lock accessory this shop actually stocks - rather than
  // the single default the rest of the 868/130/60 sliding-window group still uses.
  if (d && VERIFIED_868_IDS.indexOf(d.id) !== -1) {
    return ["A868-07", "A868-02", "A868-03", "A868-04", "A868-05", "A868-12", "A868-13"]
      .map(function (id) { return { v: id, t: serMat(id) }; });
  }
  if (d && (d.series === "60" || d.series === "868" || d.series === "130") && d.family === "Sliding Window") {
    return (d.series === "868" ? ["A868-07"] : d.series === "130" ? ["A130-12", "A130-13"] : ["A60-H23"]).map(function (id) { return { v: id, t: serMat(id) }; });
  }
  if (d && (d.series === "868" || d.series === "130") && d.family === "Sliding Door") {
    return (d.series === "868" ? ["A868-02", "A868-03", "A868-04"] : ["A130-12", "A130-13"]).map(function (id) { return { v: id, t: serMat(id) }; });
  }
  if (d && d.series === "SD-TRAD") return ["ASDTRAD-H20", "ASDTRAD-H31"].map(function (id) { return { v: id, t: serMat(id) }; });
  if (d && d.series === "ALCO" && d.family === "Screen Door") return ["AALCO-H10", "AALCO-H11", "AALCO-H12"].map(function (id) { return { v: id, t: serMat(id) }; });
  if (d && d.series === "ALCO" && d.family === "Panel Door") return ["AALCO-H11", "AALCO-H12"].map(function (id) { return { v: id, t: serMat(id) }; });
  if (d && d.series === "ED") return ["AED-H13", "AED-H21", "AED-H22", "AED-H27"].map(function (id) { return { v: id, t: serMat(id) }; });
  return LOCK_TYPES;
}

export function rollerTypes(d?: AmberDesign) {
  if (d && d.series === "900") return ROLLERS_900.map(function (id) { return { v: id, t: serMat(id) }; });
  if (d && d.series === "60") return ["A60-H19", "A60-H20"].map(function (id) { return { v: id, t: serMat(id) }; });
  if (d && d.series === "868") return ["A868-01"].map(function (id) { return { v: id, t: serMat(id) }; });
  if (d && d.series === "130") return ["A130-06", "A130-07"].map(function (id) { return { v: id, t: serMat(id) }; });
  if (d && d.series === "SD-TRAD") return ["ASDTRAD-H21", "ASDTRAD-H22", "ASDTRAD-H23", "ASDTRAD-H24"].map(function (id) { return { v: id, t: serMat(id) }; });
  return ROLLER_TYPES;
}

export var CENTER_LOCKS = ["A798-CL908", "A798-CL907"];

var VERIFIED_868_IDS = ["D868-WA1", "D868-WB1", "D868-WA1TH", "D868-WB1TH",
  "D868-WA1TS", "D868-WB1TS", "D868-DRA1", "D868-DRB1", "D868-DRA1TH", "D868-DRB1TH"];

export function panelCfgs(d?: AmberDesign) { return (d && d.panels === 4) ? PANEL_CFG_4 : PANEL_CFG_2; }

export function optionsFor(d?: AmberDesign) {
  if (d && (d.series === "YC-38" || d.series === "YC-50")) return { cfg: false, lock: !d.allFixed, roller: false, screen: false, sh: !!d.needTRH && d.transom !== "both", dualH: d.transom === "both", hinge: !d.allFixed, bracket: !d.allFixed, rowHeights: (d.allFixed && d.rows !== undefined && d.rows > 1) ? d.rows : 0 };
  if (d && d.series === "SCREEN") return { cfg: false, lock: false, roller: false, screen: false, sh: false, hinge: d.family === "Security Interlocker" };
  if (d && d.series === "TUBULAR") return { cfg: false, lock: false, roller: false, screen: false, sh: false, frameType: true };
  if (d && d.series === "68") return { cfg: false, lock: true, roller: false, screen: false, sh: false, hinge: false };
  if (d && d.series === "60") {
    if (FIXED_WINDOW_LIKE_FAMILIES.indexOf(d.family) !== -1) return { cfg: false, lock: false, roller: false, screen: false, sh: false };
    if (d.family === "Sliding Window") return { cfg: false, lock: true, roller: true, screen: false, sh: false };
    return { cfg: false, lock: true, roller: false, screen: false, sh: false, hinge: d.family !== "Swing Door" };
  }
  // The 2 Panel Sliding Window's own dedicated bill of materials (build868Window2Panel,
  // above the design list) includes its own screen frame and screen hardware, and
  // has no user-facing roller choice at all - the roller is a fixed accessory now
  // (see that function), not a selectable type - so this one design gets its own
  // roller/screen flags rather than the shared 868/130/SD-TRAD defaults below.
  if (d && VERIFIED_868_IDS.indexOf(d.id) !== -1) return { cfg: true, lock: true, roller: false, screen: true, sh: !!d.transom };
  // Panel configuration (S|S vs F|S etc, same idea and same dropdown as 798/900 use
  // it - purely which panels are drawn fixed vs sliding, not a change to the bill
  // of materials) applies to 868 generally, not to 130 or SD-TRAD, which keep their
  // existing cfg: false.
  if (d && d.series === "868") return { cfg: true, lock: true, roller: true, screen: false, sh: !!d.transom };
  if (d && (d.series === "130" || d.series === "SD-TRAD")) return { cfg: false, lock: true, roller: true, screen: false, sh: !!d.transom };
  if (d && d.series === "75-BIFOLD") return { cfg: false, lock: false, roller: false, screen: false, sh: false };
  if (d && d.series === "ALCO") return { cfg: false, lock: true, roller: false, screen: false, sh: false, hinge: true };
  if (d && d.series === "PATCH") return { cfg: false, lock: false, roller: false, screen: false, sh: false };
  if (d && d.series === "ED") return { cfg: false, lock: true, roller: false, screen: false, sh: false };
  if (d && d.series === "FD100") return { cfg: false, lock: false, roller: false, screen: false, sh: false };
  if (d && d.series === "JALOUPLUS") return { cfg: false, lock: false, roller: false, screen: false, sh: false };
  if (d && d.series === "75-SWING") return { cfg: false, lock: false, roller: false, screen: false, sh: false };
  if (!d || (d.series !== "798" && d.series !== "900")) return { cfg: false, lock: false, roller: false, screen: false, sh: false };
  return { cfg: true, lock: true, roller: true, screen: d.tracks === 2, sh: !!d.transom };
}

export function isSlider(d?: AmberDesign) {
  return !!d && (d.family === "Sliding Window" || d.family === "Sliding Door");
}

export function itemOpts(it: AmberItem, d: AmberDesign) {
  var av = optionsFor(d);
  var cfgs = panelCfgs(d);
  var cfg = it.panelCfg;
  if (!cfgs.filter(function (x) { return x.v === cfg; })[0]) cfg = "";
  return {
    av: av, cfg: cfg,
    allSliding: String(cfg || cfgs[0].v).indexOf("F") < 0,
    lock: (lockTypes(d).filter(function (x) { return x.v === it.lockType; })[0] || { v: "" }).v,
    roller: (rollerTypes(d).filter(function (x) { return x.v === it.rollerType; })[0] || { v: "" }).v,
    // 3-track designs include the screen by default (798) unless the design says otherwise
    // outright - a 3-rail 130 window can just as well be three sliding panels, no screen.
    screen: av.screen ? it.screen === "with" : (d.screenPanel !== undefined ? !!d.screenPanel : d.tracks === 3),
    hinge: (hingeTypes(d).filter(function (x) { return x.v === it.hingeType; })[0] || { v: "" }).v,
    bracket: it.bracket || "",
    frameType: it.frameType || "",
    panelKind: it.panelKind || "glass",
    panelSeries: it.panelSeries || "",
    panelType: isSlider(d) ? (it.panelType === "french" ? "french" : "plain") : "plain",
    fc: Math.max(1, Math.min(6, Math.round(num(it.frenchCols)) || 2)),
    fr: Math.max(1, Math.min(8, Math.round(num(it.frenchRows)) || 3))
  };
}

export function matPrice(m?: AmberMaterial, color = "") {
  if (!m) return 0;
  if (m.prices) {
    var v = m.prices[color];
    if (v === undefined) v = m.prices["White"];
    // Some hardware (like small steel brackets) is priced once, flat, regardless of
    // frame color - fall back to whatever single price it does have rather than 0.
    if (v === undefined) {
      var keys = Object.keys(m.prices);
      if (keys.length) v = m.prices[keys[0]];
    }
    return num(v);
  }
  // "kg" materials, and "pc" materials sold as a length-per-piece, are priced per unit of
  // sale but consumed per foot in the cut list; convert using the length-per-unit (in
  // metres) the user has entered for this material
  var u = String(m.unit || "").toLowerCase();
  if (u === "kg" || (u === "pc" && num(m.per) > 0)) {
    var lenPerUnit = num(m.per);
    if (lenPerUnit > 0) return num(m.price) / (lenPerUnit * 3.28084);
    return 0;
  }
  return num(m.price);
}
