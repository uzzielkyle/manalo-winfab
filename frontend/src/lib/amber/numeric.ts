// Ported from the authorized AmberGold calculator.
export function num(v: unknown) {
  // strip thousands-separator commas so typing a formatted value back in (e.g. "10,000",
  // matching how the app itself displays numbers) parses correctly instead of silently
  // failing to NaN/0
  if (typeof v === "string") v = v.replace(/,/g, "");
  var n = Number(v); return isFinite(n) ? n : 0;
}

export function evalF(expr: unknown, scope: Record<string, number>) {
  if (expr === null || expr === undefined || expr === "") return 0;
  var s = String(expr), i = 0;
  function ws() { while (i < s.length && /\s/.test(s.charAt(i))) i++; }
  function fn(name: string, args: number[]) {
    var f: ((...args: number[]) => number) | undefined = ({
      ceil: Math.ceil, floor: Math.floor, round: Math.round, abs: Math.abs,
      sqrt: Math.sqrt, min: Math.min, max: Math.max
    } as Record<string, (...args: number[]) => number>)[name.toLowerCase()];
    return f ? f.apply(null, args) : 0;
  }
  function atom(): number {
    ws();
    if (s.charAt(i) === "(") { i++; var v = expr1(); ws(); if (s.charAt(i) === ")") i++; return v; }
    var n = /^[0-9]*\.?[0-9]+/.exec(s.slice(i));
    if (n) { i += n[0].length; return parseFloat(n[0]); }
    var id = /^[A-Za-z_][A-Za-z0-9_]*/.exec(s.slice(i));
    if (id) {
      i += id[0].length; ws();
      if (s.charAt(i) === "(") {
        i++; var args = []; ws();
        if (s.charAt(i) !== ")") { args.push(expr1()); ws(); while (s.charAt(i) === ",") { i++; args.push(expr1()); ws(); } }
        if (s.charAt(i) === ")") i++;
        return fn(id[0], args);
      }
      var v2 = scope[id[0]];
      return typeof v2 === "number" && isFinite(v2) ? v2 : 0;
    }
    throw new Error("parse");
  }
  function power(): number { var v = atom(); ws(); if (s.charAt(i) === "^") { i++; return Math.pow(v, unary()); } return v; }
  function unary(): number { ws(); if (s.charAt(i) === "-") { i++; return -unary(); } if (s.charAt(i) === "+") { i++; return unary(); } return power(); }
  function term(): number {
    var v = unary(); ws();
    while (s.charAt(i) === "*" || s.charAt(i) === "/" || s.charAt(i) === "%") {
      var op = s.charAt(i++); var r = unary();
      v = op === "*" ? v * r : op === "/" ? (r === 0 ? 0 : v / r) : v % r;
      ws();
    }
    return v;
  }
  function expr1(): number {
    var v = term(); ws();
    while (s.charAt(i) === "+" || s.charAt(i) === "-") {
      var op = s.charAt(i++); var r = term(); v = op === "+" ? v + r : v - r; ws();
    }
    return v;
  }
  try { var out = expr1(); return isFinite(out) ? out : 0; } catch { return 0; }
}

export var MM_FT = 304.8, MM2_SQFT = 92903.04;

export function parseLen(v: unknown, u?: "mm" | "in") {
  u = u || "mm";
  var s = String(v === null || v === undefined ? "" : v).trim().replace(/["\u2033]/g, "");
  if (!s) return 0;
  if (u !== "in") return num(s);
  var m = /^(\d+(?:\.\d+)?)?\s*(?:(\d+)\s*\/\s*(\d+))?$/.exec(s);
  var t = 0;
  if (m && (m[1] || m[2])) {
    t = num(m[1]);
    if (m[2] && m[3] && num(m[3])) t += num(m[2]) / num(m[3]);
  } else t = num(s);
  return t * 25.4;
}
