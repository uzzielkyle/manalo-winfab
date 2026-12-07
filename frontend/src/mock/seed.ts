/**
 * Demo data. ALL deductions, prices and sizes here are invented placeholders
 * (is_sample: true). Real values must come from the client.
 */
import type {
  AppSettings,
  FrameAccessory,
  FrameCut,
  FrameType,
  Layout,
  Material,
  OpeningStyle,
  Project,
  ProjectWindow,
} from "../types";
import type { Tables } from "../api/http";

export const DEMO_ACCOUNTS = [
  { username: "admin", password: "admin123", role: "admin" as const, full_name: "Demo Admin" },
  { username: "staff", password: "staff123", role: "staff" as const, full_name: "Demo Staff" },
];

const TS = "2026-12-01T08:00:00.000Z";
const t = { created_at: TS, updated_at: TS };
const BAR = 6400; // sample stock bar length (21 ft)
const SHEET_W = 2440; // sample glass sheet 8 x 4 ft
const SHEET_H = 1220;

function profile(id: string, code: string, name: string, price: number): Material {
  return { id, kind: "profile", code, name, color: "Analok", price, price_unit: "bar", bar_length_mm: BAR, thickness_mm: null, sheet_width_mm: null, sheet_height_mm: null, is_sample: true, ...t };
}
function glass(id: string, code: string, name: string, thickness: number, price: number): Material {
  return { id, kind: "glass", code, name, color: null, price, price_unit: "sqm", bar_length_mm: null, thickness_mm: thickness, sheet_width_mm: SHEET_W, sheet_height_mm: SHEET_H, is_sample: true, ...t };
}
function accessory(id: string, code: string, name: string, price: number): Material {
  return { id, kind: "accessory", code, name, color: null, price, price_unit: "piece", bar_length_mm: null, thickness_mm: null, sheet_width_mm: null, sheet_height_mm: null, is_sample: true, ...t };
}

const materials: Material[] = [
  profile("p-frame", "PF-100", "Outer frame", 1450),
  profile("p-bead", "PB-110", "Glazing bead", 520),
  profile("p-sash", "PS-120", "Casement/awning sash", 1380),
  profile("p-track", "ST-200", "Sliding track (head/sill)", 1650),
  profile("p-sjamb", "SJ-210", "Sliding jamb", 1250),
  profile("p-rail", "SR-220", "Sash rail (top/bottom)", 1100),
  profile("p-interlock", "SI-230", "Interlock stile", 1200),
  profile("p-lock", "SL-240", "Lock stile", 1150),
  profile("p-mullion", "PM-300", "Mullion/transom", 1700),
  glass("g-clear5", "GL-C5", "Clear glass 5mm", 5, 850),
  glass("g-tint6", "GL-T6", "Tinted glass 6mm", 6, 1150),
  glass("g-frost5", "GL-F5", "Frosted glass 5mm", 5, 1050),
  accessory("a-roller", "AC-RL", "Sliding roller", 85),
  accessory("a-crescent", "AC-CL", "Crescent lock", 120),
  accessory("a-hinge", "AC-FH", "Friction hinge (pair)", 380),
  accessory("a-handle", "AC-HD", "Window handle", 260),
  accessory("a-bracket", "AC-CB", "Corner bracket", 15),
];

type CutDef = [label: string, profile: string, basis: "width" | "height", qty: number, divisor: number, deduction: number];

interface FrameDef {
  id: string;
  name: string;
  style: OpeningStyle;
  panels: number;
  glassId: string;
  glassRule: [divisor: number, wDed: number, hDed: number];
  cuts: CutDef[];
  accessories: [id: string, qty: number][];
}

const outer: CutDef[] = [
  ["Head/sill", "p-frame", "width", 2, 1, 0],
  ["Jamb", "p-frame", "height", 2, 1, 0],
];
const sashFrame: CutDef[] = [
  ["Sash top/bottom", "p-sash", "width", 2, 1, 40],
  ["Sash side", "p-sash", "height", 2, 1, 40],
];
const sliding = (n: number): CutDef[] => [
  ["Track head/sill", "p-track", "width", 2, 1, 0],
  ["Jamb", "p-sjamb", "height", 2, 1, 0],
  ["Sash rail", "p-rail", "width", n * 2, n, -15],
  ["Interlock", "p-interlock", "height", (n - 1) * 2, 1, 45],
  ["Lock stile", "p-lock", "height", 2, 1, 45],
];

const frameDefs: FrameDef[] = [
  { id: "f-fixed", name: "Fixed", style: "fixed", panels: 1, glassId: "g-clear5", glassRule: [1, 50, 50],
    cuts: [...outer, ["Bead horizontal", "p-bead", "width", 2, 1, 50], ["Bead vertical", "p-bead", "height", 2, 1, 50]],
    accessories: [["a-bracket", 4]] },
  { id: "f-casement", name: "Casement", style: "casement", panels: 1, glassId: "g-clear5", glassRule: [1, 100, 100],
    cuts: [...outer, ...sashFrame], accessories: [["a-hinge", 1], ["a-handle", 1], ["a-bracket", 8]] },
  { id: "f-awning", name: "Awning", style: "awning", panels: 1, glassId: "g-frost5", glassRule: [1, 100, 100],
    cuts: [...outer, ...sashFrame], accessories: [["a-hinge", 1], ["a-handle", 1], ["a-bracket", 8]] },
  { id: "f-slide2", name: "Sliding 2-panel", style: "sliding", panels: 2, glassId: "g-clear5", glassRule: [2, 40, 120],
    cuts: sliding(2), accessories: [["a-roller", 4], ["a-crescent", 1]] },
  { id: "f-slide3", name: "Sliding 3-panel", style: "sliding", panels: 3, glassId: "g-clear5", glassRule: [3, 40, 120],
    cuts: sliding(3), accessories: [["a-roller", 6], ["a-crescent", 2]] },
  { id: "f-slide4", name: "Sliding 4-panel", style: "sliding", panels: 4, glassId: "g-clear5", glassRule: [4, 40, 120],
    cuts: sliding(4), accessories: [["a-roller", 8], ["a-crescent", 2]] },
];

const frame_types: FrameType[] = frameDefs.map((f) => ({
  id: f.id, name: f.name, opening_style: f.style, panels: f.panels, glass_material_id: f.glassId,
  glass_width_divisor: f.glassRule[0], glass_width_deduction_mm: f.glassRule[1], glass_height_deduction_mm: f.glassRule[2],
  is_sample: true, ...t,
}));

const frame_cuts: FrameCut[] = frameDefs.flatMap((f) =>
  f.cuts.map(([label, profile_id, based_on, quantity, divisor, deduction_mm], i) => ({
    id: `${f.id}-c${i + 1}`, frame_type_id: f.id, label, profile_id, based_on, quantity, divisor, deduction_mm, sort_order: i,
  })),
);

const frame_accessories: FrameAccessory[] = frameDefs.flatMap((f) =>
  f.accessories.map(([accessory_id, quantity], i) => ({ id: `${f.id}-a${i + 1}`, frame_type_id: f.id, accessory_id, quantity })),
);

const layouts: Layout[] = [
  {
    id: "l-transom-slide2", name: "Fixed transom + Sliding 2-panel", is_sample: true, ...t,
    rows: [
      { height: { mode: "fixed", mm: 600 }, cells: [{ width: { mode: "remaining" }, frame_type_id: "f-fixed" }] },
      { height: { mode: "remaining" }, cells: [{ width: { mode: "remaining" }, frame_type_id: "f-slide2" }] },
    ],
    transom_profile_id: "p-mullion", transom_deduction_mm: 0,
    mullion_profile_id: "p-mullion", mullion_deduction_mm: 0,
  },
];

const customers = [
  { id: "c-1", name: "Juan Dela Cruz", phone: "0917 000 0001", email: "juan@example.com", address: "Brgy. San Pedro, Puerto Princesa City", notes: "Sample customer" },
  { id: "c-2", name: "Maria Santos", phone: "0917 000 0002", email: "maria@example.com", address: "Brgy. San Jose, Puerto Princesa City", notes: "Sample customer" },
  { id: "c-3", name: "Bayview Pension House", phone: "0917 000 0003", email: "bayview@example.com", address: "Rizal Ave., Puerto Princesa City", notes: "Sample customer" },
  { id: "c-4", name: "Ramon Reyes", phone: "0917 000 0004", email: "", address: "Brgy. Tiniguiban, Puerto Princesa City", notes: "Sample customer" },
].map((c) => ({ ...c, ...t }));

const projects: Project[] = [
  {
    id: "pr-1", customer_id: "c-2", name: "Santos residence windows", date: "2026-12-03", status: "quoted",
    notes: "Sample project. Sizes and prices are placeholders.", quote_number: "Q-2026-0001",
    labor_amount: 8000, markup_pct: 20, discount_amount: 1000, ...t,
  },
];

const w = (id: string, label: string, frame: string | null, layout: string | null, width: number, height: number, qty: number, order: number): ProjectWindow => ({
  id, project_id: "pr-1", label, frame_type_id: frame, layout_id: layout, width_mm: width, height_mm: height, quantity: qty, sort_order: order,
});

const project_windows: ProjectWindow[] = [
  w("w-1", "W1 Living room", "f-slide2", null, 1500, 1200, 2, 0),
  w("w-2", "W2 Stair fixed", "f-fixed", null, 600, 900, 1, 1),
  w("w-3", "W3 Bedroom", "f-casement", null, 600, 1200, 2, 2),
  w("w-4", "W4 Toilet", "f-awning", null, 600, 500, 2, 3),
  w("w-5", "W5 Main door window", null, "l-transom-slide2", 1800, 2100, 1, 4),
  w("w-6", "W6 Dining", "f-slide3", null, 2400, 1200, 1, 5),
];

const app_settings: AppSettings = {
  business_name: "Manalo Glass And Aluminum Trading",
  address: "Business address (placeholder), Puerto Princesa City, Palawan",
  phone: "0900 000 0000 (placeholder)",
  email: "email@example.com (placeholder)",
  blade_thickness_mm: 3,
  default_bar_length_mm: BAR,
  quote_validity_days: 15,
  quote_terms: "50% down payment upon confirmation, balance upon installation. Prices are subject to change without prior notice. (Sample terms)",
  prepared_by: "Demo Admin",
};

export function buildSeed(): Tables {
  return {
    users: DEMO_ACCOUNTS.map((a, i) => ({ id: `u-${i + 1}`, username: a.username, full_name: a.full_name, role: a.role, ...t })),
    materials, frame_types, frame_cuts, frame_accessories, layouts, customers, projects, project_windows, app_settings,
  };
}
