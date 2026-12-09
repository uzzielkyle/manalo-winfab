import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { AMBER_DESIGNS, AMBER_DEFAULTS } from "../src/lib/amber/catalog.ts";
import { AMBER_MATERIALS } from "../src/lib/amber/materials.ts";
import { SHOP_TEMPLATES, shopSeries } from "../src/lib/amber/shopTemplates.ts";
import { compute } from "../src/lib/amber/engine.ts";
import { amberJob, estimateAmber } from "../src/lib/amber/estimate.ts";
import { amberDrawing } from "../src/lib/amber/drawing.ts";
import { guillotineSequence, nestGlass } from "../src/lib/amber/nesting.ts";
import * as options from "../src/lib/amber/options.ts";
import { fingerprint, referenceDoor, snapshot, templateCases, tubularCase } from "./amber-cases.mjs";

const readFixture = (filename) => JSON.parse(readFileSync(new URL(`./fixtures/${filename}.json`, import.meta.url), "utf8"));
const seedOracle = readFixture("amber-oracle");
const oracle = readFixture("amber-shop-oracle");
const seedRates = readFixture("amber-seed-rates");
const seedMaterials = AMBER_MATERIALS.map((material) => {
  if (!seedRates[material.id]) return material;
  const { prices, price, stock, unit, ...identity } = material;
  return { ...identity, ...seedRates[material.id] };
});
const door = readFixture("amber-door-shop-48x48");
const measure = (rows, settings = AMBER_DEFAULTS, discount, mobilization) =>
  snapshot(estimateAmber(rows, settings, discount, mobilization), settings, nestGlass, guillotineSequence);
const materialId = ({ material, ...line }) => ({ id: material.id, ...line });

test("original 900 Series DR-A1 at 48 × 48 in with seed prices and with the shop export", () => {
  const seed = compute({ designs: AMBER_DESIGNS, materials: seedMaterials, settings: AMBER_DEFAULTS }, [referenceDoor]);
  assert.equal(fingerprint(snapshot(seed, AMBER_DEFAULTS, nestGlass, guillotineSequence)), seedOracle.sample);
  assert.deepEqual(seed.totals, readFixture("amber-door-48x48").totals);
  const sample = measure([referenceDoor]);
  const { items: [line], nests, totals } = sample.estimate;
  assert.equal(fingerprint(sample), oracle.sample);
  assert.deepEqual(JSON.parse(JSON.stringify(line.pieces.map(materialId))), door.cuts);
  assert.deepEqual(line.panes.map(materialId), door.glass);
  assert.deepEqual(line.accs.map(materialId), door.accessories);
  assert.deepEqual(nests.map(materialId), door.barNests);
  assert.deepEqual(sample.maps[0], door.glassNest);
  assert.deepEqual(totals, door.totals);
  assert.equal(line.scope.W, 48 * 25.4);
  assert.equal(line.scope.H, 48 * 25.4);
});

test("complete original template and fresh-account material catalogs", () => {
  assert.equal(fingerprint(AMBER_DESIGNS), oracle.catalog);
  assert.equal(fingerprint(AMBER_MATERIALS), oracle.materials);
  assert.equal(fingerprint(seedMaterials), seedOracle.materials);
  assert.equal(AMBER_DESIGNS.length, oracle.templates.length);
});

test("the item picker offers workbook series and retains Glass as a template category", () => {
  const workbook = new Set(AMBER_MATERIALS.map((material) => material.series));
  assert.ok(SHOP_TEMPLATES.every((template) => workbook.has(shopSeries(template))));
  assert.equal(SHOP_TEMPLATES.filter((template) => shopSeries(template) === "Glass").length, 2);
  assert.deepEqual(AMBER_DESIGNS.filter((template) => !SHOP_TEMPLATES.includes(template)).map((template) => template.series), ["FD100"]);
});

for (const [id, count, expected] of oracle.templates) {
  test(`${id} (${count} source configurations)`, () => {
    const design = AMBER_DESIGNS.find((candidate) => candidate.id === id);
    assert.ok(design);
    const cases = templateCases(design, options);
    assert.equal(cases.length, count);
    assert.equal(fingerprint(cases.map((row) => measure([row]))), expected);
    for (const item of [cases[0], cases.at(-1)]) {
      assert.match(amberDrawing(item, 180), /^<svg.*<\/svg>$/s);
    }
  });
}

test("multiple items, nested frame and screen, offcuts, VAT, oversize stock and offered amounts", () => {
  const tubular = tubularCase(AMBER_DESIGNS);
  const rows = [referenceDoor, tubular, { ...referenceDoor, id: "large", tag: "Large", w: 260, h: 105, qty: 2, color: "Black", glassId: "G-3" },
    { ...referenceDoor, id: "hidden", enabled: false, offeredPrice: 10000 }, { ...referenceDoor, id: "door2", qty: 3, w: "65 1/2", offeredPrice: 20000 }];
  const settings = { ...AMBER_DEFAULTS, chargeScrap: true, kerf: 7, glassSheetW: 2440, glassSheetH: 1830, vatPct: 12.5 };
  const sample = measure(rows, settings, 200, 350);
  assert.equal(fingerprint(sample), oracle.combined);
  assert.match(amberDrawing(tubular, 260), /data-tleaf-kind="divider"/);
  assert.equal(sample.estimate.items.filter((line) => line.item.parentId === "tube").length, 2);
  const windows = rows.map((row) => ({ amber: row, id: row.id, label: row.tag, quantity: row.qty }));
  const restored = JSON.parse(JSON.stringify(windows));
  const custom = { cuts: [], glass: [], accessories: [], barPlans: [], glassPlans: [], purchase: [], warnings: [],
    totals: { windows: [], subtotal: 0, markup_pct: 0, markup: 0, labor: 0, discount: 0, total: 0 } };
  const result = amberJob(restored, { amber_settings: settings, discount_amount: 200, mobilization_amount: 350 }, custom);
  assert.equal(result.totals.total, sample.estimate.totals.grand);
  assert.equal(result.totals.windows.find((line) => line.window_id === "door2").amount, 20000);
  assert.equal(result.totals.windows.some((line) => line.window_id === "hidden"), false);
  assert.deepEqual(result.cuts, amberJob(windows, { amber_settings: settings, discount_amount: 200, mobilization_amount: 350 }, custom).cuts);
});
