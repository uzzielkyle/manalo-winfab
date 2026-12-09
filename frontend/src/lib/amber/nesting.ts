// Ported from the authorized AmberGold calculator.
export interface BarCut { len: number; tag: string; label: string }
export interface AmberBar { cuts: BarCut[]; remaining: number; over: boolean }
export interface SheetInput { w: number; h: number; tag?: string; label?: string }
interface Rect { x: number; y: number; w: number; h: number }
interface SheetCandidate extends SheetInput { sw: number; sh: number; lockRot?: number }
export interface SheetPlacement extends Rect { rot: number; tag?: string; label?: string; over?: boolean }
export interface Sheet { placed: SheetPlacement[]; used: number; over?: boolean }
interface ShelfSheet extends Sheet { y: number; shelves: { x: number; y: number; h: number }[] }
interface Packing { score: number; sheets: Sheet[] }
export interface GuillotineCut { n: number; vertical: boolean; pos: number; from: number; to: number }

function shelfNest(pieces: SheetInput[], SW: number, SH: number, kerf: number): Sheet[] {
  var list = pieces.map(function (p) { return { w: p.w, h: p.h, tag: p.tag, label: p.label }; });
  list.sort(function (a, b) { return (b.h - a.h) || (b.w - a.w); });
  var sheets: ShelfSheet[] = [];
  list.forEach(function (p) {
    var done = false, si, li, o;
    for (si = 0; si < sheets.length && !done; si++) {
      var sh = sheets[si];
      for (li = 0; li < sh.shelves.length && !done; li++) {
        var lv = sh.shelves[li];
        var opts = [[p.w, p.h, 0], [p.h, p.w, 1]];
        for (var oi = 0; oi < 2 && !done; oi++) {
          o = opts[oi];
          if (o[1] <= lv.h && lv.x + o[0] + (lv.x ? kerf : 0) <= SW) {
            var x = lv.x + (lv.x ? kerf : 0);
            sh.placed.push({ x: x, y: lv.y, w: o[0], h: o[1], tag: p.tag, label: p.label, rot: o[2] });
            lv.x = x + o[0]; sh.used += o[0] * o[1]; done = true;
          }
        }
      }
      if (!done) {
        var fit = null, op2 = [[p.w, p.h, 0], [p.h, p.w, 1]];
        for (var k2 = 0; k2 < 2 && !fit; k2++) {
          if (op2[k2][0] <= SW && sh.y + op2[k2][1] + (sh.y ? kerf : 0) <= SH) fit = op2[k2];
        }
        if (fit) {
          var yy = sh.y + (sh.y ? kerf : 0);
          sh.shelves.push({ y: yy, h: fit[1], x: fit[0] });
          sh.placed.push({ x: 0, y: yy, w: fit[0], h: fit[1], tag: p.tag, label: p.label, rot: fit[2] });
          sh.y = yy + fit[1]; sh.used += fit[0] * fit[1]; done = true;
        }
      }
    }
    if (!done) {
      var o2 = (p.w <= SW && p.h <= SH) ? [p.w, p.h, 0] : [p.h, p.w, 1];
      sheets.push({ shelves: [{ y: 0, h: o2[1], x: o2[0] }],
        placed: [{ x: 0, y: 0, w: o2[0], h: o2[1], tag: p.tag, label: p.label, rot: o2[2] }],
        used: o2[0] * o2[1], y: o2[1] });
    }
  });
  return sheets;
}

function mrSplit(fr: Rect, r: Rect) {
  if (r.x >= fr.x + fr.w - 1e-9 || r.x + r.w <= fr.x + 1e-9 ||
      r.y >= fr.y + fr.h - 1e-9 || r.y + r.h <= fr.y + 1e-9) return [fr];
  var out = [];
  if (r.x > fr.x + 1e-9) out.push({ x: fr.x, y: fr.y, w: r.x - fr.x, h: fr.h });
  if (r.x + r.w < fr.x + fr.w - 1e-9) out.push({ x: r.x + r.w, y: fr.y, w: fr.x + fr.w - (r.x + r.w), h: fr.h });
  if (r.y > fr.y + 1e-9) out.push({ x: fr.x, y: fr.y, w: fr.w, h: r.y - fr.y });
  if (r.y + r.h < fr.y + fr.h - 1e-9) out.push({ x: fr.x, y: r.y + r.h, w: fr.w, h: fr.y + fr.h - (r.y + r.h) });
  return out;
}

function mrPrune(list: Rect[]) {
  var out: Rect[] = [];
  list.forEach(function (a) {
    if (a.w < 1 || a.h < 1) return;
    for (var i = 0; i < list.length; i++) {
      var b = list[i];
      if (b === a) continue;
      if (a.x >= b.x - 1e-9 && a.y >= b.y - 1e-9 &&
          a.x + a.w <= b.x + b.w + 1e-9 && a.y + a.h <= b.y + b.h + 1e-9 &&
          (b.w * b.h > a.w * a.h || (b.w * b.h === a.w * a.h && i < list.indexOf(a)))) return;
    }
    out.push(a);
  });
  return out;
}

function mrPackSheet(pool: SheetCandidate[], SW: number, SH: number) {
  var free = [{ x: 0, y: 0, w: SW, h: SH }], placed: SheetPlacement[] = [];
  for (;;) {
    var best = null;
    for (var i = 0; i < pool.length; i++) {
      var p = pool[i];
      var opts = p.lockRot === 0 ? [[p.w, p.h, 0]] : p.lockRot === 1 ? [[p.h, p.w, 1]] : [[p.w, p.h, 0], [p.h, p.w, 1]];
      for (var f = 0; f < free.length; f++) {
        var fr = free[f];
        for (var o = 0; o < opts.length; o++) {
          var ow = opts[o][0], oh = opts[o][1];
          if (ow > fr.w + 1e-9 || oh > fr.h + 1e-9) continue;
          var ss = Math.min(fr.w - ow, fr.h - oh), ls = Math.max(fr.w - ow, fr.h - oh);
          if (!best || ss < best.ss - 1e-9 || (Math.abs(ss - best.ss) < 1e-9 && ls < best.ls - 1e-9)) {
            best = { i: i, x: fr.x, y: fr.y, w: ow, h: oh, rot: opts[o][2], ss: ss, ls: ls };
          }
        }
      }
    }
    if (!best) break;
    var pc = pool.splice(best.i, 1)[0];
    placed.push({ x: best.x, y: best.y, w: best.w, h: best.h, rot: best.rot, tag: pc.tag, label: pc.label });
    var rect = { x: best.x, y: best.y, w: best.w, h: best.h }, nf: Rect[] = [];
    free.forEach(function (fr2) { nf = nf.concat(mrSplit(fr2, rect)); });
    free = mrPrune(nf);
  }
  return placed;
}

export function nestGlass(pieces: SheetInput[], SW: number, SH: number): Sheet[] {
  var base: SheetCandidate[] = pieces.map(function (p) {
    // normalise a sort key so two pieces of the same physical size always group
    // together regardless of which side was entered as "width" \u2014 without this,
    // identical pieces can get placed in different rotations and fragment the sheet
    return { w: p.w, h: p.h, tag: p.tag, label: p.label, sw: Math.max(p.w, p.h), sh: Math.min(p.w, p.h) };
  });
  var fits: SheetCandidate[] = [], over: SheetCandidate[] = [];
  base.forEach(function (p) {
    if ((p.w <= SW && p.h <= SH) || (p.h <= SW && p.w <= SH)) fits.push(p); else over.push(p);
  });
  var orders: ((a: SheetCandidate, b: SheetCandidate) => number)[] = [
    function (a, b) { return (b.w * b.h) - (a.w * a.h); },
    function (a, b) { return (b.sw - a.sw) || (b.sh - a.sh); },
    function (a, b) { return (b.sh - a.sh) || (b.sw - a.sw); },
    function (a, b) { return (b.sw - a.sw) || (b.sh - a.sh) || (b.h - a.h); },
    function (a, b) { return (b.w + b.h) - (a.w + a.h); }
  ];
  var best: Packing | null = null;
  function tryPack(poolIn: SheetCandidate[]): Packing | null {
    var sheets: Sheet[] = [], pool = poolIn, guard = 0;
    while (pool.length && guard++ < 400) {
      var placed = mrPackSheet(pool, SW, SH);
      if (!placed.length) break;
      var used = 0;
      placed.forEach(function (q) { used += q.w * q.h; });
      sheets.push({ placed: placed, used: used });
    }
    if (pool.length) return null;
    var last = sheets.length ? sheets[sheets.length - 1].used : 0;
    // Rotating a piece never changes how much area it uses, so "used area" alone
    // can't tell a tidy layout from a fragmented one when two packings tie on it
    // (e.g. two identical pieces placed in mismatched rotations vs matching ones).
    // Break that tie by how tightly the last sheet's pieces cluster together \u2014
    // a smaller bounding box around the placed pieces means less scattered waste.
    var boundArea = 0;
    if (sheets.length) {
      var lp = sheets[sheets.length - 1].placed;
      var minX = Infinity, minY = Infinity, maxX = 0, maxY = 0;
      lp.forEach(function (q) {
        minX = Math.min(minX, q.x); minY = Math.min(minY, q.y);
        maxX = Math.max(maxX, q.x + q.w); maxY = Math.max(maxY, q.y + q.h);
      });
      boundArea = (maxX - minX) * (maxY - minY);
    }
    var sheetArea = SW * SH || 1;
    // Normalise both tie-breakers to 0-1 fractions of the sheet's area first, so
    // their relative sizes can't ever outweigh the primary "fewest sheets" rule.
    var utilFrac = last / sheetArea, boundFrac = boundArea / sheetArea;
    // A layout that isn't guillotine-cuttable isn't actually something a glazier can
    // cut - real glass only ever gets a straight, full-length cut, never an L-shaped
    // or partial one - so no matter how little waste it looks like it has on paper,
    // it's not a usable plan and always loses to one that is. This is checked last
    // (it's the most expensive check) and only changes the outcome on the rare
    // layouts general rectangle-packing can produce that a straight-cut sequence
    // can't fully unpick.
    var guillotineOk = sheets.every(function (sh) { return isGuillotineCuttable(sh.placed, SW, SH); });
    var score = (guillotineOk ? 0 : 1e18) + sheets.length * 1e12 - utilFrac * 1e9 + boundFrac * 1e6;
    return { score: score, sheets: sheets };
  }
  orders.forEach(function (cmp) {
    var pool = fits.slice().sort(cmp);
    var res = tryPack(pool);
    if (res && (!best || res.score < best.score)) best = res;
  });
  // Two or more pieces that are the same physical size but were entered at
  // different orientations (e.g. one item "wide", another "tall") can otherwise
  // get placed in mismatched rotations by the greedy best-fit search, fragmenting
  // the sheet even though a matching, tidier layout would fit the same pieces.
  // Explicitly try locking every same-shape group to a single orientation \u2014 both
  // ways \u2014 and keep the result only if it actually packs tighter.
  var shapeGroups: Record<string, SheetCandidate[]> = {};
  fits.forEach(function (p) {
    var key = p.sw + "x" + p.sh;
    (shapeGroups[key] = shapeGroups[key] || []).push(p);
  });
  var multiShapeKeys = Object.keys(shapeGroups).filter(function (k) { return shapeGroups[k].length > 1; });
  if (multiShapeKeys.length) {
    [0, 1].forEach(function (lockRot) {
      orders.forEach(function (cmp) {
        var pool = fits.slice().sort(cmp).map(function (p) {
          var key = p.sw + "x" + p.sh;
          if (multiShapeKeys.indexOf(key) < 0) return p;
          var q: SheetCandidate = { w: p.w, h: p.h, tag: p.tag, label: p.label, sw: p.sw, sh: p.sh };
          q.lockRot = lockRot === 0 ? (p.w >= p.h ? 0 : 1) : (p.w >= p.h ? 1 : 0);
          return q;
        });
        var res = tryPack(pool);
        if (res && (!best || res.score < best.score)) best = res;
      });
    });
  }
  // the shelf packer still wins on some shapes - keep whichever nests tighter. It's
  // always guillotine-cuttable by construction (each shelf is itself a full-width
  // strip, cut off first; pieces within a shelf are then separated by straight cuts
  // running the shelf's own height) so it never needs the same check MaxRects does.
  var shelf = shelfNest(fits, SW, SH, 0);
  if (shelf && shelf.length) {
    var sUsed = shelf.length ? shelf[shelf.length - 1].used : 0;
    var sScore = shelf.length * 1e12 - (sUsed / (SW * SH || 1)) * 1e9;
    if (!best || sScore < (best as Packing).score) best = { score: sScore, sheets: shelf };
  }
  var out = (best as Packing | null)?.sheets ?? [];
  over.forEach(function (p) {
    out.push({ placed: [{ x: 0, y: 0, w: Math.min(p.w, SW), h: Math.min(p.h, SH), rot: 0, tag: p.tag, label: p.label, over: true }],
      used: 0, over: true });
  });
  return out;
}

function isGuillotineCuttable(placed: Rect[], SW: number, SH: number) {
  var EPS = 0.5;
  function recurse(rx: number, ry: number, rw: number, rh: number, pieces: Rect[]): boolean {
    if (pieces.length <= 1) return true;
    var xs: Record<number, number> = {}, ys: Record<number, number> = {};
    pieces.forEach(function (p) { xs[p.x] = 1; xs[p.x + p.w] = 1; ys[p.y] = 1; ys[p.y + p.h] = 1; });
    var xCandidates = Object.keys(xs).map(Number).filter(function (x) { return x > rx + EPS && x < rx + rw - EPS; });
    var yCandidates = Object.keys(ys).map(Number).filter(function (y) { return y > ry + EPS && y < ry + rh - EPS; });
    for (var i = 0; i < xCandidates.length; i++) {
      var c = xCandidates[i];
      var side1 = pieces.filter(function (p) { return p.x + p.w <= c + EPS; });
      var side2 = pieces.filter(function (p) { return p.x >= c - EPS; });
      if (side1.length && side2.length && side1.length + side2.length === pieces.length) {
        return recurse(rx, ry, c - rx, rh, side1) && recurse(c, ry, rx + rw - c, rh, side2);
      }
    }
    for (var j = 0; j < yCandidates.length; j++) {
      var c2 = yCandidates[j];
      var s1 = pieces.filter(function (p) { return p.y + p.h <= c2 + EPS; });
      var s2 = pieces.filter(function (p) { return p.y >= c2 - EPS; });
      if (s1.length && s2.length && s1.length + s2.length === pieces.length) {
        return recurse(rx, ry, rw, c2 - ry, s1) && recurse(rx, c2, rw, ry + rh - c2, s2);
      }
    }
    return false;
  }
  return recurse(0, 0, SW, SH, placed);
}

export function guillotineSequence(placed: Rect[], SW: number, SH: number) {
  var EPS = 0.5, steps: GuillotineCut[] = [], n = 0;
  function recurse(rx: number, ry: number, rw: number, rh: number, pieces: Rect[]) {
    if (!pieces.length) return;
    // Whatever group of pieces landed in this region, they very often don't reach
    // all the way to its own right and/or bottom edge - that's a strip of pure,
    // empty waste along that edge with no piece anywhere in it (this is true at
    // every level, not just once a single piece is left - a whole row or column
    // can share one margin together, same as an individual piece can have its
    // own). Trim that off first, in one or two straight cuts, before working out
    // how to divide up the pieces themselves - a real cutter faces the exact same
    // situation, since whatever's in front of them almost always includes some
    // plain leftover margin beyond the last piece that still has to be cut away.
    var maxX = 0, maxY = 0;
    pieces.forEach(function (p) { maxX = Math.max(maxX, p.x + p.w); maxY = Math.max(maxY, p.y + p.h); });
    var rightGap = (rx + rw) - maxX > EPS, bottomGap = (ry + rh) - maxY > EPS;
    if (rightGap) { n++; steps.push({ n: n, vertical: true, pos: maxX, from: ry, to: ry + rh }); rw = maxX - rx; }
    if (bottomGap) { n++; steps.push({ n: n, vertical: false, pos: maxY, from: rx, to: rx + rw }); rh = maxY - ry; }
    if (pieces.length <= 1) return;
    var xs: Record<number, number> = {}, ys: Record<number, number> = {};
    pieces.forEach(function (p) { xs[p.x] = 1; xs[p.x + p.w] = 1; ys[p.y] = 1; ys[p.y + p.h] = 1; });
    var xCandidates = Object.keys(xs).map(Number).filter(function (x) { return x > rx + EPS && x < rx + rw - EPS; }).sort(function (a, b) { return a - b; });
    var yCandidates = Object.keys(ys).map(Number).filter(function (y) { return y > ry + EPS && y < ry + rh - EPS; }).sort(function (a, b) { return a - b; });
    function tryAxis(candidates: number[], isVertical: boolean) {
      for (var i = 0; i < candidates.length; i++) {
        var c = candidates[i];
        var side1 = pieces.filter(function (p) { return isVertical ? (p.x + p.w <= c + EPS) : (p.y + p.h <= c + EPS); });
        var side2 = pieces.filter(function (p) { return isVertical ? (p.x >= c - EPS) : (p.y >= c - EPS); });
        if (side1.length && side2.length && side1.length + side2.length === pieces.length) {
          return { pos: c, side1: side1, side2: side2 };
        }
      }
      return null;
    }
    // Whichever axis has a valid separating line closer to one of its own edges wins -
    // that's the strip a glazier would actually peel off first.
    var vCut = tryAxis(xCandidates, true), hCut = tryAxis(yCandidates, false);
    var vDist = vCut ? Math.min(vCut.pos - rx, rx + rw - vCut.pos) : Infinity;
    var hDist = hCut ? Math.min(hCut.pos - ry, ry + rh - hCut.pos) : Infinity;
    if (!vCut && !hCut) return; // not guillotine-separable further - leave ungrouped
    n++;
    if (vCut && vDist <= hDist) {
      steps.push({ n: n, vertical: true, pos: vCut.pos, from: ry, to: ry + rh });
      recurse(rx, ry, vCut.pos - rx, rh, vCut.side1);
      recurse(vCut.pos, ry, rx + rw - vCut.pos, rh, vCut.side2);
    } else if (hCut) {
      steps.push({ n: n, vertical: false, pos: hCut.pos, from: rx, to: rx + rw });
      recurse(rx, ry, rw, hCut.pos - ry, hCut.side1);
      recurse(rx, hCut.pos, rw, ry + rh - hCut.pos, hCut.side2);
    }
  }
  recurse(0, 0, SW, SH, placed);
  return steps;
}

export function nest(pieces: BarCut[], stock: number, kerf: number) {
  var list = pieces.slice().sort(function (a, b) { return b.len - a.len; });
  var bars: AmberBar[] = [];
  list.forEach(function (c) {
    if (c.len > stock) { bars.push({ cuts: [c], remaining: 0, over: true }); return; }
    for (var i = 0; i < bars.length; i++) {
      var need = c.len + (bars[i].cuts.length ? kerf : 0);
      if (bars[i].remaining >= need) { bars[i].cuts.push(c); bars[i].remaining -= need; return; }
    }
    bars.push({ cuts: [c], remaining: stock - c.len, over: false });
  });
  return bars;
}
