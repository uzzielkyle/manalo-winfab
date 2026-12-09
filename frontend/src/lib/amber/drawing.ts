// Ported from the authorized AmberGold calculator.
import type { AmberDesign, AmberItem, TubularLeaf } from "./types.ts";
import { num, parseLen } from "./numeric.ts";
import { optionsFor, itemOpts, isSlider, FIXED_WINDOW_LIKE_FAMILIES } from "./options.ts";
import { AMBER_MATERIAL_BY_ID } from "./estimate.ts";
import { tubularRootTree, tubularTreeLayout, TUBULAR_THICKNESS, newTubularLeaf } from "./tubular.ts";
import { AMBER_DESIGN_BY_ID } from "./catalog.ts";
function esc(v: unknown) {
  return String(v === null || v === undefined ? "" : v).replace(/[&<>"']/g, function (c) {
    return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" } as Record<string, string>)[c];
  });
}

export function bandFracOf(d: AmberDesign, it: Pick<AmberItem, "w" | "h" | "sh" | "unit">) {
  if (!d || !d.transom) return 0;
  var u = it.unit, H = parseLen(it.h, u), sh = parseLen(it.sh, u);
  if (!H || !sh) return 0;
  // "sh" is always the operable sash height the user types in; the fixed
  // transom band is whatever height is left over, for every series alike
  var band = H - sh;
  return band > 0 && band < H ? band / H : 0;
}

export function glyphBox(w: number, h: number, max = 62) {
  var W = num(w), H = num(h);
  if (!(W > 0) || !(H > 0)) return null;
  max = max || 62;
  var min = 24, gw, gh;
  if (W >= H) { gw = max; gh = Math.max(min, Math.round(max * H / W)); }
  else { gh = max; gw = Math.max(min, Math.round(max * W / H)); }
  return { w: gw, h: gh };
}

function glassTint(name: string | undefined, white: boolean) {
  var n = String(name || "").toLowerCase(), t;
  if (/reflect|mirror|one.way/.test(n)) t = ["#A6BCC9", "#DCE8EE", "#7C93A4"];
  else if (/bronze|brown|amber/.test(n)) t = ["#C9AB8B", "#E2CDB2", "#A6825F"];
  else if (/blue/.test(n)) t = ["#84A4CB", "#ABC3E0", "#5D7CA6"];
  else if (/green/.test(n)) t = ["#A6C8B3", "#C8DED0", "#7FA48E"];
  else if (/gray|grey|smoke|tinted|black/.test(n)) t = ["#AEB5BB", "#C9CED3", "#8C939A"];
  else if (/frost|sand|acid|obscure|figure/.test(n)) t = ["#DFE7EA", "#F1F5F7", "#C6D1D6"];
  else t = ["#DCEAF3", "#EFF6FA", "#C9DEEC"];
  if (white) t = [t[2], t[0], t[2]];
  return t;
}

export function itemGlyph(
  d: AmberDesign, w: number, h: number, cfg?: string, color?: string, bandFrac = 0,
  mmW = 0, glassName?: string, french?: { on: boolean; c: number; r: number },
  frameThick = 0, perimMm = 0, panelMm = 0, nestedInfo?: AmberItem, cornerMiter = false,
): string {
  w = w || 120; h = h || 84;
  var sw = swatch(color || "White");
  var small = Math.min(w, h);
  // frame/sash proportions calibrated against the reference shop drawing, using the
  // real-world scale (mmW, the actual width this diagram represents) so both the outer
  // frame and the panel/sash frame draw at a true minimum of 50mm thick, not just a
  // fixed fraction of the diagram's pixel size. Tubular Section Frame draws its outer
  // frame at the actual selected profile's own thickness instead of the generic 50mm,
  // so picking a thicker profile visibly shows a thicker frame. perimMm/panelMm let a
  // caller override the perimeter/panel thickness assumption entirely (used when
  // rendering a nested nested-series nested design inside a Tubular frame's opening,
  // at its own specified 30mm/50mm).
  var mmScale = (mmW > 0) ? (w / mmW) : 0;
  var outerMm = (perimMm > 0) ? perimMm : (d.series === "TUBULAR" && frameThick > 0) ? frameThick
    : (d.id === "DGLASSSOBC-1") ? 15 : 50;
  var panelMmV = (panelMm > 0) ? panelMm : 50;
  var fr = mmScale > 0 ? Math.max(mmScale * outerMm, 1.8, Math.min(small * 0.05, 6)) : Math.max(1.8, Math.min(small * 0.05, 6));
  var sa = mmScale > 0 ? Math.max(mmScale * panelMmV, 1.1, Math.min(small * 0.026, 3.6)) : Math.max(1.1, Math.min(small * 0.026, 3.6));
  // Center Frame / Center Frame w/ Hole dividers are a real 45mm-thick profile, same as
  // the outer frame above - drawn using this true-scale thickness wherever a divider
  // actually sits, in the same color as the selected frame finish, not a fixed dark line.
  var cfThick = mmScale > 0 ? Math.max(mmScale * 45, 1.3) : 1.3;
  var n = Math.max(1, d.cols || d.panels || 1), rows = Math.max(1, d.rows || 1);
  var tr = d.transom || "";
  var openBottom = d.type === "Door";
  var x0 = fr, x1 = w - fr, y0 = fr, y1 = h - (openBottom ? 0 : fr);
  var sashTop = y0, sashBot = y1, band: number[] | null = null, band2: number[] | null = null;
  var bf = (bandFrac > 0.02 && bandFrac < 0.9) ? bandFrac : 0;
  if (tr === "head") { band = [y0, y0 + (y1 - y0) * (bf || 0.26)]; sashTop = band[1]; }
  if (tr === "sill") { band = [y1 - (y1 - y0) * (bf || 0.22), y1]; sashBot = band[0]; }
  if (tr === "both") {
    // When h1/h2 have been typed in, use their real top/bottom fractions instead of
    // the generic 20/20 default, so the artwork matches what was actually entered.
    var topF = 0.2, botF = 0.2;
    if (d.dualFracs && d.dualFracs.length === 2) {
      topF = Math.min(0.85, Math.max(0.05, d.dualFracs[0]));
      botF = Math.min(0.85 - topF, Math.max(0.05, d.dualFracs[1]));
    }
    band = [y0, y0 + (y1 - y0) * topF]; band2 = [y1 - (y1 - y0) * botF, y1];
    sashTop = band[1]; sashBot = band2[0];
  }
  var uid2 = "g" + Math.random().toString(36).slice(2, 7);
  var frFill = String(color) === "Wood Finish" ? 'url(#wd' + uid2 + ')' : sw.fill;
  var pale = String(color || "White") === "White";
  var edge = "#111820";
  var lwO = pale ? 1.5 : 1.1, lwS = pale ? 1.05 : 0.75, lwG = pale ? 0.8 : 0.55;
  // Draws one Center Frame / Center Frame w/ Hole divider bar in the selected frame
  // color, at the true 45mm-equivalent thickness computed above - or, for a Tubular
  // Section Frame's own divider tree, one of its own bars, optionally highlighted in
  // green while its own dimension field (below the diagram) currently has focus, so
  // it's obvious at a glance which divider a typed number actually belongs to.
  function cfBar(bx: number, by: number, bw2: number, bh2: number) {
    return '<rect x="' + bx.toFixed(1) + '" y="' + by.toFixed(1) + '" width="' + bw2.toFixed(1) + '" height="' + bh2.toFixed(1) +
      '" fill="' + frFill + '" stroke="' + edge + '" stroke-width="' + "0.6" + '"/>';
  }
  var g = '<svg viewBox="0 0 ' + w + " " + h + '" width="' + w + '" height="' + h + '" class="glyph" aria-hidden="true">' +
    '<defs><linearGradient id="' + uid2 + '" x1="0" y1="0" x2="1" y2="1">' +
    (function () {
      var t = glassTint(glassName, String(color || "White") === "White");
      return '<stop offset="0" stop-color="' + t[0] + '"/><stop offset="0.5" stop-color="' + t[1] +
        '"/><stop offset="1" stop-color="' + t[2] + '"/>';
    })() +
    "</linearGradient>" +
    (String(color) === "Wood Finish"
      ? '<pattern id="wd' + uid2 + '" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(90)">' +
        '<rect width="7" height="7" fill="#7B4A24"/>' +
        '<path d="M0 1.5h7M0 3.6h7M0 5.4h7" stroke="#5E3517" stroke-width="0.7" opacity="0.7"/>' +
        '<path d="M0 2.6h7" stroke="#9A6435" stroke-width="0.5" opacity="0.6"/></pattern>'
      : "") +
    // Fine woven cross-hatch for the Custom Screen series, standing in for the actual
    // glass gradient used everywhere else - matches the mesh look of a real screen.
    (d.series === "SCREEN"
      ? '<pattern id="mesh' + uid2 + '" width="3" height="3" patternUnits="userSpaceOnUse">' +
        '<rect width="3" height="3" fill="#ACACA4"/>' +
        '<path d="M0 0H3M0 1.5H3" stroke="#87877E" stroke-width="0.4" opacity="0.75"/>' +
        '<path d="M0 0V3M1.5 0V3" stroke="#87877E" stroke-width="0.4" opacity="0.75"/></pattern>'
      : "") + "</defs>" +
    // outer frame
    // "Glass Only" (the Glass series' own bare-pane design) draws no frame border
    // at all - there's genuinely no aluminium in this design (see buildGlassOnly()),
    // so nothing here should suggest otherwise.
    (d.id === "DGLASSONLY-1" ? "" :
    (d.series === "TUBULAR" && !openBottom ? (function () {
      // Tubular Section Frame draws its outer frame as four separate members (not
      // one single outline) so the corner style actually shows the real joint, not
      // just a decorative line on top of a plain rectangle:
      // - "Side Frame Overlap" (default): the two side members run the full height,
      //   unbroken: the top and bottom members are shorter pieces that sit between
      //   them, so the seam where a top/bottom piece's own end butts against a side
      //   member's inner face is genuinely visible, not implied.
      // - "45\u00b0 Cut Connection": all four members run their own full nominal length
      //   and are drawn as trapezoids with their ends cut on the diagonal - a top and
      //   an adjacent side member share that exact diagonal edge, so it reads as one
      //   continuous mitred seam at the corner, the standard picture-frame joint.
      // Either way, a bottom-left or bottom-right corner whose own leaf has had its
      // bottom frame segment removed (right-click a panel \u2192 "Delete bottom frame")
      // has nothing left there for the side member to meet - so that corner's own
      // side member draws with a plain square end instead of angling into a joint
      // that, in the cut list, no longer exists; and if the bottom frame is gone
      // everywhere along the bottom, the bottom member itself isn't drawn at all.
      var fx0 = 0.6, fy0 = 0.6, fx1 = w - 0.6, fy1 = h - 0.6;
      var ix0 = fx0 + fr, iy0 = fy0 + fr, ix1 = fx1 - fr, iy1 = fy1 - fr;
      function member(pts: number[][]) {
        return '<path d="M' + pts.map(function (p) { return p[0].toFixed(1) + " " + p[1].toFixed(1); }).join(" L") +
          ' Z" fill="' + frFill + '" stroke="' + edge + '" stroke-width="' + lwO + '"/>';
      }
      var ofNi = nestedInfo;
      var blHasBottom = true, brHasBottom = true, anyBottom = true;
      if (ofNi) {
        var ofThick = TUBULAR_THICKNESS[(ofNi && ofNi.frameType) || ""] || frameThick || 25;
        var ofTree = ofNi.panelTree || tubularRootTree(ofNi);
        var ofMmW = Math.max(1, parseLen(ofNi.w, (ofNi.unit || "mm")) - ofThick * 2);
        var ofMmH = Math.max(1, parseLen(ofNi.h, (ofNi.unit || "mm")) - ofThick * 2);
        var ofLay = tubularTreeLayout(ofTree, 0, 0, ofMmW, ofMmH, ofThick);
        var ofBottomLeaves = ofLay.leaves.filter(function (lf) { return lf.y + lf.h >= ofMmH - 0.5; });
        blHasBottom = ofBottomLeaves.some(function (lf) { return lf.x <= 0.5 && !lf.node.noBottomFrame; });
        brHasBottom = ofBottomLeaves.some(function (lf) { return lf.x + lf.w >= ofMmW - 0.5 && !lf.node.noBottomFrame; });
        anyBottom = ofBottomLeaves.some(function (lf) { return !lf.node.noBottomFrame; });
      }
      if (cornerMiter) {
        return (anyBottom ? member([[fx0, fy1], [ix0, iy1], [ix1, iy1], [fx1, fy1]]) : "") +
          member([[fx0, fy0], [fx1, fy0], [ix1, iy0], [ix0, iy0]]) +
          (blHasBottom ? member([[fx0, fy0], [ix0, iy0], [ix0, iy1], [fx0, fy1]])
                       : member([[fx0, fy0], [ix0, iy0], [ix0, fy1], [fx0, fy1]])) +
          (brHasBottom ? member([[fx1, fy0], [fx1, fy1], [ix1, iy1], [ix1, iy0]])
                       : member([[fx1, fy0], [fx1, fy1], [ix1, fy1], [ix1, iy0]]));
      }
      return member([[fx0, fy0], [ix0, fy0], [ix0, fy1], [fx0, fy1]]) +
        member([[fx1, fy0], [fx1, fy1], [ix1, fy1], [ix1, fy0]]) +
        member([[ix0, fy0], [ix1, fy0], [ix1, iy0], [ix0, iy0]]) +
        (anyBottom ? member([[ix0, iy1], [ix1, iy1], [ix1, fy1], [ix0, fy1]]) : "");
    })()
    : (openBottom
      ? '<path d="M0.6 ' + h + " L0.6 0.6 H" + (w - 0.6) + " V" + h + '" fill="' + frFill +
        '" stroke="' + edge + '" stroke-width="' + lwO + '"/>'
      : '<rect x="0.6" y="0.6" width="' + (w - 1.2) + '" height="' + (h - 1.2) + '" rx="1.5" fill="' + frFill +
        '" stroke="' + edge + '" stroke-width="' + lwO + '"/>')));

  function light(x: number, y: number, cw2: number, ch2: number, kind: string, idx = 0, tot = 1) {
    if (cw2 <= 2 || ch2 <= 2) return "";
    var out = "";
    // fixed lights (transom "F" cells) are just divided by the frame grid \u2014 no
    // extra sash margin \u2014 while operable sashes get their own inset border
    var inset = kind === "F" ? Math.min(sa * 0.4, 1.6) : sa;
    var gx = x + inset, gy = y + inset, gw2 = Math.max(0.5, cw2 - 2 * inset), gh2 = Math.max(0.5, ch2 - 2 * inset);
    if (kind !== "F") {
      // operable sash sits inside the opening
      out += '<rect x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + cw2.toFixed(1) +
        '" height="' + ch2.toFixed(1) + '" fill="' + frFill + '" stroke="' + edge + '" stroke-width="' + lwS + '"/>';
    }
    out += '<rect x="' + gx.toFixed(1) + '" y="' + gy.toFixed(1) + '" width="' + gw2.toFixed(1) +
      '" height="' + gh2.toFixed(1) + '" fill="' + (d.series === "SCREEN" ? "url(#mesh" + uid2 + ")" : "url(#" + uid2 + ")") + '" fill-opacity="' + (d.series === "SCREEN" ? "1" : "0.55") + '" stroke="' + edge + '" stroke-width="' + lwG + '"/>';
    if (french && french.on && kind !== "F") {
      var fcN = Math.max(1, french.c || 1), frN = Math.max(1, french.r || 1), fi;
      var fw = Math.max(1.5, sa * 0.7);
      for (fi = 1; fi < fcN; fi++) {
        var mx = gx + (gw2 / fcN) * fi - fw / 2;
        out += '<rect x="' + mx.toFixed(1) + '" y="' + gy.toFixed(1) + '" width="' + fw.toFixed(1) +
          '" height="' + gh2.toFixed(1) + '" fill="' + frFill + '" stroke="' + edge + '" stroke-width="' + lwG + '"/>';
      }
      for (fi = 1; fi < frN; fi++) {
        var my = gy + (gh2 / frN) * fi - fw / 2;
        out += '<rect x="' + gx.toFixed(1) + '" y="' + my.toFixed(1) + '" width="' + gw2.toFixed(1) +
          '" height="' + fw.toFixed(1) + '" fill="' + frFill + '" stroke="' + edge + '" stroke-width="' + lwG + '"/>';
      }
    }
    var cxm = gx + gw2 / 2, cym = gy + gh2 / 2;
    var dash = 'stroke="' + edge + '" stroke-width="0.7" stroke-dasharray="3 2" fill="none" opacity="0.75"';
    if (d.series === "SCREEN") {
      // Custom Screen panels are just mesh in a frame, not operable sashes - no
      // opening-direction indicator of any kind belongs here.
    } else if (kind === "A") {
      out += '<path d="M' + gx.toFixed(1) + " " + (gy + gh2).toFixed(1) + "L" + cxm.toFixed(1) + " " + gy.toFixed(1) +
        "L" + (gx + gw2).toFixed(1) + " " + (gy + gh2).toFixed(1) + '" ' + dash + "/>";
    } else if (kind === "C") {
      out += '<path d="M' + gx.toFixed(1) + " " + gy.toFixed(1) + "L" + (gx + gw2).toFixed(1) + " " + cym.toFixed(1) +
        "L" + gx.toFixed(1) + " " + (gy + gh2).toFixed(1) + '" ' + dash + "/>";
    } else if (kind === "S") {
      var ay = cym, aw = Math.min(gw2 * 0.42, gh2 * 0.9, 34);
      var dir = (tot > 1 && idx >= tot / 2) ? -1 : 1;
      var sx0 = dir > 0 ? (cxm - aw / 2) : (cxm + aw / 2);
      var sx1 = sx0 + dir * aw;
      var ah = Math.max(3.5, aw * 0.32);
      out += '<path d="M' + sx0.toFixed(1) + " " + ay.toFixed(1) + "L" + sx1.toFixed(1) + " " + ay.toFixed(1) +
        "M" + sx1.toFixed(1) + " " + ay.toFixed(1) + "l" + (-dir * ah).toFixed(1) + " " + (-ah).toFixed(1) +
        "M" + sx1.toFixed(1) + " " + ay.toFixed(1) + "l" + (-dir * ah).toFixed(1) + " " + ah.toFixed(1) +
        '" stroke="' + edge + '" stroke-width="' + Math.max(1.4, aw * 0.09).toFixed(2) +
        '" fill="none" stroke-linecap="round" stroke-linejoin="round" opacity="0.92"/>';
    } else if (kind === "F" && d.series === "TUBULAR" && Math.min(gw2, gh2) > 9) {
      // nestedInfo lets a caller pass a saved item's own nested-insert fields directly
      // (project item list, quotation); falls back to the live draft for the item
      // modal's own in-progress preview. The panel content is now a full divider
      // tree (see tubularTreeLayout) rather than a single box - walking it once in
      // real mm and once in this diagram's own px gives each leaf/divider both its
      // true-scale content sizing and its on-screen position together.
      var ni = nestedInfo;
      var niUnit = (ni && ni.unit) || "mm";
      var niThick = TUBULAR_THICKNESS[(ni && ni.frameType) || ""] || frameThick || 25;
      var niTree = ni ? (ni.panelTree || tubularRootTree(ni)) : newTubularLeaf("root");
      var niMmW = Math.max(1, parseLen(ni && ni.w, niUnit) - niThick * 2);
      var niMmH = Math.max(1, parseLen(ni && ni.h, niUnit) - niThick * 2);
      var niMmLay = tubularTreeLayout(niTree, 0, 0, niMmW, niMmH, niThick);
      var niPxLay = tubularTreeLayout(niTree, gx, gy, gw2, gh2, fr);
      var mmBoxFor = function (node: TubularLeaf) {
        for (var mi = 0; mi < niMmLay.leaves.length; mi++) { if (niMmLay.leaves[mi].node === node) return niMmLay.leaves[mi]; }
        return { w: niMmW, h: niMmH };
      };
      // Divider bars - cut from the exact same selected Tubular profile as the outer
      // frame, drawn at the true scaled thickness and in the same frame colour.
      niPxLay.dividers.forEach(function (dv) { out += cfBar(dv.x, dv.y, dv.w, dv.h); });
      niPxLay.leaves.forEach(function (lf) {
        var leaf = lf.node, lgx = lf.x, lgy = lf.y, lgw = lf.w, lgh = lf.h;
        if (lgw <= 1 || lgh <= 1) return;
        var lcx = lgx + lgw / 2, lcy = lgy + lgh / 2;
        // Once this leaf's own bottom frame segment has been removed, a plain Fixed
        // Glass (or still-unconfigured) opening no longer makes sense drawn as if it
        // were glazed - there's nothing holding it in from below any more - so it's
        // shown as a genuinely open void instead (erasing the shared glass tint this
        // whole cell would otherwise share), while staying fully interactive - a
        // click still opens "What's inside this frame?" the same as any other panel,
        // in case the person wants to actually place a door design there. A leaf
        // marked "No glass panel" (right-click a plain Fixed Glass leaf) draws the
        // exact same way - blank, no "F" - since there's genuinely no glass there
        // either, just for a different reason: the frame itself covers that spot and
        // it was never meant to be glazed at all. A leaf that already HAS a real
        // nested insert configured keeps showing that insert's own artwork as
        // normal, regardless of either flag - that's genuine content, not an empty
        // opening.
        // "SOBC only" (right-click a plain Fixed Glass leaf) draws the same blank
        // background as noGlassPanel/noBottomFrame above - there's genuinely no
        // glass pane there either - but labels it "SOBC" instead of leaving it
        // silent, since (unlike those two) the panel isn't actually empty: its SOBC
        // trim is still there, just with no glass filling it.
        var showEmptyOpening = (leaf.noBottomFrame || leaf.noGlassPanel || leaf.sobcOnly) && !(leaf.kind === "sections" && leaf.designId);
        if (showEmptyOpening) {
          out += '<rect x="' + lgx.toFixed(1) + '" y="' + lgy.toFixed(1) + '" width="' + lgw.toFixed(1) +
            '" height="' + lgh.toFixed(1) + '" style="fill:var(--surface);pointer-events:none"/>';
          if (leaf.sobcOnly && Math.min(lgw, lgh) > 9) {
            var bFs = Math.min(lgw, lgh) < 40 ? 8 : 12;
            out += '<text x="' + lcx.toFixed(1) + '" y="' + (lcy + (bFs < 12 ? 3 : 4.2)).toFixed(1) +
              '" text-anchor="middle" class="gl-f" style="font-size:' + bFs + 'px;pointer-events:none;font-weight:700" fill="' + sw.text + '">SOBC</text>';
          }
        } else if (leaf.kind === "sections" && leaf.designId) {
          var nd = AMBER_DESIGN_BY_ID.get(leaf.designId);
          if (nd) {
            var mmBox = mmBoxFor(leaf);
            var nestedMmW = Math.max(1, mmBox.w), nestedMmH = Math.max(1, mmBox.h);
            var ndBandFrac = bandFracOf(nd, { sh: parseLen(leaf.sh, niUnit), w: nestedMmW, h: nestedMmH, unit: "mm" });
            var ndGlyph = nd;
            if (nd.allFixed && nd.rows && nd.rows > 1 && nestedMmH) {
              var ndRExplicit = 0, ndRMissing = [], ndRVals = [];
              for (var ndRhi = 1; ndRhi < nd.rows; ndRhi++) {
                var ndRVal = parseLen(leaf[`h${ndRhi}` as keyof TubularLeaf], niUnit) || 0;
                if (ndRVal > 0) { ndRVals[ndRhi] = ndRVal; ndRExplicit += ndRVal; }
                else ndRMissing.push(ndRhi);
              }
              ndRMissing.push(nd.rows);
              var ndRShare = Math.max(0, nestedMmH - ndRExplicit) / ndRMissing.length;
              var ndRowFracs = [];
              for (var ndRhi2 = 1; ndRhi2 <= nd.rows; ndRhi2++) {
                ndRowFracs.push((ndRVals[ndRhi2] === undefined ? ndRShare : ndRVals[ndRhi2]) / nestedMmH);
              }
              ndGlyph = Object.assign({}, ndGlyph, { rowFracs: ndRowFracs });
            }
            var ndAv = optionsFor(nd);
            if (ndAv.dualH && nestedMmH) {
              var ndH1 = parseLen(leaf.h1, niUnit) || 0, ndH2 = parseLen(leaf.h2, niUnit) || 0;
              if (!ndH1 && !ndH2) { ndH1 = nestedMmH / 3; ndH2 = nestedMmH / 3; }
              else if (!ndH1) { ndH1 = Math.max(0, (nestedMmH - ndH2) / 2); }
              else if (!ndH2) { ndH2 = Math.max(0, (nestedMmH - ndH1) / 2); }
              var ndTop = Math.max(0, nestedMmH - ndH1 - ndH2);
              ndGlyph = Object.assign({}, ndGlyph, { dualFracs: [ndTop / nestedMmH, ndH2 / nestedMmH] });
            }
            if (nd.layout === "Mix" && nestedMmW) {
              var ndW1mm = parseLen(leaf.w1, niUnit) || Math.max(0, nestedMmW - 60) / 3;
              ndGlyph = Object.assign({}, ndGlyph, { mixW1Frac: ndW1mm / nestedMmW });
            }
            var ndSvg = itemGlyph(ndGlyph, lgw, lgh, leaf.cfgN, color, ndBandFrac, nestedMmW, AMBER_MATERIAL_BY_ID.get(leaf.glassId ?? "")?.name ?? glassName,
              { on: isSlider(nd) && leaf.panelType === "french", c: Math.max(1, Math.min(6, num(leaf.frenchCols) || 2)), r: Math.max(1, Math.min(8, num(leaf.frenchRows) || 3)) },
              0, 30, 50);
            out += '<svg x="' + lgx.toFixed(1) + '" y="' + lgy.toFixed(1) + '" width="' + lgw.toFixed(1) +
              '" height="' + lgh.toFixed(1) + '" viewBox="0 0 ' + lgw.toFixed(1) + " " + lgh.toFixed(1) +
              '" style="pointer-events:none">' + ndSvg + "</svg>";
          } else {
            var sFs = Math.min(lgw, lgh) < 40 ? 9 : 14;
            out += '<text x="' + lcx.toFixed(1) + '" y="' + (lcy + (sFs < 12 ? 3.2 : 4.5)).toFixed(1) +
              '" text-anchor="middle" class="gl-f" style="font-size:' + sFs + 'px;pointer-events:none' + (sFs < 12 ? '' : ';font-weight:700') + '" fill="' + sw.text + '">S</text>';
          }
        } else if (Math.min(lgw, lgh) > 9) {
          var tFs = Math.min(lgw, lgh) < 40 ? 9 : 14;
          out += '<text x="' + lcx.toFixed(1) + '" y="' + (lcy + (tFs < 12 ? 3.2 : 4.5)).toFixed(1) +
            '" text-anchor="middle" class="gl-f" style="font-size:' + tFs + 'px;pointer-events:none' + (tFs < 12 ? '' : ';font-weight:700') + '" fill="' + sw.text + '">F</text>';
        }
        // Interactive hit target for this leaf - a plain click opens "What's inside
        // this frame?" for just this box; dragging a line across it (handled by the
        // raw mousedown/mousemove/mouseup listeners, not this declarative data-act)
        // splits it into two new boxes instead. Right-click still offers Edit/Clear.
        out += '<rect x="' + lgx.toFixed(1) + '" y="' + lgy.toFixed(1) + '" width="' + lgw.toFixed(1) +
          '" height="' + lgh.toFixed(1) + '" class="tleaf-hit" fill="transparent" data-ctx="tubular.panel" data-tleaf="' + esc(leaf.id) +
          '" data-tleaf-kind="leaf" data-tdiv-role="leaf" data-tdx="' + lgx.toFixed(1) + '" data-tdy="' + lgy.toFixed(1) +
          '" data-tdw="' + lgw.toFixed(1) + '" data-tdh="' + lgh.toFixed(1) + '" style="cursor:crosshair"/>';
        // Bottom tubular frame segment - only a leaf whose own box actually reaches
        // the frame's bottom edge gets one, since it's specifically that leaf's own
        // share of the outer bottom rail (between whichever dividers or outer sides
        // bound it) that a right-click here can remove - useful for a door opening
        // that doesn't want a sill bar in the way. Once removed, this leaf's own box
        // (and any vertical divider that bounds it) already extends down to fill the
        // reclaimed space on its own - see tubularTreeLayout - so there's no gap left
        // to draw here; just a faint dashed line marking where the rail used to sit,
        // for reference.
        if (lf.y + lf.h >= gy + gh2 - 0.5) {
          var bsPad = 3;
          out += '<rect x="' + lgx.toFixed(1) + '" y="' + (y1 - bsPad).toFixed(1) + '" width="' + lgw.toFixed(1) +
            '" height="' + (h - y1 + bsPad).toFixed(1) + '" class="tleaf-hit" fill="transparent" data-ctx="tubular.panel" data-tleaf="' + esc(leaf.id) +
            '" data-tleaf-kind="bottomseg" style="cursor:pointer"/>';
          if (leaf.noBottomFrame) {
            out += '<path d="M' + lgx.toFixed(1) + " " + y1.toFixed(1) + "H" + (lgx + lgw).toFixed(1) + '" stroke="' + edge +
              '" stroke-width="0.6" stroke-dasharray="2 2" opacity="0.45" style="pointer-events:none"/>';
          }
        }
      });
      // Divider hit targets - a slightly fatter invisible band on top of each visible
      // bar so a right-click ("Delete divider") is easy to land even on a thin
      // profile. The same rect is also draggable (see the mousedown/mousemove/mouseup
      // listeners), using data-tbx/tby/tbw/tbh (the parent box's own bounds, in this
      // same diagram's own px coordinate space) to work out a new position on drop.
      niPxLay.dividers.forEach(function (dv) {
        var pad = 3;
        var hx = dv.orient === "v" ? dv.x - pad : dv.x, hy = dv.orient === "h" ? dv.y - pad : dv.y;
        var hw = dv.orient === "v" ? dv.w + pad * 2 : dv.w, hh = dv.orient === "h" ? dv.h + pad * 2 : dv.h;
        out += '<rect x="' + hx.toFixed(1) + '" y="' + hy.toFixed(1) + '" width="' + hw.toFixed(1) + '" height="' + hh.toFixed(1) +
          '" class="tleaf-hit" fill="transparent" data-ctx="tubular.panel" data-tleaf="' + esc(dv.node.id) + '" data-tleaf-kind="divider" data-tdir="' + dv.orient +
          '" data-tbx="' + dv.boxX.toFixed(1) + '" data-tby="' + dv.boxY.toFixed(1) + '" data-tbw="' + dv.boxW.toFixed(1) + '" data-tbh="' + dv.boxH.toFixed(1) +
          '" style="cursor:' + (dv.orient === "v" ? "col-resize" : "row-resize") + '"/>';
      });
    } else if (kind === "F" && d.series !== "SCREEN" && Math.min(gw2, gh2) > 9) {
      var fFontSize = small < 150 ? 9 : 14;
      out += '<text x="' + cxm.toFixed(1) + '" y="' + (cym + (small < 150 ? 3.2 : 4.5)).toFixed(1) +
        '" text-anchor="middle" class="gl-f" style="font-size:' + fFontSize + 'px' + (small < 150 ? '' : ';font-weight:700') + '" fill="' + sw.text + '">F</text>';
    }
    return out;
  }

  // Mixed layout: fixed band(s) across the top and/or bottom, and a main row with a
  // fixed center panel flanked by one or more stacked casements on each side - drawn
  // directly from the design's own mix parameters rather than the usual uniform grid.
  if (d.layout === "Mix") {
    var mTop = d.mixTopBands || 0, mBot = d.mixBottomBands || 0, mFlank = d.mixFlankRows || 1;
    var mSides = (mTop ? 1 : 0) + (mBot ? 1 : 0);
    var topFrac = mTop ? (mSides === 2 ? 0.24 : 0.32) : 0;
    var botFrac = mBot ? (mSides === 2 ? 0.24 : 0.32) : 0;
    var mTopY = y0 + (y1 - y0) * topFrac, mBotY = y1 - (y1 - y0) * botFrac;
    var mi;
    // Flank column width comes from the item's own w1 input when present, instead of
    // the fixed one-third default, so the drawn columns match what was typed in.
    var mFlankFrac = ((d.mixW1Frac || 0) > 0.03 && (d.mixW1Frac || 0) < 0.45) ? (d.mixW1Frac || 0) : (1 / 3);
    var mFlankW = (x1 - x0) * mFlankFrac, mCenterW = (x1 - x0) - mFlankW * 2;
    var mRowH = mBotY - mTopY, mFlankH = mRowH / mFlank;
    // Fixed lights (the top/bottom band and the wide center panel) have little frame of
    // their own around the glass, so they're drawn first; the Center Frame / Center
    // Frame w/ Hole dividers go on top of those fixed edges, and the flanking
    // casement(s) - which do have a real sash frame - go on top of the dividers again,
    // so each side shows whichever material actually has something to overlap with.
    // When a band has exactly 3 fixed lights, its own divisions line up with the main
    // row's own three columns (flank/center/flank) - it's drawn using those same
    // widths instead of splitting into equal thirds, so the cell boundaries actually
    // line up with the main vertical divider passing through them.
    var topAligned = mTop === 3, botAligned = mBot === 3;
    var tbw = 0, bbw = 0;
    if (mTop) {
      if (topAligned) {
        g += light(x0, y0, mFlankW, mTopY - y0, "F") + light(x0 + mFlankW, y0, mCenterW, mTopY - y0, "F") +
          light(x0 + mFlankW + mCenterW, y0, mFlankW, mTopY - y0, "F");
      } else {
        tbw = (x1 - x0) / mTop;
        for (mi = 0; mi < mTop; mi++) g += light(x0 + tbw * mi, y0, tbw, mTopY - y0, "F");
      }
    }
    if (mBot) {
      if (botAligned) {
        g += light(x0, mBotY, mFlankW, y1 - mBotY, "F") + light(x0 + mFlankW, mBotY, mCenterW, y1 - mBotY, "F") +
          light(x0 + mFlankW + mCenterW, mBotY, mFlankW, y1 - mBotY, "F");
      } else {
        bbw = (x1 - x0) / mBot;
        for (mi = 0; mi < mBot; mi++) g += light(x0 + bbw * mi, mBotY, bbw, y1 - mBotY, "F");
      }
    }
    g += light(x0 + mFlankW, mTopY, mCenterW, mRowH, "F");
    var vTopY = topAligned ? y0 : mTopY, vBotY = botAligned ? y1 : mBotY;
    g += cfBar(x0 + mFlankW - cfThick / 2, vTopY, cfThick, vBotY - vTopY);
    g += cfBar(x0 + mFlankW + mCenterW - cfThick / 2, vTopY, cfThick, vBotY - vTopY);
    if (mTop) g += cfBar(x0, mTopY - cfThick / 2, x1 - x0, cfThick);
    if (mBot) g += cfBar(x0, mBotY - cfThick / 2, x1 - x0, cfThick);
    // A band with more than one fixed light also has its own internal vertical
    // divider between those lights - both sides are fixed glass, so the divider draws
    // on top of them the same way as the boundary dividers just above. Not drawn when
    // aligned, since the main divider already runs through in that case.
    if (mTop > 1 && !topAligned) { for (mi = 1; mi < mTop; mi++) g += cfBar(x0 + tbw * mi - cfThick / 2, y0, cfThick, mTopY - y0); }
    if (mBot > 1 && !botAligned) { for (mi = 1; mi < mBot; mi++) g += cfBar(x0 + bbw * mi - cfThick / 2, mBotY, cfThick, y1 - mBotY); }
    for (var fside = 0; fside < 2; fside++) {
      var fx = fside === 0 ? x0 : x0 + mFlankW + mCenterW;
      for (var fr2 = 0; fr2 < mFlank; fr2++) g += light(fx, mTopY + mFlankH * fr2, mFlankW, mFlankH, "C");
    }
    return g + "</svg>";
  }

  var cw = (x1 - x0) / n, i, rr;
  var slide = (d.family === "Sliding Window" || d.family === "Sliding Door");
  var lap = slide ? Math.min(cw * 0.05, sa * 0.9) : 0;   // sashes meet with a slight, clean overlap
  var bn = Math.max(1, d.bandCols || n), bw = (x1 - x0) / bn;
  // Where a transom band has more than one fixed light, its own internal vertical
  // divider and the horizontal divider separating it from the main row below are both
  // real Center Frame / Center Frame w/ Hole material. The band segments themselves are
  // always fixed lights with little frame of their own, so they're drawn first and the
  // dividers go on top of their edges, same as the Special Mix layout's fixed panels.
  [band, band2].forEach(function (bd) {
    if (!bd) return;
    for (i = 0; i < bn; i++) g += light(x0 + bw * i, bd[0], bw, bd[1] - bd[0], "F");
  });
  if (bn > 1) {
    [band, band2].forEach(function (bd) {
      if (!bd) return;
      var edgeY = bd === band ? bd[1] : bd[0];
      g += cfBar(x0, edgeY - cfThick / 2, x1 - x0, cfThick);
      for (var bk = 1; bk < bn; bk++) {
        var bx = x0 + bw * bk;
        g += cfBar(bx - cfThick / 2, bd[0], cfThick, bd[1] - bd[0]);
      }
    });
  }
  var cfgArr = String(cfg || "").split("|").map(function (x) { return x.trim().toUpperCase(); });
  var hasCfg = cfgArr.length > 1;
  var rh = (sashBot - sashTop) / rows;
  // Fixed-panel grids with custom per-row heights (h1, h2...) draw each row at its own
  // actual proportional height instead of splitting the grid evenly, so the artwork
  // matches the real cut list.
  var rowFracs = (d.rowFracs && d.rowFracs.length === rows) ? d.rowFracs : null;
  var rowY = [sashTop];
  for (var rfi = 0; rfi < rows; rfi++) {
    rowY.push(rowY[rfi] + (rowFracs ? rowFracs[rfi] * (sashBot - sashTop) : rh));
  }
  // "Fixed Window" and "Fix" share this exact behaviour, and so do the Glass
  // series' own two designs - a plain, undivided pane, held either by nothing at
  // all or by an SOBC trim - which have their own family names precisely so each
  // shows as its own separate choice in the Design Template dropdown, rather than
  // collapsing into one shared "Fixed Window" entry the way, say, two window sizes
  // within the same family normally would.
  var kind = d.allFixed || FIXED_WINDOW_LIKE_FAMILIES.indexOf(d.family) !== -1 ? "F" : (d.opening || "S");
  // Internal Center Frame (horizontal) / Center Frame w/ Hole (vertical) dividers
  // between panels in the main grid - not drawn for sliding windows/doors, where
  // adjacent sashes just meet edge to edge rather than being separated by this profile.
  // Fixed panels have little frame of their own, so they draw first (dividers overlap
  // their edges); any operable panel draws last (its own frame overlaps the divider).
  function drawCell(rr2: number, i2: number) {
    var rowH2 = rowY[rr2 + 1] - rowY[rr2];
    var cellKind = kind;
    if (hasCfg && cfgArr[i2] === "F") cellKind = "F";
    var lx = x0 + cw * i2, lw = cw;
    if (lap && n > 1) {
      // sashes pair up (0,1) (2,3) ... and overlap only at the seam within each
      // pair, split evenly so both panels of the pair stay the same width;
      // the boundary between pairs (the true centre on a 4-panel unit) stays
      // a plain single divider
      var half = lap / 2;
      if (i2 % 2 === 1) { lx -= half; lw += half; }
      if (i2 % 2 === 0 && i2 < n - 1) { lw += half; }
    }
    return { svg: light(lx, rowY[rr2], lw, rowH2, cellKind, i2, n), isF: cellKind === "F" };
  }
  var cellsF = "", cellsOther = "";
  for (rr = 0; rr < rows; rr++) {
    for (i = 0; i < n; i++) {
      var cellOut = drawCell(rr, i);
      if (cellOut.isF) cellsF += cellOut.svg; else cellsOther += cellOut.svg;
    }
  }
  g += cellsF;
  if (!slide && (n > 1 || rows > 1)) {
    if (n > 1) {
      for (var dvi = 1; dvi < n; dvi++) {
        var dvx = x0 + cw * dvi;
        g += cfBar(dvx - cfThick / 2, sashTop, cfThick, sashBot - sashTop);
      }
    }
    if (rows > 1) {
      for (var dhi = 1; dhi < rows; dhi++) {
        g += cfBar(x0, rowY[dhi] - cfThick / 2, x1 - x0, cfThick);
      }
    }
  }
  g += cellsOther;
  return g + "</svg>";
}

const COLOR_SWATCH: Record<string, { fill: string; text: string; edge: string }> = {
  "White": { fill: "#E9ECEF", text: "#17222E", edge: "#B9C1CA" },
  "Analok(PCB)": { fill: "#663D14", text: "#F3E4D2", edge: "#40260C" },
  "Black": { fill: "#2A2E33", text: "#F2F4F6", edge: "#15181B" },
  "Gray": { fill: "#8B939B", text: "#12181E", edge: "#6E767E" },
  "Wood Finish": { fill: "#7B4A24", text: "#FDF3E9", edge: "#5C3517" }
};

function swatch(color: string) {
  return (Object.hasOwn(COLOR_SWATCH, color) ? COLOR_SWATCH[color] : undefined) || { fill: "var(--steel)", text: "#fff", edge: "var(--ink)" };
}

/** Adapt the saved dimensions to the elevation's fractional bands and rows. */
export function amberDrawing(item: AmberItem, size: number) {
  const design = AMBER_DESIGN_BY_ID.get(item.designId);
  const width = parseLen(item.w, item.unit);
  const height = parseLen(item.h, item.unit);
  const box = glyphBox(width, height, size);
  if (!design || !box) return "";
  const glyph = { ...design };
  const options = itemOpts(item, design);
  if (design.allFixed && design.rows && design.rows > 1) {
    const entered = Array.from({ length: design.rows }, (_, i) =>
      i === design.rows! - 1 ? 0 : Math.max(0, parseLen(item[`h${i + 1}` as keyof AmberItem], item.unit)));
    const remaining = Math.max(0, height - entered.reduce((sum, value) => sum + value, 0));
    const share = remaining / entered.filter((value) => !value).length;
    glyph.rowFracs = entered.map((value) => (value || share) / height);
  }
  if (options.av.dualH) {
    let middle = parseLen(item.h1, item.unit), bottom = parseLen(item.h2, item.unit);
    if (!middle && !bottom) middle = bottom = height / 3;
    else if (!middle) middle = Math.max(0, height - bottom) / 2;
    else if (!bottom) bottom = Math.max(0, height - middle) / 2;
    glyph.dualFracs = [Math.max(0, height - middle - bottom) / height, bottom / height];
  }
  if (design.layout === "Mix") glyph.mixW1Frac = (parseLen(item.w1, item.unit) || Math.max(0, width - 60) / 3) / width;
  return itemGlyph(
    glyph, box.w, box.h, options.cfg, item.color, bandFracOf(design, item), width,
    AMBER_MATERIAL_BY_ID.get(item.glassId)?.name, { on: options.panelType === "french", c: options.fc, r: options.fr },
    TUBULAR_THICKNESS[item.frameType ?? ""] || 25, 0, 0, item, item.cornerConnection === "miter",
  );
}
