import { createSignal } from "solid-js";
import type { Unit } from "../types";
import type { InchFormat } from "../lib/calc/units";

/** Per-browser preferences. Not part of the database. */
export interface Prefs {
  unit: Unit;
  inch_format: InchFormat;
  currency_display: "symbol" | "code";
  theme: "winfab" | "winfab-dark";
  nav_mode: "sidebar" | "topbar";
}

const KEY = "winfab:prefs";

const defaults: Prefs = {
  unit: "mm",
  inch_format: "fraction",
  currency_display: "symbol",
  theme: window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "winfab-dark" : "winfab",
  nav_mode: "sidebar",
};

function load(): Prefs {
  try {
    return { ...defaults, ...(JSON.parse(localStorage.getItem(KEY) ?? "{}") as Partial<Prefs>) };
  } catch {
    return defaults;
  }
}

const [prefs, setPrefsSignal] = createSignal<Prefs>(load());

function applyTheme(theme: Prefs["theme"]) {
  document.documentElement.dataset.theme = theme;
}
applyTheme(prefs().theme);

export { prefs };

export function setPrefs(patch: Partial<Prefs>) {
  const next = { ...prefs(), ...patch };
  localStorage.setItem(KEY, JSON.stringify(next));
  applyTheme(next.theme);
  setPrefsSignal(next);
}

export function toggleTheme() {
  setPrefs({ theme: prefs().theme === "winfab" ? "winfab-dark" : "winfab" });
}
