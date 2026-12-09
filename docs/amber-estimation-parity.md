# AmberGold estimation parity

The calculator uses the original `(index)` source for template definitions, formulas, hardware rules, billing, pricing order and cutting algorithms. The attached Word screenshots informed the template picker and elevations. The December 9, 2026 materials export supplies the active catalog.

## 900 Series DR-A1 at 48 × 48 inches

The reference item uses two sliding panels, a white frame, 6 mm clear glass, Flushlock #12-13 with key, four 900 panel rollers and no screen. The opening is 1,219.2 × 1,219.2 mm. The table combines identical cuts from the two sashes.

| Profile | Cut length | Quantity | Billable per cut | Shop price per ft |
| --- | ---: | ---: | ---: | ---: |
| P900-12 Double Head | 1,181.2 mm | 1 | 4 ft | ₱54.86 |
| P900-15 Double Flat Sill | 1,181.2 mm | 1 | 4 ft | ₱56.43 |
| P900-13 Double Jamb | 1,219.2 mm | 2 | 4 ft | ₱47.52 |
| P900-21 Lockstile | 1,179.2 mm | 2 | 4 ft | ₱49.81 |
| P900-22 Interlocker | 1,179.2 mm | 2 | 4 ft | ₱48.38 |
| P900-23 Top Rail | 529.6 mm | 2 | 2 ft | ₱43.62 |
| P900-25 Bottom Rail Big (outer) | 529.6 mm | 2 | 2 ft | ₱53.71 |

Two 525.6 × 1,079.2 mm panes use one 2,133 × 1,219 mm sheet. AmberGold bills each pane at 2 × 4 feet, or 16 sq.ft total. Seven 6,400 mm bars are purchased, one per profile. The result includes one each of Flushlock #10 and #11, two plastic-guide sets, 8 ft of jamb rubber, 8 ft of SD Mohair and 7 ft of Red Mohair in addition to the key lock and rollers. The [detailed shop fixture](../frontend/tests/fixtures/amber-door-shop-48x48.json) includes unit costs, cut placement, leftovers and the glass cut sequence.

| Measure | Original HTML seed prices | December 9 shop prices |
| --- | ---: | ---: |
| Aluminum bars purchased | ₱5,255.00 | ₱7,441.00 |
| Glass charged | ₱736.00 | ₱720.00 |
| Hardware consumed | ₱516.38 | ₱764.42 |
| Item price before VAT | ₱5,197.03 | ₱6,794.92 |
| VAT (12%) | ₱623.64 | ₱815.39 |
| Quotation total | ₱5,820.67 | ₱7,610.31 |

Default contingency, production and markup are 15%, 30% and 50% respectively. Each applies to the same charged base. The exchange between shown unit costs and totals retains the source's rounding, including per-foot rates, upward rounding of billed lengths and each glass side, and rounding of displayed currency only after calculation.

## Coverage and method

| Series | Templates |
| --- | ---: |
| 798 and 900 | 18 each |
| YC-38 and YC-50 | 135 each |
| 60 | 9 |
| 68 | 4 |
| 868 | 10 |
| 130 | 14 |
| SCREEN | 8 |
| TUBULAR | 1 |
| SD-TRAD | 2 |
| 75-BIFOLD | 3 |
| ALCO and PATCH | 2 each |
| ED, FD100, JALOUPLUS and 75-SWING | 1 each |
| GLASS-ONLY | 2 |
| **Total** | **367** |

- The regression oracle ran the original calculation, options and cutting functions in isolation with the supplied material inputs. It captured 26,465 cases across all 367 templates, including combinations of discrete hardware and panel choices, metric and fractional-inch dimensions, transoms, custom fixed rows and flank widths. A separate job covers nested tubular inserts and an attached screen, mixed finishes, oversize stock, disabled rows, quantities, offcuts, offered amounts, discount, mobilization and VAT.
- Regression tests compare template and material fingerprints and the numerical outputs from the original, including quantities, per-foot and per-square-foot billing, raw costs, aluminum bar order and leftovers, glass and mesh placements and guillotine cut sequences. The two DR-A1 fixtures expose full results for review. The source checksum is recorded in the oracle fixture.
- The workbook matched all 522 original material IDs by category, series and code. Its 185 aluminum profiles, 28 glass types and 309 hardware entries supply the displayed definitions and prices. The export omits consumption lengths per kilogram or piece. Those lengths come from the original calculator.
- Projects and the quick calculator use the same estimator as the quotation and print view. Saved fabrication items retain the template ID, dimensions and units, finish, glass, hardware, nested panels and pricing overrides. Projects can be created, listed and printed with an empty customer directory.

## Source behaviors and prototype limits

- The workbook has 56 profiles with no price for any finish and 50 glass or hardware entries with no price. Blank cells stay blank in the catalog. At runtime the original profile lookup tries the requested finish, then White, then the first available finish in the export. Materials without a price contribute ₱0 and trigger an estimate warning. In the DR-A1 shop case, the White price cells for all seven profiles are blank, so the original lookup uses the available Black amounts.
- In the source, French grids reuse the panel-count variable for the first glass pane. Special four-panel 900 door lock companions consequently use the source's non-four-panel branch in that case. The regression fixtures preserve that result.
- The glass and mesh cutting maps use the source's zero-gap packing. The source declares a glass kerf setting but does not use it in these maps. Aluminum nesting uses its configured blade thickness between pieces. Oversize pieces are flagged separately in the prototype, while legacy purchase quantities retain the source behavior.
- The legacy material cost footer and the purchased-material line total use different measures. Both are shown. In particular, the purchase list rounds pooled consumables to supplier units and bases hard-mesh purchases on packed sheets.
- Existing custom frames and layouts keep their calculations. In a mixed project, custom line charges and fabrication line charges feed a shared subtotal, discount, mobilization and VAT. The original source has no mixed-project equivalent.
- The shop catalog is a read-only snapshot in this prototype. The catalog tab shows blank prices and prices by finish. Account-specific pricing edits and cloud synchronization are outside this frontend port.
- The production build reports a large JavaScript chunk for the expanded template catalog. The build and PWA precache complete.

## Running validation

From `frontend`, use Node.js 22.18+ and run `pnpm typecheck`, `pnpm build` and `pnpm test`. The tests use Node's built-in runner. The original HTML and uploaded workbook are unnecessary to run the checked-in fixtures.

The production build was also exercised in Chromium. The smoke check covered the item preview, a customer-free project and its print view, the cut and purchase tabs, the uploaded catalog, quick-estimate reload, and editing a tubular divider on a 390 px viewport.

## Add Item template selection and drawing

Add Item opens the item form. Choose Template opens a separate gallery with series, design family, and illustrated variants. The workbook determines the offered series. Its Glass category contains the Glass Only and Glass with SOBC templates. FD100 is unavailable for new selection. The calculation catalog retains legacy IDs so saved estimates still open.

Windows and doors expose their available dimensions beside the live elevation, including sash height, fixed-light row heights, and flank widths where the source template supports them. To draw a combination, select Tubular Section Frame. Divide its elevation using a drag or the vertical and horizontal tools, then tap an opening to choose or replace its window, door, glass, or screen configuration. Divider positions, inserts, and dimensions feed the same cut lists, purchase quantities, and quotations.
