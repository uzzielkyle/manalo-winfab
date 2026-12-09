export type LengthInput = string | number;
export type AmberUnit = "mm" | "in";

export interface AmberMaterial {
  id: string;
  code: string;
  name: string;
  series: string;
  category: string;
  unit: string;
  stock?: number;
  prices?: Record<string, number>;
  price?: number;
  per?: number;
}

export interface AmberDesign {
  id: string;
  code: string;
  name: string;
  series: string;
  family: string;
  type?: string;
  unit?: string;
  tracks?: number;
  panels?: number;
  transom?: string;
  sheet?: string;
  vars?: { k: string; v: LengthInput; note?: string }[];
  components?: { id?: string; m: string; label: string; len: LengthInput; qty: LengthInput; displayAs?: string }[];
  glass?: { id?: string; label: string; w: LengthInput; h: LengthInput; qty: LengthInput }[];
  accessories?: { id?: string; label?: string; m: string; qty: LengthInput }[];
  bandCols?: number;
  cols?: number;
  rows?: number;
  allFixed?: boolean;
  opening?: string;
  needTRH?: boolean;
  layout?: string;
  mixTopBands?: number;
  mixBottomBands?: number;
  mixFlankRows?: number;
  category?: string;
  panes?: unknown[];
  trackWord?: string;
  screenPanel?: boolean;
  rowFracs?: number[];
  dualFracs?: number[];
  mixW1Frac?: number;
}

export interface AmberSettings {
  units: AmberUnit;
  stock: number;
  kerf: number;
  glassWastePct: number;
  glassSheetW: number;
  glassSheetH: number;
  glassKerf: number;
  meshSheetW: number;
  meshSheetH: number;
  hardSheetW: number;
  hardSheetH: number;
  markupPct: number;
  vatPct: number;
  contingencyPct: number;
  productionPct: number;
  chargeScrap: boolean;
}

export interface AmberProjectPricing {
  discountAmt?: number;
  mobilizationCharge?: number;
}

export interface PanelOptions {
  lockType?: string;
  rollerType?: string;
  hingeType?: string;
  bracket?: string;
  screen?: string;
  sh?: LengthInput;
  panelType?: string;
  frenchCols?: LengthInput;
  frenchRows?: LengthInput;
  h1?: LengthInput;
  h2?: LengthInput;
  h3?: LengthInput;
  h4?: LengthInput;
  h5?: LengthInput;
  h6?: LengthInput;
  h7?: LengthInput;
  h8?: LengthInput;
  w1?: LengthInput;
}

export interface TubularLeaf extends PanelOptions {
  leaf: true;
  id: string;
  kind: string;
  series?: string;
  family?: string;
  designId?: string;
  cfgN?: string;
  glassId?: string;
  noBottomFrame?: boolean;
  noGlassPanel?: boolean;
  sobcOnly?: boolean;
  frameScreen?: string;
  frameScreenFamily?: string;
  frameScreenDesignId?: string;
  frameScreenHingeType?: string;
}

export interface TubularSplit {
  leaf: false;
  id: string;
  split: "v" | "h";
  frac: number;
  a: TubularNode;
  b: TubularNode;
}

export type TubularNode = TubularLeaf | TubularSplit;

export interface AmberItem extends PanelOptions {
  designId: string;
  color: string;
  glassId: string;
  unit: AmberUnit;
  w: LengthInput;
  h: LengthInput;
  location?: string;
  panelCfg?: string;
  frameType?: string;
  cornerConnection?: string;
  panelTree?: TubularNode;
  panelKind?: string;
  panelSeries?: string;
  panelFamily?: string;
  panelDesignId?: string;
  panelCfgN?: string;
  panelLockType?: string;
  panelRollerType?: string;
  panelHingeType?: string;
  panelBracket?: string;
  panelScreen?: string;
  panelSh?: LengthInput;
  panelPanelType?: string;
  panelH1?: LengthInput;
  panelH2?: LengthInput;
  panelH3?: LengthInput;
  panelH4?: LengthInput;
  panelH5?: LengthInput;
  panelH6?: LengthInput;
  panelH7?: LengthInput;
  panelH8?: LengthInput;
  panelW1?: LengthInput;
  frameScreen?: string;
  frameScreenFamily?: string;
  frameScreenDesignId?: string;
  frameScreenHingeType?: string;
  markup?: LengthInput | null;
  contingency?: LengthInput | null;
  production?: LengthInput | null;
  offeredPrice?: LengthInput;
  enabled?: boolean;
}

export interface AmberRow extends AmberItem {
  id: string;
  tag: string;
  qty: LengthInput;
  parentId?: string;
  isNestedInsert?: boolean;
}

export interface AmberCut {
  material: AmberMaterial;
  label: string;
  len: number;
  count: number;
  ft: number;
  perFt: number;
  cost: number;
  displayAs?: string;
}

export interface AmberPane {
  material?: AmberMaterial;
  label: string;
  w: number;
  h: number;
  wft: number;
  hft: number;
  count: number;
  sqft: number;
  realSqft: number;
  area: number;
  cost: number;
}

export interface AmberAccessory {
  material: AmberMaterial;
  qty: number;
  cost: number;
  w?: number;
  h?: number;
  count?: number;
  sqft?: number;
}
