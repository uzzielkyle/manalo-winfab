// Ported from the authorized AmberGold calculator.
import type { AmberAccessory, AmberCut, AmberDesign, AmberItem, AmberMaterial, AmberPane, AmberProjectPricing, AmberRow, AmberSettings } from "./types.ts";
import type { AmberBar, BarCut, SheetInput } from "./nesting.ts";

interface AmberCatalog { designs: AmberDesign[]; materials: AmberMaterial[]; settings: AmberSettings }
interface BarPool { material: AmberMaterial; color: string; lengths: BarCut[] }
interface SheetPool { material: AmberMaterial; pieces: SheetInput[] }
interface LengthPool { material: AmberMaterial; totalFt: number }
interface BarNest {
  material: AmberMaterial; color: string; bars: AmberBar[]; barPrice: number;
  totalLen: number; purchased: number; usable: number; scrap: number; stock: number;
}
interface AmberEstimateLine {
  item: AmberRow; design: AmberDesign; scope: Record<string, number>; opts: ReturnType<typeof itemOpts>;
  pieces: AmberCut[]; panes: AmberPane[]; accs: AmberAccessory[]; area: number; qty: number;
  profileUsable: number; glassUsable: number; glassScrap: number; accCost: number;
  labor: number; markup: number; base: number; chargedBase: number; contingency: number;
  markupAmt: number; marked: number; offered: number;
}

import { num, evalF, MM_FT, MM2_SQFT, parseLen } from "./numeric.ts";
import { itemOpts, doorFlushlockCompanions, LOCKS_900_DOOR_SPECIAL_FLUSHLOCKS, CENTER_LOCKS, matPrice } from "./options.ts";
import { tubularRootTree, tubularTreeLayout, tubularLeafList, TUBULAR_THICKNESS } from "./tubular.ts";
import { nest, nestGlass } from "./nesting.ts";
import { AMBER_DESIGNS } from "./catalog.ts";
export function tubularDisplayName(design: AmberDesign, it: AmberItem, designs = AMBER_DESIGNS) {
  if (!design || design.series !== "TUBULAR" || !it) return design ? design.name : "";
  var tree = it.panelTree || tubularRootTree(it);
  var nestedNames: string[] = [];
  tubularLeafList(tree).forEach(function (leaf) {
    if (leaf.kind !== "sections" || !leaf.designId) return;
    var nd = designs.filter(function (x) { return x.id === leaf.designId; })[0];
    // A screen on this insert can come from either of two different fields: some
    // designs (certain sliding windows) have their own built-in screen option
    // (leaf.screen, only ever shown when that design's own optionsFor() says
    // av.screen); Awning and Casement instead get a screen through a separate
    // "attached frame screen" of their own (leaf.frameScreen, shown by
    // screenEligible, which opens its own screen-design picker). Either one being
    // set to "with" means this insert genuinely has a screen.
    var hasScreen = (leaf.screen && leaf.screen !== "without") || leaf.frameScreen === "with";
    if (nd && nd.name) nestedNames.push(nd.name + (hasScreen ? " w/ Screen" : ""));
  });
  return nestedNames.length ? design.name + " | " + nestedNames.join(" | ") : design.name;
}

function buildScope(w: number, h: number): Record<string, number> {
  var sc = {
    W: num(w), H: num(h), Wm: num(w) / 1000, Hm: num(h) / 1000,
    AREA: (num(w) * num(h)) / 1e6, PERIM: (2 * (num(w) + num(h))) / 1000
  };
  return sc;
}

export function compute(d: AmberCatalog, rows: AmberRow[], project: AmberProjectPricing = {}) {
  var st = d.settings;
  var matById: Record<string, AmberMaterial> = Object.create(null); d.materials.forEach(function (m) { matById[m.id] = m; });
  var desById: Record<string, AmberDesign> = Object.create(null); d.designs.forEach(function (x) { desById[x.id] = x; });
  var defStock = num(st.stock) || 6400;
  var pool: Record<string, BarPool> = {};
  var gpool: Record<string, SheetPool> = {}, mpool: Record<string, SheetPool> = {};
  var jrubPool: Record<string, LengthPool> = {}, pcorkPool: Record<string, LengthPool> = {};
  var items: AmberEstimateLine[] = [];

  // Tubular Section Frame's own "Sections Series" panel content is a full second
  // design nested inside the frame's opening. Expanding it into its own synthetic row
  // here - processed through the exact same pipeline as any other item - means every
  // view built on compute()'s output (material summary, cutting maps, project totals)
  // picks up its materials automatically, without each of those views needing its own
  // special-case logic. isNestedInsert/parentId let the UI re-associate it with its
  // parent Tubular item wherever it needs to display them together.
  var expandedRows: AmberRow[] = [];
  rows.forEach(function (it) {
    expandedRows.push(it);
    var design0 = desById[it.designId];
    if (design0 && design0.series === "TUBULAR") {
      var iu0 = it.unit || st.units;
      var thick0 = TUBULAR_THICKNESS[it.frameType ?? ""] || 25;
      var rootW0 = Math.max(0, parseLen(it.w, iu0) - thick0 * 2);
      var rootH0 = Math.max(0, parseLen(it.h, iu0) - thick0 * 2);
      var tree0 = it.panelTree || tubularRootTree(it);
      var lay0 = tubularTreeLayout(tree0, 0, 0, rootW0, rootH0, thick0);
      lay0.leaves.forEach(function (lf0) {
        var leaf0 = lf0.node;
        if (leaf0.kind !== "sections" || !leaf0.designId) return;
        var leafW0 = lf0.w, leafH0 = lf0.h;
        expandedRows.push({
          // A leaf with its own glass choice uses that instead of the main frame's -
          // left unset (the far more common case), it still falls back to the main
          // item's own glass exactly as it always has.
          id: it.id + "-nested-" + leaf0.id, tag: it.tag, designId: leaf0.designId, color: it.color, glassId: leaf0.glassId || it.glassId,
          location: it.location, w: leafW0, h: leafH0, unit: "mm", qty: it.qty, markup: it.markup,
          contingency: it.contingency, production: it.production,
          panelCfg: leaf0.cfgN, lockType: leaf0.lockType, rollerType: leaf0.rollerType, hingeType: leaf0.hingeType,
          bracket: leaf0.bracket, screen: leaf0.screen, sh: leaf0.sh,
          panelType: leaf0.panelType, frenchCols: leaf0.frenchCols, frenchRows: leaf0.frenchRows,
          // Each leaf's own h1/h2/w1 sub-dimension inputs (dual fixed bands, multi-row
          // fixed grids, Special Mix flank width) - its outer W/H are locked to that
          // leaf's own derived box above, but these inner splits still pass through
          // untouched, exactly as if it were a standalone item.
          h1: leaf0.h1, h2: leaf0.h2, h3: leaf0.h3, h4: leaf0.h4, h5: leaf0.h5,
          h6: leaf0.h6, h7: leaf0.h7, h8: leaf0.h8, w1: leaf0.w1,
          parentId: it.id, isNestedInsert: true, enabled: it.enabled
        });
        // Custom Screen for Awning/Casement Windows, mounted over that same leaf's own
        // opening - only offered (in the UI) when the leaf's own insert is a YC-38/
        // YC-50 design and the Tubular frame's own profile is one of the two "x 4"
        // widths deep enough to carry it, so mirror that same gate here.
        var nestedDesign0 = desById[leaf0.designId];
        var screenFrameOk0 = (it.frameType === "PTUBULA-03" || it.frameType === "PTUBULA-05");
        if (nestedDesign0 && (nestedDesign0.series === "YC-38" || nestedDesign0.series === "YC-50") &&
            screenFrameOk0 && leaf0.frameScreen === "with" && leaf0.frameScreenDesignId) {
          expandedRows.push({
            id: it.id + "-screen-" + leaf0.id, tag: it.tag, designId: leaf0.frameScreenDesignId, color: it.color, glassId: it.glassId,
            location: it.location, w: leafW0, h: leafH0, unit: "mm", qty: it.qty, markup: it.markup,
            contingency: it.contingency, production: it.production,
            hingeType: leaf0.frameScreenHingeType,
            parentId: it.id, isNestedInsert: true, enabled: it.enabled
          });
        }
      });
    }
  });
  rows = expandedRows;

  rows.forEach(function (it) {
    var design = desById[it.designId];
    if (!design) return;
    // Unchecked in the item list (see the enable/disable checkbox there) - this
    // item's own row is still computed below exactly as normal, so it still shows
    // its own price, dimmed, in that list. What changes is that none of its
    // material goes into the shared cutting-map pools (place() and the glass/mesh/
    // rubber pools further down all check this), and its own price is left out of
    // every aggregate total (material summary, quotation, dashboard) further down
    // this function - see "chargedBase"/"subtotal" etc below.
    var itemEnabled = it.enabled !== false;
    var qty = Math.max(1, Math.round(num(it.qty)) || 1);
    var iu = it.unit || st.units;
    var sc = buildScope(parseLen(it.w, iu), parseLen(it.h, iu));
    var pieces: AmberCut[] = [], profileUsable = 0;
    var op = itemOpts(it, design);
    var pn = design.panels || 1;
    sc.SH = parseLen(it.sh, iu) || (design.transom ? Math.max(0, parseLen(it.h, iu) - 350) : parseLen(it.h, iu));
    // the transom rail's real length is whatever height is left over once the
    // operable sash height (SH, always what the user types into "sh") is
    // subtracted \u2014 true for every series with a transom, not just YC awnings
    sc.TRH = design.transom ? (Math.max(0, parseLen(it.h, iu) - parseLen(it.sh, iu)) || 400) : (parseLen(it.sh, iu) || 400);
    // A fixed band on both top and bottom (Casement/Awning w/ FTHS) uses two separate
    // heights instead: h1 for the middle operable zone, h2 for the bottom band - the
    // top band (TRH) is whatever's left over. Leaving either blank splits the
    // remaining height evenly between whichever side(s) weren't typed in.
    if (design.transom === "both") {
      var totalH = parseLen(it.h, iu);
      var h1v = parseLen(it.h1, iu) || 0, h2v = parseLen(it.h2, iu) || 0;
      if (!h1v && !h2v) { h1v = totalH / 3; h2v = totalH / 3; }
      else if (!h1v) { h1v = Math.max(0, totalH - h2v) / 2; }
      else if (!h2v) { h2v = Math.max(0, totalH - h1v) / 2; }
      sc.TRH = Math.max(0, totalH - h1v - h2v);
      sc.TRH2 = h2v;
    }
    sc.PN = pn;
    // Fixed-light grids: each row (top to bottom) can have its own height, typed into
    // h1, h2... in the item editor. Any row left blank - including the last row, which
    // has no input at all - splits whatever height remains evenly among the blank rows.
    if (design.allFixed && design.rows !== undefined && design.rows > 1) {
      var rhExplicitSum = 0, rhMissing: number[] = [];
      for (var rhi = 1; rhi < design.rows; rhi++) {
        var rhVal = parseLen(it[`h${rhi}` as keyof AmberItem], iu);
        if (rhVal > 0) { sc["RH" + rhi] = rhVal; rhExplicitSum += rhVal; }
        else rhMissing.push(rhi);
      }
      rhMissing.push(design.rows);
      var rhShare = Math.max(0, sc.H - rhExplicitSum) / rhMissing.length;
      rhMissing.forEach(function (rhi2) { sc["RH" + rhi2] = rhShare; });
    }
    // Special Mix layouts (casement(s) flanking a fixed center panel): the flanking
    // columns share one width, typed into w1 in the item editor. Left blank, it falls
    // back to splitting the row into three equal columns, same as before this input
    // existed.
    if (design.layout === "Mix") {
      var w1Val = parseLen(it.w1, iu);
      sc.W1 = w1Val > 0 ? w1Val : Math.max(0, sc.W - 60) / 3;
    }
    sc.SCREEN = op.screen ? 1 : 0;
    sc.ALLS = op.allSliding ? 1 : 0;
    sc.SLP = op.allSliding ? pn : pn / 2;
    sc.FXP = pn - sc.SLP;
    var isCenter = CENTER_LOCKS.indexOf(op.lock) >= 0;
    var isDoor900 = design.series === "900" && design.family === "Sliding Door";
    var isWindow900 = design.series === "900" && design.family === "Sliding Window";
    // On 900-series sliding doors: Flushlock #12-13 w/ key and Durable Flushlock w/ key
    // always come as a single unit per set, regardless of panel configuration - unlike
    // the standard flushlock quantity rule, which doubles up when all panels slide.
    // Center Lock 904 (Big) always takes 2 on a four-panel door or window, sliding or
    // not, but only 1 on a two-panel window either way.
    var isDoorSpecialFlushlock = isDoor900 && LOCKS_900_DOOR_SPECIAL_FLUSHLOCKS.indexOf(op.lock) >= 0;
    var isCenterLock4Override = (isDoor900 || isWindow900) && pn === 4 && op.lock === "A900-01";
    var isCenterLockWindow2Override = isWindow900 && pn === 2 && op.lock === "A900-01";
    sc.LOCKQTY = isDoorSpecialFlushlock ? 1 : isCenterLock4Override ? 2 : isCenterLockWindow2Override ? 1 :
      isCenter ? (pn === 4 ? 2 : 1) : (pn === 4 ? (op.allSliding ? 3 : 1) : (op.allSliding ? 2 : 1));
    sc.ROLLQTY = pn === 4 ? (op.allSliding ? 8 : 4) : (op.allSliding ? 4 : 2);
    // 868 Series 2 Panel Sliding Window's own lock quantity rule: every lock type
    // this design offers takes 2 pcs regardless of panel configuration, except
    // Center Lock (A868-07), which is always just 1 - a separate, simpler rule
    // than the shared LOCKQTY formula above (which varies by panel config for
    // 798/900), so it gets its own scope variable rather than folding into that one.
    // 868 Series lock quantity rule - windows and doors alike, every 868 design
    // shares it. Center Lock (A868-07) is 1 on a 2-panel design regardless of panel
    // configuration, but 2 on a 4-panel design (also regardless of configuration -
    // confirmed against the printouts, all under the default all-sliding config).
    // Every other lock type is a side-mounted flush lock: on a 2-panel design that's
    // one per operable panel (ROLLQTY halved - 2 on S|S, 1 on F|S); on a 4-panel
    // design it's 3 on S|S|S|S (not simply ROLLQTY halved, which would be 4) and
    // just 1 on F|S|S|F.
    sc.LOCKQTY868 = op.lock === "A868-07" ? (pn === 4 ? 2 : 1)
      : pn === 4 ? (op.allSliding ? 3 : 1)
      : sc.ROLLQTY / 2;
    // Tubular Section Frame's own perimeter thickness, per Frame Type - drives the
    // Tubular Frame (Top/Bottom) allowance below.
    sc.THICK = TUBULAR_THICKNESS[op.frameType] || 25;
    // Whether this Tubular Section Frame item's panel is configured as Fixed Glass -
    // gates the SOBC pieces and the fixed glass pane itself, all zeroed out otherwise.
    // Once the panel has actually been subdivided (more than one leaf in its own
    // divider tree), those static single-box formulas no longer apply at all - the
    // dedicated per-leaf/per-divider block right after the glass loop below takes
    // over entirely for that case, so this is forced to 0 to keep the static ones out
    // of the way. For the single, undivided-opening case, this has to read the
    // tree's own root leaf kind directly rather than the item's old flat panelKind
    // field - editing "Panel contents" through the leaf-based "What's inside this
    // frame?" form only ever updates the leaf itself, so panelKind could otherwise
    // sit stale at "glass" even after a Sections Series insert has been chosen for
    // that same (still single, unsplit) opening, generating a spurious SOBC/Fixed
    // glass entry right alongside that insert's own components.
    var tubTree = design.series === "TUBULAR" ? (it.panelTree || tubularRootTree(it)) : null;
    var tubLeaves = tubTree ? tubularLeafList(tubTree) : null;
    var tubSplit = !!(tubLeaves && tubLeaves.length > 1);
    var tubRootLeaf0 = tubLeaves && tubLeaves[0];
    var tubRootKind = tubRootLeaf0 ? (tubRootLeaf0.kind || "glass") : op.panelKind;
    // A leaf that's had its own bottom frame segment removed (see doAction
    // "tubular.bottomseg.delete"), or been explicitly marked "No glass panel" (see
    // "tubular.panel.noglass"), no longer holds an actual pane in place - it's drawn
    // as a genuinely open void on the diagram now, not glass - so there's nothing
    // here for the SOBC pieces to snap onto or for a glass pane to fill either, same
    // reasoning as the per-leaf split-panel block further down. "SOBC only" (see
    // "tubular.panel.sobc") is a third, narrower case: the panel keeps its SOBC trim
    // but drops just the glass pane itself - ISGLASS (which the SOBC components'
    // own qty formula reads) stays as it was, while HASGLASS (which the glass
    // formula itself reads) additionally goes to 0 for this case alone.
    var tubRootEmpty = !!(tubRootLeaf0 && (tubRootLeaf0.noBottomFrame || tubRootLeaf0.noGlassPanel));
    var tubRootNoGlass = !!(tubRootLeaf0 && (tubRootLeaf0.noBottomFrame || tubRootLeaf0.noGlassPanel || tubRootLeaf0.sobcOnly));
    sc.ISGLASS = (tubSplit || tubRootEmpty) ? 0 : (tubRootKind === "glass" ? 1 : 0);
    sc.HASGLASS = (tubSplit || tubRootNoGlass) ? 0 : (tubRootKind === "glass" ? 1 : 0);
    // "Side Frame Overlap" (the default) has the top and bottom rails cut short by
    // each side rail's own thickness, so they fit in the gap between two side rails
    // that both run the item's full entered height uncut - the ordinary butt joint.
    // "45\u00b0 Cut Connection" mitres all four corners instead: every rail, top/bottom
    // included, runs its own full nominal dimension right out to the actual corner,
    // since a mitred joint has nothing to fit inside - the two angled cut faces meet
    // directly. CORNERFULL (1 for mitred, 0 for overlap) drives the top rail's own
    // formula below; the bottom rail's matching adjustment is applied directly in JS
    // where it's generated, since unlike the top it isn't always a single full-width
    // piece (see the "Tubular Frame (Bottom)" block below).
    sc.CORNERFULL = (design.series === "TUBULAR" && it.cornerConnection === "miter") ? 1 : 0;
    (design.vars || []).forEach(function (vv) { sc[vv.k] = evalF(vv.v, sc); });

    function place(m: AmberMaterial | undefined, label: string, len: number, count: number, displayAs?: string) {
      if (!m || !(len > 0) || !(count > 0)) return;
      var bar = num(m.stock) || defStock;
      var barFt = bar / MM_FT;                                   // 6.4 m bar = 21.0 ft
      if (Math.abs(barFt - Math.round(barFt)) < 0.12) barFt = Math.round(barFt);   // sold as a whole-foot length
      var perFt = Math.round((matPrice(m, it.color) / barFt) * 100) / 100;
      var ft, totalCost;
      if (m.id === "PTUBULA-07") {
        // Angular Bracket pieces are tiny (well under a foot each) - total the actual
        // cut length needed across all of them first, then round that total up to
        // feet once, instead of rounding every individual piece up to a whole foot
        // on its own (which would hugely overstate how much bar stock this really
        // consumes).
        ft = Math.ceil((len * count) / MM_FT - 1e-9);
        totalCost = ft * perFt;
      } else {
        ft = Math.ceil(len / MM_FT - 1e-9);                        // 1,172 mm = 3.84 ft -> 4 ft
        totalCost = ft * perFt * count;
      }
      profileUsable += totalCost;
      pieces.push({ label: label, material: m, len: len, count: count, cost: totalCost,
        ft: ft, perFt: perFt, displayAs: displayAs });
      if (itemEnabled) {
        var key = m.id + "|" + it.color;
        if (!pool[key]) pool[key] = { material: m, color: it.color, lengths: [] };
        for (var i = 0; i < count; i++) pool[key].lengths.push({ len: len, tag: it.tag || "", label: label });
      }
    }

    var accs: AmberAccessory[] = [], accCost = 0;
    (design.components || []).forEach(function (c) {
      var cm = c.m, clabel = c.label;
      // The perimeter bracket defaults to the Angular Bracket 1/8 x 1 x 1 for every
      // series, same as before - only when the item's own Bracket Type is explicitly
      // set to "Special Bracket" (YC-50 only) does it switch to YC-50's own ready-made
      // Perimeter Bracket 12*47 / Panel Bracket 9*47 hardware instead. Those two are
      // priced as flat per-piece accessories, not cut-to-length bar stock like Angular
      // Bracket, so they route through the accessories list instead of the cut-list
      // nesting logic.
      if (cm === "BRACKET_PERIM" && op.bracket === "special" && design.series === "YC-50") {
        var pMat = matById["AYC50-10"];
        if (pMat) addAcc(Object.assign({}, pMat, { name: "Perimeter Bracket 12*47" }), Math.max(0, Math.round(evalF(c.qty, sc))) * qty);
        return;
      }
      if (cm === "BRACKET_PANEL" && op.bracket === "special" && design.series === "YC-50") {
        var pnMat = matById["AYC50-11"];
        if (pnMat) addAcc(Object.assign({}, pnMat, { name: "Panel Bracket 9*47" }), Math.max(0, Math.round(evalF(c.qty, sc))) * qty);
        return;
      }
      if (cm === "FRAMETYPE") {
        cm = op.frameType || "PTUBULA-01";
      }
      if (cm === "BRACKET_PERIM") {
        cm = "PTUBULA-07"; clabel = "Angular Bracket 1/8 x 1 x 1 (perimeter)";
      } else if (cm === "BRACKET_PANEL") {
        if (op.bracket === "angular") { cm = "PTUBULA-07"; clabel = "Angular Bracket 1/8 x 1 x 1 (Panel)"; }
        else { cm = "PYC38-07"; clabel = "Corner Stake (Panel)"; }
      }
      place(matById[cm], clabel, Math.max(0, evalF(c.len, sc)),
        Math.max(0, Math.round(evalF(c.qty, sc))) * qty, c.displayAs);
    });



    var gm = matById[it.glassId], panes: AmberPane[] = [], glassUsable = 0;
    (design.glass || []).forEach(function (g) {
      var gw = Math.max(0, evalF(g.w, sc)), gh = Math.max(0, evalF(g.h, sc));
      var count = Math.max(0, Math.round(evalF(g.qty, sc))) * qty;
      var wft = Math.ceil(gw / MM_FT - 1e-9);                   // 3.5 ft -> 4 ft
      var hft = Math.ceil(gh / MM_FT - 1e-9);                   // 3.2 ft -> 4 ft
      var sqft = wft * hft * count;                             // charged area
      var realSqft = (gw * gh) / MM2_SQFT * count;
      var area = (gw * gh) / 1e6 * count;
      var cost = gm ? sqft * num(gm.price) : 0;
      glassUsable += cost;
      panes.push({ label: g.label, w: gw, h: gh, count: count, area: area, sqft: sqft,
        realSqft: realSqft, wft: wft, hft: hft, cost: cost, material: gm });
      if (gm && gw > 0 && gh > 0) {
        if (itemEnabled) {
          if (!gpool[gm.id]) gpool[gm.id] = { material: gm, pieces: [] };
          for (var gi = 0; gi < count; gi++) gpool[gm.id].pieces.push({ w: gw, h: gh, tag: it.tag || "", label: g.label });
        }
      }
    });

    function placeGlassPane(label: string, gw: number, gh: number) {
      if (!(gw > 0) || !(gh > 0)) return;
      var wft2 = Math.ceil(gw / MM_FT - 1e-9), hft2 = Math.ceil(gh / MM_FT - 1e-9);
      var sqft2 = wft2 * hft2 * qty;
      var realSqft2 = (gw * gh) / MM2_SQFT * qty;
      var area2 = (gw * gh) / 1e6 * qty;
      var cost2 = gm ? sqft2 * num(gm.price) : 0;
      glassUsable += cost2;
      panes.push({ label: label, w: gw, h: gh, count: qty, area: area2, sqft: sqft2,
        realSqft: realSqft2, wft: wft2, hft: hft2, cost: cost2, material: gm });
      if (gm) {
        if (itemEnabled) {
          if (!gpool[gm.id]) gpool[gm.id] = { material: gm, pieces: [] };
          for (var gi2 = 0; gi2 < qty; gi2++) gpool[gm.id].pieces.push({ w: gw, h: gh, tag: it.tag || "", label: label });
        }
      }
    }
    // Tubular Section Frame with internal dividers: the static ISGLASS-gated Fixed
    // glass/SOBC formulas above only cover the single, undivided opening - once the
    // panel has actually been split into more than one box, every leaf's own Fixed
    // Glass content and every divider bar itself are worked out here instead, using
    // the exact same clear-opening conventions as the single-panel case above (SOBC/
    // glass sized directly off the leaf's own clear box - no further allowance,
    // since tubularTreeLayout already accounts for whatever bounds it - minus the
    // same 10mm glass engagement; dividers cut from the same selected Tubular
    // profile as the outer frame, at whatever length that divider actually runs).
    var tLay: ReturnType<typeof tubularTreeLayout> | null = null;
    var tThick = sc.THICK, tRootW = 0, tRootH = 0;
    if (design.series === "TUBULAR") {
      tRootW = Math.max(0, parseLen(it.w, iu) - tThick * 2);
      tRootH = Math.max(0, parseLen(it.h, iu) - tThick * 2);
      tLay = tubularTreeLayout(tubTree, 0, 0, tRootW, tRootH, tThick);
    }
    if (tubSplit && tLay) {
      var sobcMat = matById["PTUBULA-06"];
      tLay.dividers.forEach(function (dv) {
        place(matById[op.frameType], "Divider (" + (dv.orient === "v" ? "Vertical" : "Horizontal") + ")", dv.len, qty);
      });
      tLay.leaves.forEach(function (lf) {
        var leaf = lf.node;
        if (leaf.kind === "glass" && !leaf.noBottomFrame && !leaf.noGlassPanel) {
          place(sobcMat, "Snap on Base / Cover - SOBC (Top/Bottom)", lf.w, 2 * qty);
          place(sobcMat, "Snap on Base / Cover - SOBC (Sides)", lf.h, 2 * qty);
          // "SOBC only" keeps the trim above but drops just the glass pane itself.
          if (!leaf.sobcOnly) placeGlassPane("Fixed glass", Math.max(0, lf.w - 10), Math.max(0, lf.h - 10));
        }
      });
    }
    // The outer bottom rail is a single continuous piece across the whole width,
    // exactly like the top, running straight underneath every vertical divider that
    // crosses it - UNLESS one or more segments have actually been removed (right-
    // click one on the diagram), in which case only the surviving stretch(es) get
    // their own piece, merged together wherever two surviving segments still sit
    // right next to each other (no gap between them), and only broken apart where a
    // missing segment actually interrupts it.
    if (tLay) {
      var bottomLeaves = tLay.leaves.filter(function (lf) { return lf.y + lf.h >= tRootH - 0.5; })
        .sort(function (a, b) { return a.x - b.x; });
      var runStart: number | null = null, runEnd = 0;
      var flushBottomRun = function () {
        if (runStart !== null) {
          // Under "45\u00b0 Cut Connection", a run that actually reaches the frame's own
          // left and/or right edge runs all the way out to the true corner there
          // instead of stopping short by the side rail's own thickness - same
          // reasoning as the top rail's own CORNERFULL adjustment above, just applied
          // per surviving run here since the bottom can be split into segments.
          var extLeft = (sc.CORNERFULL && runStart <= 0.5) ? tThick : 0;
          var extRight = (sc.CORNERFULL && runEnd >= tRootW - 0.5) ? tThick : 0;
          place(matById[op.frameType], "Tubular Frame (Bottom)", (runEnd - runStart) + extLeft + extRight, qty);
        }
        runStart = null;
      };
      bottomLeaves.forEach(function (lf) {
        if (lf.node.noBottomFrame) { flushBottomRun(); return; }
        if (runStart === null) runStart = lf.x;
        runEnd = lf.x + lf.w;
      });
      flushBottomRun();
    }
    // Every joint where two Tubular Frame members actually meet gets its own 1 x 1
    // Angular Bracket for that connection - the four outer corners always, plus two
    // more for every divider drawn, since a divider always spans its own box's full
    // width or height (see tubularTreeLayout), so both of its own ends necessarily
    // land on a joint too - either against the outer frame itself, or against
    // whichever divider (or frame edge) bounds that particular box. Cut size is a
    // fixed length per profile, not derived from the item's own W/H.
    if (design.series === "TUBULAR") {
      var tubBracketLenByFrame: Record<string, number> = { "PTUBULA-01": 47, "PTUBULA-02": 72, "PTUBULA-03": 97, "PTUBULA-04": 72, "PTUBULA-05": 97, "PTUBULA-08": 72 };
      var tubDividerCount = tubLeaves ? Math.max(0, tubLeaves.length - 1) : 0;
      place(matById["PTUBULA-07"], "Angular Bracket 1 x 1 (Tubular Frame connection)",
        tubBracketLenByFrame[op.frameType], (4 + 2 * tubDividerCount) * qty);
    }

    var companionPanelCount = pn;
    if (op.panelType === "french" && panes.length) {
      var gdmat = matById[design.series === "900" ? "P900-GDIV" : "P798-GDIV"];
      var gdV = design.series === "900" ? sc.LSO : sc.LSLEN;
      var gdH = sc.TRBR;
      // The french-grid divider only belongs to the main operable sash glass
      // (panes[0]) \u2014 a design with a fixed transom light adds a *second*,
      // differently-sized pane (panes[1]) that shares the same sash-only divider
      // length, so looping over every pane duplicated the sash's divider cuts.
      var frenchPane = panes[0];
      // The source reuses pn here, so the four-panel companion branch is skipped for French grids.
      companionPanelCount = 0;
      if (frenchPane && frenchPane.count && frenchPane.w > 0 && frenchPane.h > 0) {
        if (op.fc > 1) place(gdmat, "Glass divider (vertical)", gdV, (op.fc - 1) * frenchPane.count);
        if (op.fr > 1) place(gdmat, "Glass divider (horizontal)", gdH, (op.fr - 1) * frenchPane.count);
      }
    }

    var mesh: { material: AmberMaterial; w: number; h: number; count: number } | undefined;
    function addAcc(m: AmberMaterial | undefined, q: number, extra?: Pick<AmberAccessory, "w" | "h" | "count" | "sqft">) {
      if (!m || !(q > 0)) return;
      if (m.unit === "pc" || m.unit === "set" || m.unit === "tube") q = Math.ceil(q);
      var cost = q * matPrice(m);
      accCost += cost;
      var entry: AmberAccessory = { material: m, qty: q, cost: cost };
      if (extra) { entry.w = extra.w; entry.h = extra.h; entry.count = extra.count; entry.sqft = extra.sqft; }
      accs.push(entry);
      // Jamb Rubber, Screen Vinyl #3 and YC-38 Bubble Vinyl are all bought by the
      // kilogram, not by the foot they happen to be consumed at: pool the total length
      // needed across the whole project so the material summary can apply a realistic
      // "at least 1 kg" purchase minimum, the same way for all three.
      if (String(m.unit || "").toLowerCase() === "kg" && /jamb\s*rubber|screen\s*vinyl|bubble\s*vinyl/i.test(String(m.name))) {
        if (itemEnabled) {
          if (!jrubPool[m.id]) jrubPool[m.id] = { material: m, totalFt: 0 };
          jrubPool[m.id].totalFt += q;
        }
      }
      // Plastic Cork is bought by the piece, each covering a set length \u2014 same
      // "pool the whole project, buy at least 1" treatment as Jamb Rubber.
      if (/plastic\s*cork/i.test(String(m.name)) && num(m.per) > 0) {
        if (itemEnabled) {
          if (!pcorkPool[m.id]) pcorkPool[m.id] = { material: m, totalFt: 0 };
          pcorkPool[m.id].totalFt += q;
        }
      }
    }
    (design.accessories || []).forEach(function (a) {
      var mid = a.m;
      if (mid === "LOCK") {
        if (!op.lock) return;
        mid = op.lock;
        var isSpecialFlushlockDoor = design.series === "900" && design.family === "Sliding Door" &&
          LOCKS_900_DOOR_SPECIAL_FLUSHLOCKS.indexOf(op.lock) >= 0;
        var lockCompanions = isSpecialFlushlockDoor ? doorFlushlockCompanions(companionPanelCount, op.allSliding) : null;
        if (lockCompanions) {
          lockCompanions.forEach(function (c) {
            var cm = matById[c.id];
            if (cm) addAcc(cm, c.qty * qty);
          });
        }
        // A Multi-lock Handle needs its own Multi-lock Transmission rod to actually
        // operate the multi-point lock, on any casement-opening YC-38/50 design - always
        // paired 1:1, so however many handles this item needs, that's how many
        // transmission rods it needs too.
        var multiLockCompanion = op.lock === "AYC38-H10" ? "AYC38-H11" : undefined;
        if (design.opening === "C" && multiLockCompanion) {
          var transMat = matById[multiLockCompanion];
          if (transMat) addAcc(transMat, Math.max(0, evalF(a.qty, sc)) * qty);
        }
      }
      if (mid === "ROLLER") { if (!op.roller) return; mid = op.roller; }
      if (mid === "HINGE") { if (!op.hinge) return; mid = op.hinge; }
      var mm2pre = matById[mid];
      if (/MESH/i.test(String(mid)) || /mesh/i.test(String(mm2pre && mm2pre.name))) {
        var mm2 = mm2pre;
        var isScreenMeshMat = mm2 && /screen\s*mesh/i.test(String(mm2.name));
        var isHardMeshMat = mm2 && /hard\s*mesh/i.test(String(mm2.name));
        if (isScreenMeshMat) {
          var wantScreen = /SCREEN/.test(String(a.qty));
          if (mm2 && sc.MW > 0 && sc.MH > 0 && (!wantScreen || op.screen)) {
            var mcount = Math.max(1, Math.round((num(sc.PN) || 2) / 2)) * qty;
            // Match the Material Summary exactly: nest this item's own mesh pieces
            // onto the roll, add up how much roll length they actually occupy, then
            // round up once for the total \u2014 not once per piece.
            var mswW = num(st.meshSheetW) || 30480, mswH = num(st.meshSheetH) || 1219;
            var meshPiecesTmp: SheetInput[] = [];
            for (var mti = 0; mti < mcount; mti++) meshPiecesTmp.push({ w: sc.MW, h: sc.MH });
            var meshSheetsTmp = nestGlass(meshPiecesTmp, mswW, mswH);
            var meshOccMm = 0;
            meshSheetsTmp.forEach(function (sht) {
              var sheetMax = 0;
              (sht.placed || []).forEach(function (pc) { sheetMax = Math.max(sheetMax, pc.x + pc.w); });
              meshOccMm += sheetMax;
            });
            var meshPieceFt = Math.ceil(meshOccMm / MM_FT - 1e-9);
            // Match Glass's convention exactly: round each side up to a whole foot
            // before multiplying, so the displayed area matches how glass panels
            // are charged (the roll-nesting cost above already uses the true
            // unrounded piece dimensions, so pricing itself is unaffected).
            var mwft2 = Math.ceil(sc.MW / MM_FT - 1e-9), mhft2 = Math.ceil(sc.MH / MM_FT - 1e-9);
            var meshSqft = mwft2 * mhft2 * mcount;
            addAcc(mm2, meshPieceFt, { w: sc.MW, h: sc.MH, count: mcount, sqft: meshSqft });
            mesh = { material: mm2, w: sc.MW, h: sc.MH, count: mcount };
          }
          return;
        }
        if (isHardMeshMat) {
          if (mm2 && sc.MW > 0 && sc.MH > 0) {
            var hcount = Math.max(1, Math.round((num(sc.PN) || 2) / 2)) * qty;
            // Match Glass's convention exactly: round each side up to a whole foot
            // before multiplying, so the charged area matches how a sheet actually
            // gets cut (the cutting map and material summary separately nest the
            // true piece dimensions onto real 4'x8' sheets).
            var hwft = Math.ceil(sc.MW / MM_FT - 1e-9), hhft = Math.ceil(sc.MH / MM_FT - 1e-9);
            var hSqft = hwft * hhft * hcount;
            addAcc(mm2, hSqft, { w: sc.MW, h: sc.MH, count: hcount, sqft: hSqft });
            mesh = { material: mm2, w: sc.MW, h: sc.MH, count: hcount };
          }
          return;
        }
        // anything else matching /mesh/ that isn't identified above falls through
        // to the normal formula-based handling
      }
      addAcc(matById[mid], evalF(a.qty, sc) * qty);
    });

    var area = sc.AREA * qty;
    var markup = (it.markup === null || it.markup === undefined || it.markup === "") ? num(st.markupPct) : num(it.markup);
    if (mesh && mesh.count) {
      const { material: meshMat, w: meshW, h: meshH, count: meshN } = mesh;
      if (itemEnabled) {
        if (!mpool[meshMat.id]) mpool[meshMat.id] = { material: meshMat, pieces: [] };
        for (var mi = 0; mi < meshN; mi++) mpool[meshMat.id].pieces.push({ w: meshW, h: meshH, tag: it.tag || "", label: "Mesh" });
      }
    }
    // "design" itself is the SAME shared object every other item using this design
    // also points at - see tubularDisplayName() for the actual composition, shared
    // with the item's own add/edit form - so this only ever builds a fresh object
    // with just its own name overridden, never mutating the shared original.
    var rowDesign = design;
    if (design.series === "TUBULAR") {
      var composedName = tubularDisplayName(design, it, d.designs);
      if (composedName !== design.name) rowDesign = Object.assign({}, design, { name: composedName });
    }
    items.push({
      item: it, design: rowDesign, scope: sc, pieces: pieces, panes: panes, accs: accs, opts: op,
      area: area, qty: qty, profileUsable: profileUsable, glassUsable: glassUsable,
      glassScrap: glassUsable * (num(st.glassWastePct) / 100),
      accCost: accCost, labor: 0, markup: markup, chargedBase: 0, contingency: 0, markupAmt: 0, marked: 0, offered: 0,
      base: profileUsable + glassUsable + accCost
    });
  });

  var nests: BarNest[] = [], profilePurchased = 0, profileUsableAll = 0;
  Object.keys(pool).forEach(function (k) {
    var p = pool[k];
    var stock = num(p.material.stock) || defStock;
    var bars = nest(p.lengths, stock, num(st.kerf));
    var barPrice = matPrice(p.material, p.color);
    var totalLen = p.lengths.reduce(function (a, b) { return a + b.len; }, 0);
    var purchased = bars.length * barPrice;
    var usable = (totalLen / stock) * barPrice;
    profilePurchased += purchased; profileUsableAll += usable;
    nests.push({
      material: p.material, color: p.color, bars: bars, barPrice: barPrice, totalLen: totalLen,
      purchased: purchased, usable: usable, scrap: purchased - usable, stock: stock
    });
  });
  nests.sort(function (a, b) { return b.purchased - a.purchased; });

  // Screen mesh is bought off a roll, not per item: nest every piece needed for the
  // whole project onto the roll the same way the cutting map does, add up how much
  // of the roll length each placed piece actually occupies, then round the grand
  // total up to feet once. This is the true linear-ft figure shown in the summary.
  var meshLinear: Record<string, { material: AmberMaterial; ft: number; cost: number }> = {};
  Object.keys(mpool).forEach(function (k) {
    var set = mpool[k];
    if (!/screen\s*mesh/i.test(String(set.material.name))) return;
    var MW3 = num(st.meshSheetW) || 30480, MH3 = num(st.meshSheetH) || 1219;
    var sheets = nestGlass(set.pieces, MW3, MH3);
    var occupiedMm = 0;
    sheets.forEach(function (sht) {
      var sheetMax = 0;
      (sht.placed || []).forEach(function (pc) { sheetMax = Math.max(sheetMax, pc.x + pc.w); });
      occupiedMm += sheetMax;
    });
    var ft = Math.ceil(occupiedMm / MM_FT - 1e-9);
    meshLinear[set.material.id] = { material: set.material, ft: ft, cost: ft * num(set.material.price) };
  });

  // Hard Mesh is bought off a flat 4'x8' sheet, not a roll: nest every piece needed
  // for the whole project onto the sheet the same way the cutting map does, and
  // charge for exactly the whole sheets that nesting actually uses (32 sq.ft each).
  var hardMeshSheets: Record<string, { material: AmberMaterial; sheets: number; sqft: number; cost: number }> = {};
  Object.keys(mpool).forEach(function (k) {
    var set = mpool[k];
    if (!/hard\s*mesh/i.test(String(set.material.name))) return;
    var HW3 = num(st.hardSheetW) || 2438, HH3 = num(st.hardSheetH) || 1219;
    var sheets = nestGlass(set.pieces, HW3, HH3);
    var sheetCount = sheets.length;
    var sqft = sheetCount * 32;
    hardMeshSheets[set.material.id] = { material: set.material, sheets: sheetCount, sqft: sqft, cost: sqft * num(set.material.price) };
  });

  // Every one of these four totals leaves out an unchecked item (see the item list's
  // own enable/disable checkbox) entirely, the same way the cutting-map pools above
  // already do - its own row above still has a real chargedBase/marked/offered price
  // for that item's own display, but none of it counts toward the project's totals.
  var enabledItems = items.filter(function (r) { return r.item.enabled !== false; });
  var glassUsableAll = enabledItems.reduce(function (a, r) { return a + r.glassUsable; }, 0);
  var glassScrapAll = enabledItems.reduce(function (a, r) { return a + r.glassScrap; }, 0);
  var accAll = enabledItems.reduce(function (a, r) { return a + r.accCost; }, 0);
  var usable = profileUsableAll + glassUsableAll + accAll;
  var scrap = (profilePurchased - profileUsableAll) + glassScrapAll;
  var share = usable > 0 ? scrap / usable : 0;

  items.forEach(function (r) {
    r.chargedBase = st.chargeScrap ? r.base * (1 + share) : r.base;
    var contPct = (r.item.contingency === null || r.item.contingency === undefined || r.item.contingency === "") ? num(st.contingencyPct) : num(r.item.contingency);
    var prodPct = (r.item.production === null || r.item.production === undefined || r.item.production === "") ? num(st.productionPct) : num(r.item.production);
    r.contingency = contPct / 100 * r.chargedBase;
    r.labor = prodPct / 100 * r.chargedBase;
    r.markupAmt = r.markup / 100 * r.chargedBase;
    r.marked = r.chargedBase + r.contingency + r.labor + r.markupAmt;
    r.offered = num(r.item.offeredPrice) > 0 ? num(r.item.offeredPrice) : r.marked;
  });

  // A Tubular Section Frame's nested Sections Series insert prices out as its own
  // separate synthetic item above, so its cost can be merged here into its parent's
  // own price fields - this is what every price column downstream (item list,
  // quotation, dashboard) actually displays, so merging here means none of those
  // views need their own special-case logic to add the two together.
  items.forEach(function (r) {
    if (r.item.parentId) return;
    // A Tubular item can carry more than one nested insert now (the Sections Series
    // panel, plus its own Custom Screen for Awning/Casement Windows when eligible) -
    // both share this same parentId, so every one of them gets folded in here, not
    // just the first match.
    var nestedChildren = items.filter(function (x) { return x.item.parentId === r.item.id; });
    if (nestedChildren.length) {
      nestedChildren.forEach(function (nestedChild) {
        r.chargedBase += nestedChild.chargedBase;
        r.contingency += nestedChild.contingency;
        r.labor += nestedChild.labor;
        r.markupAmt += nestedChild.markupAmt;
        r.marked += nestedChild.marked;
      });
      r.offered = num(r.item.offeredPrice) > 0 ? num(r.item.offeredPrice) : r.marked;
    }
  });

  var subtotal = enabledItems.filter(function (r) { return !r.item.parentId; }).reduce(function (a, r) { return a + r.offered; }, 0);
  var discount = Math.min(subtotal, num(project.discountAmt));
  var mobilization = num(project.mobilizationCharge);
  var net = subtotal - discount + mobilization;
  var vat = net * (num(st.vatPct) / 100);

  var meshSets = Object.keys(mpool).map(function (k) { return mpool[k]; });
  var glassSets = Object.keys(gpool).map(function (k) { return gpool[k]; });
  glassSets.sort(function (a, b) { return b.pieces.length - a.pieces.length; });
  return {
    items: items, nests: nests, glassSets: glassSets, meshSets: meshSets, meshLinear: meshLinear,
    hardMeshSheets: hardMeshSheets, jrubPool: jrubPool, pcorkPool: pcorkPool,
    totals: {
      usable: usable, scrap: scrap, materialTotal: usable + scrap,
      profilePurchased: profilePurchased, glassUsableAll: glassUsableAll, glassScrapAll: glassScrapAll,
      accAll: accAll, subtotal: subtotal, discount: discount, mobilization: mobilization, net: net, vat: vat, grand: net + vat,
      area: items.reduce(function (a, r) { return a + r.area; }, 0)
    }
  };
}
