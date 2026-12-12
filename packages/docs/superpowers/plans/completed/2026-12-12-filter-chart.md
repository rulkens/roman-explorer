# Filter chart Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: `superpowers:subagent-driven-development`, under [`sdd-execution.md`](../../conventions/sdd-execution.md) (decided; no other method). Steps use checkbox syntax. Written per [`plan-style.md`](../../conventions/plan-style.md): contract code yes, implementation code no.

**Goal:** One SVG chart of Roman's imaging filters on a wavelength axis. The hover card shows it read-only. The selection panel uses it to pick the colour mix: clicking a band adds that filter to the mix or takes it out (from Task 14: clicking opens that filter's colour menu). It replaces ChannelPicker and CoverageLine.

**Architecture:** `IMAGING_FILTERS` (the band-edge table) lives in `utils/filters/filters.constants.ts`, where `utils/color` can read it as well. Pure helpers lay the chart out (`layoutFilterChart`, `bandPath`, `wavelengthToX`) and hit-test it (`filterHitSpans`, nearest band centre). `chromaticColors` turns the selected filters into one colour per filter. `FilterChart` (+ `FilterBand`) is presentational and draws whatever its props say. The colour slice still holds the R/G/B override: a thin bridge in `AreaPanelContainer` (`selectedFromRgb`, `rgbAfterToggle`) maps between the override and the chart's selection. Tasks 11–14 (owner rulings, 2026-12-12) replace that bridge: the colour slice holds the mix (filters plus optional per-filter colours), the mosaic composes N coloured layers, and each band opens a colour menu. See the Ground note above Task 11.

**Tech stack:** present only (React 19.2.5, TS 6.0.3, vitest 4.1.12, classnames 2.5.1). No new dependencies. There is no DOM test environment (no jsdom, no testing-library), so tests cover the pure helpers, and component behaviour is checked in the browser (Task 10).

**Spec:** [`../specs/2026-12-12-filter-chart-design.md`](../../specs/completed/2026-12-12-filter-chart-design.md) (amended for the toggle ruling; its "Ground preparation" section lists Tasks 1–3, each its own commit, first). Tasks 11–14 move the store change onto this branch; GPU mixing stays with the float-tiles stream.

## Global constraints

- This runs in its own worktree on `feat/filter-chart`. A parallel stream later adds exposure controls to `AreaPanel`, so edits to `AreaPanel.tsx`, its CSS and `AreaPanelContainer.tsx` stay minimal and local: swap the two children and their props, nothing else.
- **Tasks 1–10 do not touch the store**: `colorSlice`, `channelChosen`, `RgbOverride` and the selectors stay as they are. Tasks 11–14 change it (owner rulings, 2026-12-12).
- `type` aliases, never `interface`. No barrels. One symbol per file in `utils/` and `@types/`. No inline types. Colours are `Vec3` from `@roman-explorer/shared/@types/math/Vec3`, never a raw tuple. Constants go in `<thing>.constants.ts`. Comments follow the budget in [`comments.md`](../../conventions/comments.md).
- Components: load `create-component` first. Props-only components import nothing from the store. `style` carries only `--*` custom properties. Classes are joined with `cx`. Use tokens only (no raw colour, size or gap). Follow [`ui-ux.md`](../../conventions/ui-ux.md): read it before Task 6.
- Tests follow [`testing.md`](../../conventions/testing.md): hand-computed expectations, no mirrors, no restated constants. Tests live in `packages/explorer/tests/<area>/<name>.test.ts`. Run all with `npm test` from the root, or one area with `npx vitest run packages/explorer/tests/<area>`.
- Filter ids sort lexically in wavelength order: Roman names each filter by its centre wavelength in hundredths of a µm (F062 ≈ 0.62 µm). `coverageByFilter` already sorts this way. Callers that need wavelength order sort the ids; nothing re-sorts by the table. Task 4 pins this with a test.
- Screenshots run headless with GPU Chromium, never headed: `npm run shot -- '<hash>' --url 'http://[::1]:5181' --out <file>` (this worktree's dev server). Leave the dev server running.

## File map

```
packages/explorer/src/
  @types/filters/{ImagingFilter,FilterHitSpan,FilterChartGeometry,BandLayout,PlotBox}.ts (new)
  @types/color/FilterColor.ts                                                         (new)
  utils/filters/{filters.constants,filterHitSpans,wavelengthToX,bandPath,layoutFilterChart,chartBaseline}.ts (new)
  utils/color/{chromaticColors,cssRgb,spreadRgb,selectedFromRgb,rgbAfterToggle}.ts    (new)
  utils/color/defaultRgb.ts                                                           (modify)
  utils/selection/coverageLabel.ts + utils/selection/selection.constants.ts           (new)
  utils/selection/click/toggleSkycell.ts → toggleMember.ts, selectionAfterClick.ts    (rename)
  components/FilterChart/{FilterChart.tsx,FilterChart.module.css,FilterChart.constants.ts}
  components/FilterChart/FilterBand/{FilterBand.tsx,FilterBand.module.css}           (new)
  components/HoverCard/{HoverCard.tsx,HoverCard.module.css}                           (modify)
  components/AreaPanel/{AreaPanel.tsx,AreaPanel.constants.ts}                         (modify)
  components/AreaPanel/ChannelPicker/, components/AreaPanel/CoverageLine/            (delete)
  components/containers/{AreaPanelContainer,HoverCardContainer}.tsx                   (modify)
  components/AreaPanel/MosaicStatus/MosaicStatus.constants.ts                         (modify: retry copy)
packages/shared/src/styles/tokens.css                                                 (modify: drop --color-channel-*)
packages/explorer/tests/
  filters/{filterHitSpans,imagingFilters}.test.ts                                     (new)
  color/{chromaticColors,cssRgb,rgbAfterToggle}.test.ts                               (new)
  selection/coverageLabel.test.ts                                                     (new)
  selection/toggleSkycell.test.ts → toggleMember.test.ts                              (rename)
```

Tasks 11–14 (owner rulings, 2026-12-12):

```
packages/explorer/src/
  @types/mosaic/{CoaddRef,MosaicDisplay}.ts, services/buildTile/utils/previewUrl*.ts,
  store/mosaic/mosaicSaga/followDisplaySaga.ts                                        (cherry-picked, Task 11)
  @types/mosaic/{MosaicLayer,DecodedLayer}.ts, utils/mosaic/composeLayers.ts          (new, Task 12)
  utils/mosaic/composeChannels.ts                                                     (delete, Task 12)
  @types/color/{MixLayer,MixPick}.ts, utils/color/{defaultMix,mixFor,mixAfterPick,mixColors}.ts  (new, Task 13)
  utils/color/rgb.constants.ts → color.constants.ts                                   (rename, Task 13)
  @types/color/{Rgb,RgbOverride}.ts, utils/color/{defaultRgb,resolveRgb,spreadRgb,selectedFromRgb,rgbAfterToggle}.ts  (delete, Task 13)
  @types/color/PaletteEntry.ts, utils/color/{cssRgb,samePick,pickName}.ts            (new, Task 14; cssRgb restored)
  @types/cache/PreviewCacheEntry.ts                                                   (moved from @types/mosaic)
  components/FilterChart/FilterColourMenu/{FilterColourMenu.tsx,.module.css,.constants.ts}  (new, Task 14)
  components/AreaPanel/MixLegend/{MixLegend.tsx,.module.css,.constants.ts}            (new, Task 14)
  components/FilterChart/FilterChart.module.css                                       (anchor for the colour menu)
  components/FilterChart/FilterBand/FilterBand.module.css                             (menu button states)
  @types/mosaic/PlannedTile.ts, @types/store/ColorState.ts                           (modify, Tasks 11–13)
  utils/mosaic/{planMosaic,mosaicSignature,mosaic.constants}.ts, services/buildTile/buildTile.ts,
  services/previewCache/previewCache.ts                                              (modify, Tasks 11–12)
  store/color/{actions,colorSlice,selectors,color.constants}.ts                       (modify, Task 13)
  store/mosaic/{mosaicSaga,mosaicSaga.constants}.ts, store/mosaic/mosaicSaga/{currentPlanSaga,flushBatchSaga}.ts (modify, Tasks 11–13)
  store/mosaic/mosaicSaga/followOpacitySaga.ts                                        (delete, Task 11)
packages/explorer/tests/
  mosaic/composeLayers.test.ts (new), mosaic/composeChannels.test.ts (delete)         (Task 12)
  color/{defaultMix,mixFor,mixAfterPick,mixColors}.test.ts (new),
  color/{defaultRgb,resolveRgb,rgbAfterToggle}.test.ts (delete)                       (Task 13)
  color/{cssRgb (restored),samePick,pickName}.test.ts                                 (Task 14)
  mosaic/{planMosaic,mosaicSignature}.test.ts, sagas/{currentPlanSaga,followDisplaySaga,mosaicSaga,mosaicSagaBatches}.test.ts,
  services/previewCache.test.ts, mosaic/previewUrl.test.ts → services/previewUrl.test.ts (modify, Tasks 11–13)
tests/conventions/{cssComposes.test,conventions.constants}.ts                         (modify)
packages/docs/superpowers/conventions/intent.md                                       (modify)
```

## Review focus

- **Nearest-centre hit-testing where bands overlap** (F087/F106, F158/F184, F184/F213). A pointer inside two trapezoids must toggle the band whose centre is nearer, never the one drawn on top (Task 4 tests, Task 7 browser check).
- **F146 has a target of its own.** It must not take a column out of the narrow bands' nearest-centre spans: under pure nearest-centre, its span would be about 20 px, below the 24 px floor (Task 4, Task 7).
- **Colour is never the only signal.** Bands in the mix differ from grey ones in lightness, and each target's accessible name carries its state (`aria-pressed` until Task 14, then `F158, Auto`). A missing band is an outline with no target (Task 7).
- **(Tasks 8–9; the bridge is gone since Task 13.) The interim bridge was lossy, on purpose.** Three channels can hold at most three filters. Selecting a fourth spreads R/G/B over the four, so the middle one drops out. Removing the last filter does nothing. Both are visible in the chart, which always draws what the store holds (Task 8 tests, Task 9).
- **(Task 9; gone since Task 13, one `mixChanged` per edit.) One toggle dispatched `channelChosen` three times.** `mosaicSaga` restarts on each one and the last one wins (its `take`/`cancel` loop). Check that the mosaic ends on the final mix and that no tile error appears (Task 9).
- **The chart's viewBox width is tied to the panel's CSS width.** `FILTER_CHART_GEOMETRY.width` must equal the area panel's content width (`--panel-width` − 2 × `--space-8` = 268), or the 24 px target proof no longer holds (Task 4).
- **The mosaic signature carries layer colours** (Task 12). Adding a filter re-hues every auto layer even on skycells that lack it, and a colour pick changes no coadd; without the colours in the signature neither rebuilds the mosaic.
- **White balance divides by the tile's weight sums, per channel** (Task 12), not by the pixels that have data. Equal greys under any mix compose to the same grey.
- **An edit applies to the person's mix, or to the area's default while nothing is picked** (`mix ?? shown`, Task 13). Editing the shown mix instead would silently drop picked filters the current area lacks.
- **The colour menu is a native popover inside an SVG `foreignObject`** (Task 14). Check in the browser that it sits on its band, closes on Escape and returns focus to the band.

---

### Task 1: Extract the partial-coverage label (prep, own commit)

**Files:** `packages/explorer/src/utils/selection/coverageLabel.ts` (create), `packages/explorer/src/utils/selection/selection.constants.ts` (create: `COVERAGE_COUNT_SEPARATOR = '·'`), `packages/explorer/src/components/AreaPanel/CoverageLine/CoverageLine.tsx` (modify: call it), `packages/explorer/tests/selection/coverageLabel.test.ts` (create).

**Signature:** `coverageLabel(filter: string, count: number, skycellCount: number): string`
**Behaviour:** `F146·4` when `count < skycellCount`. The bare id when the filter is on every skycell. This moves the logic out of `CoverageLine.tsx` lines 12–20 unchanged, doc comment included.

- [x] Test `coverageLabel carries the count only for a filter on some skycells`: `('F146', 4, 9)` → `'F146·4'`; `('F146', 9, 9)` → `'F146'`; `('F146', 8, 9)` → `'F146·8'`. `<` and `<=` give different results at the boundary, so the boundary case stays.
- [x] Make `CoverageLine` call it. No visible change.
- [x] Commit.

### Task 2: Extract `spreadRgb` from `defaultRgb` (prep, own commit)

**Files:** `packages/explorer/src/utils/color/spreadRgb.ts` (create), `packages/explorer/src/utils/color/defaultRgb.ts` (modify).

**Signature:** `spreadRgb(filters: string[]): Rgb`. The input is sorted (wavelength order) and non-empty. The result is `{ r: last, g: filters[Math.floor(n / 2)], b: first }`, the fallback branch of `defaultRgb` (lines 9–13) moved as it is.

- [x] Make `defaultRgb` call it for the fallback.
- [x] No new test: `defaultRgb.test.ts` "spreads across the present filters otherwise" and "gives one filter to every channel" already cover it, and `rgbAfterToggle` (Task 8) covers it through the bridge.
- [x] Commit.

### Task 3: Rename `toggleSkycell` → `toggleMember` (prep, own commit)

**Files:** `packages/explorer/src/utils/selection/click/toggleSkycell.ts` → `toggleMember.ts`, `packages/explorer/src/utils/selection/click/selectionAfterClick.ts` (modify: import), `packages/explorer/tests/selection/toggleSkycell.test.ts` → `toggleMember.test.ts`.

**Signature:** `toggleMember(list: string[], member: string): string[]`. The behaviour does not change. Rename the parameters and the doc comment so they say "member", not "name".

- [x] `git mv` both files and rename every symbol. Grep `toggleSkycell` afterwards: no hits.
- [x] Commit.

### Task 4: The filter table and nearest-centre hit spans

**Files:** `packages/explorer/src/@types/filters/ImagingFilter.ts`, `packages/explorer/src/@types/filters/FilterHitSpan.ts`, `packages/explorer/src/@types/filters/FilterChartGeometry.ts`, `packages/explorer/src/utils/filters/filters.constants.ts`, `packages/explorer/src/utils/filters/filterHitSpans.ts`, `packages/explorer/src/components/FilterChart/FilterChart.constants.ts` (create, geometry only for now), `packages/explorer/tests/filters/imagingFilters.test.ts`, `packages/explorer/tests/filters/filterHitSpans.test.ts` (all create).

**Contract:**

```ts
/** One Roman imaging filter, simplified from the published effective-area plot. */
type ImagingFilter = {
    readonly id: string;
    readonly minUm: number;     // band edges, µm
    readonly maxUm: number;
    readonly peakM2: number;    // approximate peak effective area, m²; only sets relative band height
    readonly wide: boolean;     // F146: drawn behind the others as a dashed outline, its own target row
};
type FilterHitSpan = { readonly filter: string; readonly fromUm: number; readonly toUm: number };
type FilterChartGeometry = {
    readonly width: number;       // viewBox units = CSS px at the area panel's content width (268)
    readonly minUm: number;       // 0.45
    readonly maxUm: number;       // 2.35
    readonly ticksUm: number[];   // [0.5, 1, 1.5, 2]
    readonly minTargetPx: number; // 24
    // row heights, band slope inset and corner radius: builder's values, from the token scale
};
filterHitSpans(filters: ImagingFilter[], minUm: number, maxUm: number): FilterHitSpan[]
```

`IMAGING_FILTERS: ImagingFilter[]` in wavelength order, values exactly as listed:

| id   | minUm | maxUm | peakM2 | wide |
| ---- | ----- | ----- | ------ | ---- |
| F062 | 0.48  | 0.76  | 2.3    | no   |
| F087 | 0.76  | 0.977 | 2.7    | no   |
| F106 | 0.927 | 1.192 | 2.75   | no   |
| F129 | 1.131 | 1.454 | 2.8    | no   |
| F146 | 0.927 | 2.000 | 2.95   | yes  |
| F158 | 1.380 | 1.774 | 2.9    | no   |
| F184 | 1.683 | 2.000 | 2.8    | no   |
| F213 | 1.950 | 2.300 | 2.8    | no   |

**`filterHitSpans` behaviour:** the caller passes the narrow filters only. Each filter's centre is `(minUm + maxUm) / 2`. The spans are contiguous, in input order, and together cover `[minUm, maxUm]` of the chart. Each boundary sits at the midpoint between neighbouring centres, so a pointer always selects the band whose centre is nearest. Missing filters keep their spans; Task 7 renders those spans as inert. This keeps the targets stable whatever the coverage. F146 is left out: its target is a row of its own (Task 7).

- [x] Test (`imagingFilters.test.ts`) `filter ids sort lexically in band-centre order`: sort a copy by id, sort another by centre, assert the same id order. Code relies on this (Global constraints), and a filter whose name broke the rule would fail here.
- [x] Test `every filter has minUm below maxUm and a unique id` (structural invariant).
- [x] Test (`filterHitSpans.test.ts`) `the F087/F106 overlap splits at the midpoint of their centres`: F087's span ends and F106's begins at 0.964 µm (centres 0.8685 and 1.0595). Use `toBeCloseTo`.
- [x] Test `a point inside two bands belongs to the nearer centre`: 0.95 µm lies in both F087 and F106 and falls in F087's span. 1.70 µm lies in both F158 and F184 and falls in F158's span, because the boundary is 1.70925.
- [x] Test `the outer spans reach the chart edges`: the first `fromUm` is 0.45 and the last `toUm` is 2.35.
- [x] Test `every narrow span is at least the minimum target at the chart width`: `(toUm − fromUm) / (maxUm − minUm) × FILTER_CHART_GEOMETRY.width ≥ minTargetPx`. Hand check: the narrowest is F106 at about 0.212 µm, which is about 29.9 px at 268. This is a property test against the geometry, so it fails if anyone shrinks the axis, the width or a band.
- [x] Commit.

### Task 5: Chromatic colours

**Files:** `packages/explorer/src/@types/color/FilterColor.ts`, `packages/explorer/src/utils/color/chromaticColors.ts`, `packages/explorer/src/utils/color/cssRgb.ts`, `packages/explorer/tests/color/chromaticColors.test.ts`, `packages/explorer/tests/color/cssRgb.test.ts` (all create).

**Contract:**

```ts
/** A selected filter and its colour as RGB weights, 0–1 per channel (the chart draws it; the GPU will mix with it). */
type FilterColor = { readonly filter: string; readonly color: Vec3 };
chromaticColors(filters: string[]): FilterColor[]   // input sorted by wavelength; output in input order
cssRgb(color: Vec3): string                          // 'rgb(R G B)', channels × 255, rounded
```

**Behaviour:** for `n ≥ 2`, filter `i` gets hue `240° × (1 − i / (n − 1))`, with full saturation and value, converted HSV → RGB. The shortest is blue (240°) and the longest red (0°). One filter gets white `[1, 1, 1]`, so a one-filter mix reads as plain luminance. No filters gives `[]`.

- [x] Test `two filters are blue then red`: `['F106', 'F158']` → `[0,0,1]`, `[1,0,0]`.
- [x] Test `three filters are blue, green, red`: the colours of the default mix, matching today's R/G/B mosaic.
- [x] Test `five filters step through cyan and yellow`: hues 240/180/120/60/0 → `[0,0,1]`, `[0,1,1]`, `[0,1,0]`, `[1,1,0]`, `[1,0,0]`.
- [x] Test `one filter is white; none is empty`.
- [x] Test `cssRgb scales and rounds each channel`: `[1, 0.5, 0]` → `'rgb(255 128 0)'`.
- [x] Commit.

### Task 6: `FilterChart`, display only, in the hover card

**Files:** `packages/explorer/src/@types/filters/BandLayout.ts`, `packages/explorer/src/utils/filters/wavelengthToX.ts`, `packages/explorer/src/utils/filters/bandPath.ts`, `packages/explorer/src/utils/filters/layoutFilterChart.ts` (create); `packages/explorer/src/components/FilterChart/FilterChart.tsx`, `FilterChart.module.css`, `FilterChart.constants.ts` (extend: copy), `packages/explorer/src/components/FilterChart/FilterBand/FilterBand.tsx`, `FilterBand.module.css` (create); `packages/explorer/src/components/HoverCard/HoverCard.tsx`, `HoverCard.module.css` (modify).

**Contract:**

```ts
type BandLayout = {
    readonly filter: string;
    readonly wide: boolean;
    readonly path: string;                                   // rounded trapezoid, viewBox units
    readonly label: { readonly x: number; readonly y: number; readonly anchor: 'middle' | 'end' };
    readonly hit: { readonly x: number; readonly y: number; readonly width: number; readonly height: number };
};
wavelengthToX(um: number, geometry: FilterChartGeometry): number
bandPath(box: { left: number; right: number; top: number; bottom: number }, inset: number, radius: number): string
layoutFilterChart(filters: ImagingFilter[], geometry: FilterChartGeometry): BandLayout[]  // wide band first (drawn behind)

export type FilterChartProps = {
    readonly coverage: FilterCoverage[];          // lit filters; any other table filter draws as a dim outline
    readonly skycellCount: number;                // a lit filter with count < skycellCount is labelled `F146·4`
    readonly selected: FilterColor[];             // the colour mix: each selected filter with its colour
    readonly onToggle?: (filter: string) => void; // absent: display only
};
```

`selected` carries both the selection and its colours in one prop, so the two can never disagree. Building it with `chromaticColors` is the container's job.

**Drawing:** x runs from `minUm` to `maxUm` across `width`. Below the plot is one row of tick labels: `0.5`, `1.0`, `1.5`, `2.0 µm`, with the unit on the last tick only. There is no y axis. The rows, top to bottom, are:

1. **The wide row**, at least `minTargetPx` tall. F146's label sits at the right end of its span.
2. **Two label rows for the narrow ids**, alternating by wavelength order (F062, F106, F158, F213 in one; F087, F129, F184 in the other). With two rows, same-row neighbours are at least 60 px apart, enough for `✓ F087·99`.
3. **The plot.** Each narrow band is a rounded trapezoid whose height is `plotHeight × peakM2 / max narrow peakM2`.
4. **The ticks.**

F146 is a dashed rounded outline behind the narrow bands, rising from the baseline to the bottom of the wide row. This makes it the tallest shape, a simplification of its 2.95 m² peak that gives its label and target room.

**Band states (props → look):** a lit band has a neutral fill (`--surface-control-active`) and an `--color-fg` label. A missing band is a dim outline (`--color-fg-ghost` stroke), with no fill and a dim label. Selected bands come in Task 7. Exact paddings and type sizes come from the tokens. The SVG is `width: 100%` of its column, so in the hover card (228 px content) it scales by 0.85, which keeps 10 px text at least 8.5 px.

**Accessibility:** without `onToggle`, the `<svg>` has `role="img"` and an `aria-label` that names the lit filters (`Filters: F106 F129 F158`, copy in `FilterChart.constants.ts`).

**Hover card:** the chart replaces the `.filters` paragraph (`HoverCard.tsx` lines 20–24). It gets `coverage = coverageByFilter([skycell])`, `skycellCount = 1` and `selected = []` (the card shows availability only), and no `onToggle`. With no skycell the chart is not rendered, and the hint shows as it does today. Remove the `.filters` rule from the CSS.

- [x] No unit test for `layoutFilterChart` or `bandPath`: the screenshot shows a wrong path at once, and a golden path string would be a change-detector. `wavelengthToX` is covered through the Task 4 property test's arithmetic, so it needs no test of its own either.
- [x] Screenshot (Task 10 method) the hover card over a skycell at 1728, and look at it: labels don't overlap, F146 is behind, missing bands are dim.
- [x] Commit.

### Task 7: Interactive bands: toggle, check mark, hover and focus

**Files:** `packages/explorer/src/components/FilterChart/FilterChart.tsx`, `FilterChart.module.css`, `FilterChart.constants.ts`, `packages/explorer/src/components/FilterChart/FilterBand/FilterBand.tsx`, `FilterBand.module.css` (modify).

**Behaviour:**

- **Targets.** With `onToggle`, each lit band gets an HTML `<button type="button" aria-pressed={selected}>` inside a `<foreignObject>` covering the band's `hit` box. Its accessible name is the visible label (`F158·4`). Using a native button gives Enter, Space and focus for free.
- **Hit boxes.** A narrow band's box is its `filterHitSpans` column, from the top of the label rows down to the baseline. F146's box is its span across the wide row. The boxes never overlap, so where trapezoids overlap the nearer centre wins without any z-order logic. Shapes are `pointer-events: none`. A missing band renders no button, so its column is inert.
- **Selected look.** The band fills with its colour (`--band-color: cssRgb(color)` as a custom property), and its label gains a leading check mark (`✓`, a constant). F146 selected is its dashed outline in its colour plus a translucent fill: `color-mix(in srgb, var(--band-color) 25%, transparent)`, or whatever amount the screenshot settles on. Weight never changes on selection.
- **Hover** (behind `@media (hover: hover)`) lightens the band's outline. **Focus** (`.root:has(.hit:focus-visible)`) draws `--focus-ring` around the band's shape, not around the invisible column. Both rules live in `FilterBand.module.css` and do not reach into other components.
- **Group.** With `onToggle` the `<svg>` has `role="group"` and `aria-label="Filters"`. DOM order is F146 first, then narrow bands by wavelength. The tab order follows it.
- **Clicking** calls `onToggle(filter)` and nothing else. The chart holds no state: what is selected comes back through `selected`.

- [x] No unit test: no DOM environment exists, and the logic that can fail (the spans) is tested in Task 4. Check it in the browser in Task 10.
- [x] Commit.

### Task 8: The interim bridge from the R/G/B override to the chart's selection

**review: yes**

**Files:** `packages/explorer/src/utils/color/selectedFromRgb.ts`, `packages/explorer/src/utils/color/rgbAfterToggle.ts`, `packages/explorer/tests/color/rgbAfterToggle.test.ts` (create).

**Contract:**

```ts
selectedFromRgb(rgb: Rgb): string[]                       // the distinct channel filters, sorted (wavelength order)
rgbAfterToggle(rgb: Rgb, filter: string): Rgb | null      // spreadRgb(sorted(toggleMember(selectedFromRgb(rgb), filter))); null when that empties the set
```

The module headers say what these do: they map the three-channel override onto a set of filters, and they last only until the colour slice holds that set (the slice change is the float-tiles stream's job). No date and no plan name in the comments.

- [x] Test `adding a filter to the default mix spreads R/G/B over all four`: `{r:F158, g:F129, b:F106}` + `F213` → `{r:'F213', g:'F158', b:'F106'}`. F129 drops out; this is the known loss.
- [x] Test `removing the middle filter leaves two`: `{r:F158, g:F129, b:F106}` − `F129` → `{r:'F158', g:'F158', b:'F106'}`.
- [x] Test `removing the only filter returns null`: `{r:F106, g:F106, b:F106}` − `F106` → `null`.
- [x] Test `adding to a one-filter mix gives two filters`: `{r:F106, g:F106, b:F106}` + `F062` → `{r:'F106', g:'F106', b:'F062'}`.
- [x] No separate test for `selectedFromRgb`: the four cases above exercise it, including deduplication.
- [x] Commit.

### Task 9: The area panel uses the chart; ChannelPicker and CoverageLine go

**review: yes**

**Files:** `packages/explorer/src/components/AreaPanel/AreaPanel.tsx` (modify), `packages/explorer/src/components/AreaPanel/AreaPanel.constants.ts` (modify: drop `CHANNEL_LABELS`), `packages/explorer/src/components/containers/AreaPanelContainer.tsx` (modify), `packages/explorer/src/components/AreaPanel/ChannelPicker/` (delete: `.tsx`, `.module.css`, `.constants.ts`), `packages/explorer/src/components/AreaPanel/CoverageLine/` (delete: `.tsx`, `.module.css`), `packages/shared/src/styles/tokens.css` (modify: drop `--color-channel-r/g/b`, which nothing reads after this).

**AreaPanel props, before → after (the only prop change):**

```ts
// before
readonly rgb: Rgb;
readonly onChannel: (channel: keyof Rgb, filter: string) => void;
// after
readonly selected: FilterColor[];
readonly onToggle: (filter: string) => void;
```

`<FilterChart coverage={coverage} skycellCount={skycellCount} selected={selected} onToggle={onToggle} />` takes the place of `<CoverageLine …/>`. The `<ChannelPicker …/>` line is deleted. Nothing else in `AreaPanel` moves.

**Container:** keep `hasColour` and `resolveRgb` as they are. Then:

- `selected = hasColour ? chromaticColors(selectedFromRgb(rgb)) : []`.
- `onToggle(filter)`: `const next = rgbAfterToggle(rgb, filter)`. If `next` is null, do nothing. Otherwise dispatch `channelChosen` for each of `r`, `g`, `b` whose filter changed (the dispatch loop is orchestration, so it may stay in the container).
- The `NO_RGB` import stays only if it is still read.

- [x] Grep afterwards for `ChannelPicker`, `CoverageLine`, `CHANNEL_LABELS`, `CHANNELS`, `color-channel` and `onChannel` across `packages/` (excluding `dist/`): no hits.
- [x] In the browser: the default selection shows F106 blue, F129 green and F158 red, matching the mosaic's colours. Toggling F213 on re-colours the mosaic and the chart (F213 red, F158 green, F106 blue). The mosaic settles once, without tile errors.
- [x] No new test: Task 8 covers the bridge, and the wiring is plumbing.
- [x] Commit.

### Task 10: Screenshots, states and the UI self-check

**Files:** none committed. The capture script and images go in the session scratchpad.

**Method:** `npm run shot -- 'ra=141.18&dec=26.75&fov=0.5' --url 'http://[::1]:5173' --out <file>` gives the settled field (NGC 2862, which has coverage). `shot` cannot hover or select, so the panel states come from a throwaway Playwright script in the scratchpad. It reuses `tools/shot/launchGpuChromium.ts` (headless, GPU-checked), waits on `window.__romanExplorer.isSettled()` like `shot.ts` does, then hovers and clicks or Shift-drags over skycells and screenshots at `--size 1728x1000` and `400x800`. Never headed.

**States to capture and look at:**

| Surface | State | 1728 | 400 |
| --- | --- | --- | --- |
| Hover card | no skycell (hint, no chart) | yes | n/a: the card is hidden at ≤ 640 px |
| Hover card | skycell with few filters, with many | yes | n/a |
| Area panel | one skycell, default three selected | yes | yes |
| Area panel | box with partial coverage (`·n` labels) | yes | yes |
| Area panel | after toggling a fourth filter on, and one off | yes | yes |
| Area panel | one-filter area (single band, white) | yes, if a field has one | yes |
| Area panel | band hovered; band focused by keyboard | yes | yes |

- [x] Keyboard only: Tab reaches each lit band in order and the focus ring is visible on the shape. Enter and Space toggle. Escape still clears the selection as before. Missing bands are skipped.
- [x] At 400 px nothing overflows sideways. Every band's target is at least 24 px wide (check with the dash or devtools element boxes).
- [x] Do one pass of the `ui-ux.md` critique per section. Fix major and blocking findings. Remove one thing.
- [x] Report: the person-and-job line from the spec, the screenshots, and one line per self-check item.

### Ground note (Tasks 11–14)

Owner rulings, 2026-12-12: a colour menu on each band, a mix in the store, an N-layer mosaic.

- **Joints that exist:** `chromaticColors` + `FilterColor` (the auto hue per filter), `toggleMember`, and, after Task 11, `CoaddRef` in the plan (the plan names coadds, not URLs) and `selectMosaicDisplay`.
- **Joints missing:** a store home for "which filters, in which colours" (today three channel slots), a tile of N coloured layers (today an R/G/B triple), and a compose that weighs N greys (today one grey per channel).
- **Moves first:** Task 11 cherry-picks the three float-tiles prep commits, unchanged in intent, so this branch and float-tiles share the plan shape.
- **Order: 11 → 12 (mosaic) → 13 (store) → 14 (menu).** The mosaic goes before the store, against the requested order, because that is the order with no throwaway code. Task 12 makes `planMosaic` take `FilterColor[]` and feeds it from the bridge that already exists (`chromaticColors(selectedFromRgb(rgb))`). Task 13 then deletes the bridge and repoints that one call. Store first would need a mix → R/G/B adapter for `planMosaic` that Task 12 then deletes.
- **What dies:** `Rgb`, `RgbOverride`, `channelChosen`, `resolveRgb`, `defaultRgb`, `spreadRgb` (its first/middle/last rule lives on in `defaultMix`), `selectedFromRgb`, `rgbAfterToggle`, `selectResolvedRgb`, `selectOverride`, `NO_RGB`, `PREFERRED_RGB`, `composeChannels`, and the `channels` triple on `PlannedTile`.

### Task 11: Cherry-pick the float-tiles prep (prep, own commits)

**review: yes**

**Files:** whatever the three commits touch (`git show --stat 290d743 1272406 0c48fe3`): `components/containers/AreaPanelContainer.tsx`, `store/color/selectors.ts`, `store/mosaic/mosaicSaga/currentPlanSaga.ts`, `@types/mosaic/{CoaddRef,PlannedTile,MosaicDisplay}.ts`, `services/buildTile/buildTile.ts`, `services/buildTile/utils/{previewUrl,previewUrl.constants}.ts`, `utils/mosaic/{mosaic.constants,mosaicSignature,planMosaic}.ts`, `utils/mosaic/previewUrl.ts` (delete), `store/mosaic/{mosaicSaga,mosaicSaga.constants}.ts`, `store/mosaic/mosaicSaga/{flushBatchSaga,followDisplaySaga,followOpacitySaga}.ts`, and the tests `tests/sagas/{currentPlanSaga,followDisplaySaga}.test.ts`, `tests/mosaic/{mosaicSignature,planMosaic}.test.ts`, `tests/mosaic/previewUrl.test.ts` → `tests/services/previewUrl.test.ts`. All are under `packages/explorer/`.

**Precondition:** the fix wave is committed and `git status` is clean.

- [x] `git cherry-pick -x 290d743`. Expect one conflict, in `AreaPanelContainer.tsx`, because this branch changed it. Resolve it like this:
  - Keep this branch's body: `FilterChart`, `selected = hasColour ? selectedFromRgb(rgb) : []`, and the `onToggle` loop over `channelChosen`.
  - Take the commit's reads: `opacity` from `selectOpacity`, and `rgb` from `selectResolvedRgb` through `useCallback` and `shallowEqual`.
  - Call every hook above the `if (selection.kind === 'none') return null` line.
  - Use `hasColour ? rgb : NO_RGB` as the one `rgb` that both `selected` and `onToggle` read.
  - Leave `HoverCardContainer` alone. It reads `selectOverride`, which the commit keeps, and Task 13 rewrites it.
  - Grep `selectColor` → no hits. Finish with `git cherry-pick --continue`, keeping the original message plus one line: `Conflict: AreaPanelContainer keeps the filter chart's toggle bridge.`
- [x] `git cherry-pick -x 1272406`, then `git cherry-pick -x 0c48fe3`. Expect both to apply cleanly: this branch has not touched those files.
- [x] After each pick, run `npm run typecheck` and `npm test`: all green. Don't add tests; the commits bring their own.
- [x] In the browser (`http://[::1]:5181`, NGC 2862, `ra=141.18&dec=26.75&fov=0.5`): select an area. The mosaic builds, the opacity slider fades it, and toggling F213 re-colours it.
- [x] `selectResolvedRgb` stays for now: the panel and `currentPlanSaga` read it. Task 13 deletes it.

### Task 12: The mosaic composes N coloured layers

**review: yes**

**Files:** `packages/explorer/src/@types/mosaic/MosaicLayer.ts`, `packages/explorer/src/@types/mosaic/DecodedLayer.ts`, `packages/explorer/src/utils/mosaic/composeLayers.ts`, `packages/explorer/tests/mosaic/composeLayers.test.ts` (create); `packages/explorer/src/@types/mosaic/PlannedTile.ts`, `packages/explorer/src/@types/color/FilterColor.ts` (doc line only: "the mosaic mixes with it"), `packages/explorer/src/utils/mosaic/planMosaic.ts`, `packages/explorer/src/utils/mosaic/mosaicSignature.ts`, `packages/explorer/src/utils/mosaic/mosaic.constants.ts` (the `PREVIEW_CACHE_LIMIT` comment: "64 tiles x the default mix's 3 filters"), `packages/explorer/src/services/buildTile/buildTile.ts`, `packages/explorer/src/store/mosaic/mosaicSaga/currentPlanSaga.ts`, `packages/explorer/tests/mosaic/{planMosaic,mosaicSignature}.test.ts`, `packages/explorer/tests/sagas/currentPlanSaga.test.ts` (modify); `packages/explorer/src/utils/mosaic/composeChannels.ts`, `packages/explorer/tests/mosaic/composeChannels.test.ts` (delete).

**Contract:**

```ts
/** One filter's coadd in a tile and the colour it adds to the image, RGB weights 0–1. */
type MosaicLayer = { readonly coadd: CoaddRef; readonly color: Vec3 };
/** One skycell of a plan: a layer per mix filter the skycell has, in mix order. */
type PlannedTile = { name: string; corners: Vec2[]; layers: MosaicLayer[] };   // replaces `channels`
/** A decoded grey preview and its layer colour. */
type DecodedLayer = { readonly image: RgbaImage; readonly color: Vec3 };

planMosaic(skycells: Skycell[], colors: FilterColor[]): MosaicPlan
composeLayers(layers: DecodedLayer[]): RgbaImage   // layers non-empty, all one size
```

The field is `color`, not the owner's `colour`, because `MosaicLayer.color` is copied straight from `FilterColor.color`.

**`planMosaic`:** the cap check comes first, as today. Then each skycell that has at least one of the `colors` filters gets a tile. Its layers follow `colors` order, one per filter the skycell has, holding that filter entry's `{ program, fileSetName }` and the filter's colour. A skycell with none of the filters gets no tile, so it is never a failed tile. An empty `colors` gives `{ status: 'ok', tiles: [] }`, and `showPlanSaga` clears the mosaic.

**`composeLayers` (the white balance):** at each pixel, layer *i* contributes its grey `vᵢ`, which is the preview's red byte. A pixel that is flat white (R = G = B = `NODATA_BYTE`) or has alpha 0 has no data and contributes 0. For each channel *c*:

`out_c = Σᵢ vᵢ·colorᵢ[c] / Σᵢ colorᵢ[c]`

The denominator sums over **all the tile's layers**, not per pixel. It is 0 for a channel no layer weights, and then `out_c` is 0. Alpha is the highest alpha among the layers with data at that pixel, and 0 where none has data. Rounding is the `Uint8ClampedArray`'s. The module header carries this rule and says the code is interim: the float-tiles GPU mix replaces it.

**`mosaicSignature`:** each layer is written as `${program}/${fileSetName}@${color.join(',')}`, so a colour change restarts the mosaic.

**`buildTile`:** decode every layer's coadd, then compose with `composeLayers`. `decode` takes a `CoaddRef`, never null.

**`currentPlanSaga`:** `planMosaic(skycells, chromaticColors(selectedFromRgb(rgb)))`, where `rgb` comes from `selectResolvedRgb`. This line is interim and Task 13 replaces it. The default mix still composes blue/green/red as today. The one visible change is a two-filter mix, which composes blue and red instead of blue and yellow.

Test fixtures put 7 in G and 9 in B so that reading the wrong byte shows (the old `preview()` helper).

- [x] Test `two primaries each fill their own channel`: blue `[0,0,1]` at grey 100 and red `[1,0,0]` at grey 200, 1×1 → `[200, 0, 100, 255]`.
- [x] Test `equal greys under overlapping hues compose to the same grey`: blue `[0,0,1]`, cyan `[0,1,1]` and yellow `[1,1,0]`, all at 120 → `[120, 120, 120, 255]`. The weight sums are R 1, G 2, B 2.
- [x] Test `unequal greys average per channel by weight`: the same hues at 60, 120 and 180 → `[180, 150, 90, 255]`. R = 180/1, G = (120+180)/2, B = (60+120)/2.
- [x] Test `fractional weights scale and round`: `[0.5,0,0]` at 100 and `[1,0,0]` at 200 → R = 250/1.5 = 166.67, so `[167, 0, 0, 255]`.
- [x] Test `a white layer is plain luminance`: `[1,1,1]` at 77 → `[77, 77, 77, 255]`.
- [x] Test `a pixel with no data in any layer is transparent; one layer without data leaves its share dark`. Keep the MAST no-data comment. 2×1, blue layer `[255,255,255,255, 255,255,255,255]`, red layer `[12,0,0,0, 60,0,0,255]` → `[0,0,0,0, 60,0,0,255]`. Blue has no data at either pixel, and red's first pixel has alpha 0.
- [x] `planMosaic` test `a tile has one layer per mix filter the skycell has, in mix order, with its colour`: colors F062 `[0,0,1]`, F106 `[0,1,0]`, F158 `[1,0,0]`. A cell with F158 (program 1020) and F106 (program 7) → layers `[{ coadd: { program: 7, fileSetName: 'set_7_f106' }, color: [0,1,0] }, { coadd: { program: 1020, fileSetName: 'set_1020_f158' }, color: [1,0,0] }]`, and `corners` is the same reference.
- [x] `planMosaic` test `a skycell with none of the mix filters gets no tile; an empty mix plans none`: cells a (F106) and b (F213) under the colors above → tile names `['a']`. Any cells with `[]` → `{ status: 'ok', tiles: [] }`. Keep the capped test, passing colors.
- [x] `mosaicSignature`: move the helper to layers and add a case where the same coadd with colour `[1,0,0]` vs `[0,1,0]` gives a different signature.
- [x] `currentPlanSaga` test: override `{ r: 'F213' }` on a cell with F106/F129/F158/F213 → layers `fileSetName` `['set_f106','set_f129','set_f213']` with colours `[0,0,1]`, `[0,1,0]`, `[1,0,0]`.
- [x] Grep `composeChannels`, `channels`, `\.urls` in `packages/explorer/src` and `tests` → no hits.
- [x] Browser, before and after the task, on the same field (`ra=141.18&dec=26.75&fov=0.5`, one box at 1728): the default-mix mosaic looks the same, and there are no tile errors in the console.
- [x] Commit.

### Task 13: The colour slice holds the mix; the R/G/B override and its bridge go

**review: yes**

**Files:** `packages/explorer/src/@types/color/MixLayer.ts`, `packages/explorer/src/@types/color/MixPick.ts`, `packages/explorer/src/utils/color/defaultMix.ts`, `mixFor.ts`, `mixAfterPick.ts`, `mixColors.ts`, `packages/explorer/tests/color/defaultMix.test.ts`, `mixFor.test.ts`, `mixAfterPick.test.ts`, `mixColors.test.ts` (create); `packages/explorer/src/utils/color/rgb.constants.ts` → `color.constants.ts` (rename; `chromaticColors.ts` follows the import); `packages/explorer/src/@types/store/ColorState.ts`, `packages/explorer/src/store/color/{colorSlice,actions,color.constants,selectors}.ts`, `packages/explorer/src/store/mosaic/mosaicSaga.constants.ts`, `packages/explorer/src/store/mosaic/mosaicSaga/currentPlanSaga.ts`, `packages/explorer/src/components/containers/{AreaPanelContainer,HoverCardContainer}.tsx`, `packages/explorer/src/components/AreaPanel/{AreaPanel.tsx,AreaPanel.constants.ts}`, `packages/explorer/src/components/HoverCard/HoverCard.tsx`, `packages/explorer/src/components/FilterChart/FilterChart.tsx`, `packages/explorer/tests/sagas/{currentPlanSaga,mosaicSaga,mosaicSagaBatches,followDisplaySaga}.test.ts` (modify: state shape); `packages/explorer/src/@types/color/{Rgb,RgbOverride}.ts`, `packages/explorer/src/utils/color/{defaultRgb,resolveRgb,spreadRgb,selectedFromRgb,rgbAfterToggle}.ts`, `packages/explorer/tests/color/{defaultRgb,resolveRgb,rgbAfterToggle}.test.ts` (delete).

**Contract:**

```ts
/** A filter in the colour mix; `color` is the person's pick (RGB weights 0–1), absent = its automatic hue. */
type MixLayer = { readonly filter: string; readonly color?: Vec3 };
/** What a person picks for one filter: its automatic hue, out of the mix, or a colour. */
type MixPick = 'auto' | 'off' | Vec3;
/** `mix` null: nothing picked yet, so each area shows its default mix. Every MixLayer[] is in wavelength (id) order. */
type ColorState = { mix: MixLayer[] | null; opacity: number };   // COLOR_INITIAL_STATE: { mix: null, opacity: DEFAULT_OPACITY }

// store/color/actions.ts
export const { mixChanged, opacityChanged } = colorSlice.actions;   // mixChanged(MixLayer[]) replaces the whole mix
// store/color/selectors.ts: selectMix(state): MixLayer[] | null, plus selectOpacity and selectMosaicDisplay as they are

defaultMix(coverage: FilterCoverage[]): MixLayer[]
mixFor(coverage: FilterCoverage[], mix: MixLayer[] | null): MixLayer[]          // the mix an area shows
mixAfterPick(mix: MixLayer[], filter: string, pick: MixPick): MixLayer[]
mixColors(mix: MixLayer[]): FilterColor[]                                       // the colour each layer adds to the image
```

**The rules, pinned:**

- **Default** (`defaultMix`, today's `defaultRgb` read as a set). Constant: `DEFAULT_MIX_FILTERS = ['F106', 'F129', 'F158']` in `utils/color/color.constants.ts`, which replaces `PREFERRED_RGB`. If the area has all three, the result is those three. Otherwise it is the area's sorted filters at first, `floor(n / 2)` and last, deduplicated. No coverage gives `[]`.
- **Area change** (`mixFor`). With nothing picked (`null`), an area shows its default. A picked mix keeps, per area, only the filters that area has, colours included. When none remain, the mix is empty: the hint shows and no mosaic builds. It never falls back to the default, so an empty mix means one thing whatever caused it.
- **Edits** (`mixAfterPick`). `'off'` removes the filter; removing the last one leaves `[]`. `'auto'` adds the filter or clears its colour. A `Vec3` adds the filter or sets its colour. The result is sorted by id. Containers dispatch `mixChanged(mixAfterPick(mix ?? shown, filter, pick))`: an edit applies to the person's mix, or to the area's default while nothing is picked, so picked filters the current area lacks survive. There is no 3-filter limit.
- **Colours** (`mixColors`). The auto hues come from `chromaticColors` over **all** the mix's filters, picked ones included, so a pick never re-hues the others. A picked layer keeps its own colour.

**Wiring:**

- `currentPlanSaga`: `planMosaic(skycells, mixColors(mixFor(coverageByFilter(skycells), mix)))`, with `mix` from `selectMix`.
- `MOSAIC_WRITERS` and `RETRY_WRITERS`: `channelChosen` becomes `mixChanged`.
- `AreaPanelContainer`: read `selectMix`, then `shown = hasColour ? mixFor(coverage, mix) : []`, memoised on `[coverage, mix]`, with every hook above the early return. The cherry-picked `useCallback`/`shallowEqual` read goes. `onToggle(filter)` dispatches `mixChanged(mixAfterPick(mix ?? shown, filter, inShown ? 'off' : 'auto'))`.
- `HoverCardContainer`: `mix = skycell ? mixFor(coverageByFilter([skycell]), selectMix result) : []`.
- Props:
  - `FilterChartProps.selected: string[]` becomes `mix: MixLayer[]`, and a band is in the mix iff it has a layer.
  - `HoverCardProps.selected` becomes `mix: MixLayer[]`.
  - `AreaPanelProps.selected` becomes `mix: MixLayer[]`.
- `AreaPanel`: when `mix` is empty, show `MIX_EMPTY_HINT = 'Click a band to add its filter to the image'` (in `AreaPanel.constants.ts`) under the chart, in the existing `.message` style with `role="status"`.

- [x] `defaultMix` test `the preferred three when the area has all of them`: F062 F106 F129 F158 F213 → F106 F129 F158.
- [x] `defaultMix` test `otherwise the shortest, middle and longest present`: F062 F106 F158 F213 → F062 F158 F213, because `floor(4/2) = 2` picks F158.
- [x] `defaultMix` test `two give both, one gives one, none gives none`: F106 F158 → both; F106 → F106; `[]` → `[]`.
- [x] `mixFor` test `nothing picked shows the area's default`: (F106 F129 F158, `null`) → F106 F129 F158, no colours.
- [x] `mixFor` test `a picked mix keeps only the filters the area has, colours included`: `[F106 {color [1,0,1]}, F213]` on F106 F129 F158 → `[F106 {color [1,0,1]}]`.
- [x] `mixFor` test `a picked mix the area has none of is empty, never the default`: `[F213]` → `[]`, and `[]` → `[]`.
- [x] `mixAfterPick` test `auto adds a filter in wavelength order`: `[F106, F158]` + F129 auto → `[F106, F129, F158]`.
- [x] `mixAfterPick` test `a colour sets that filter's colour, or adds it with that colour`: `[F106, F129 {[1,0,0]}]` + F106 `[0,1,1]` → `[F106 {[0,1,1]}, F129 {[1,0,0]}]`. Then `[F106]` + F213 `[1,0,1]` → `[F106, F213 {[1,0,1]}]`.
- [x] `mixAfterPick` test `auto clears a colour`: `[F129 {[1,0,0]}]` + F129 auto → `[F129]` with no `color` key.
- [x] `mixAfterPick` test `off removes; removing the last leaves an empty mix`: `[F106, F158]` − F158 → `[F106]`; `[F106]` − F106 → `[]`; `[F106]` − F213 → `[F106]`.
- [x] `mixColors` test `auto layers take their spread hue; a pick keeps its colour and its slot`: `[F106, F129, F158]` → `[0,0,1]`, `[0,1,0]`, `[1,0,0]`. `[F106, F129 {[1,0,1]}, F158]` → `[0,0,1]`, `[1,0,1]`, `[1,0,0]`, where F158 stays red. `[]` → `[]`.
- [x] `currentPlanSaga` test, rewritten: state `color: { mix: [{ filter: 'F106', color: [1,0,1] }, { filter: 'F213' }], opacity: 1 }` on the F106/F129/F158/F213 cell → layers `[set_f106 @ [1,0,1], set_f213 @ [1,0,0]]`.
- [x] The other saga tests: change `color: { override: {}, … }` to `color: { mix: null, … }`.
- [x] No reducer test: `mixChanged` is a setter, and its cases live in `mixAfterPick`.
- [x] Grep across `packages/` (excluding `dist/` and `packages/docs/superpowers/{plans,specs}`) for `RgbOverride|\bRgb\b|channelChosen|resolveRgb|defaultRgb|spreadRgb|selectedFromRgb|rgbAfterToggle|selectResolvedRgb|selectOverride|NO_RGB|PREFERRED_RGB|rgb\.constants` → no hits.
- [x] Browser (`http://[::1]:5181`, headless GPU), saving screenshots as `t13-*.png`:
  - NGC 2862 box: F106/F129/F158 are coloured and the other lit bands grey. The mosaic matches Task 12.
  - Toggle F213 on: four bands are in the mix, and the mosaic re-hues to four layers (**4+ filter mosaic**, 1728).
  - Toggle all three defaults off, then F213 off: the hint shows and the mosaic clears.
  - Field `ra=81.0129&dec=-69.8119&fov=0.5` (all eight filters): add all eight and get an 8-layer mosaic (1728 and 400).
  - Area change: pick F213 + F158 on NGC, then select a box on the five-filter field `ra=84.2555&dec=-5.5190&fov=0.5`. The panel shows the two-filter set restricted to what that field has, or the hint if it has neither.
  - Hover a skycell: its card colours only the bands in the current mix.
- [x] Commit.

### Task 14: Each band opens a colour menu; a legend shows the image colours

**review: yes**

**Files:** `packages/explorer/src/@types/color/PaletteEntry.ts`, `packages/explorer/src/components/FilterChart/FilterColourMenu/FilterColourMenu.tsx`, `FilterColourMenu.module.css`, `FilterColourMenu.constants.ts`, `packages/explorer/src/components/AreaPanel/MixLegend/MixLegend.tsx`, `MixLegend.module.css`, `MixLegend.constants.ts` (create); `packages/explorer/src/utils/color/cssRgb.ts`, `packages/explorer/tests/color/cssRgb.test.ts` (restore: `git checkout d36b465 -- <both paths>`, as the fix wave deleted them with their last caller); `packages/explorer/src/components/FilterChart/FilterChart.tsx`, `FilterChart.constants.ts`, `packages/explorer/src/components/FilterChart/FilterBand/FilterBand.tsx`, `FilterBand.module.css`, `packages/explorer/src/components/AreaPanel/AreaPanel.tsx`, `packages/explorer/src/components/AreaPanel/MosaicStatus/MosaicStatus.constants.ts`, `packages/explorer/src/components/containers/AreaPanelContainer.tsx` (modify).

Load `create-component` and read `ui-ux.md` first.

**Decision: how a lit band not in the mix is added.** Every lit band opens the same menu. A band outside the mix shows **Off** as its selected option, and picking **Auto** or a hue adds it. This gives one control with one meaning: the band's state is a choice among the options, with no mode and no second gesture. The cost is that adding takes two steps (open, pick), which is the same for every band.

**Contract:**

```ts
type PaletteEntry = { readonly label: string; readonly color: Vec3 };

// FilterColourMenu.constants.ts
MIX_PALETTE: PaletteEntry[]   // Red [1,0,0], Yellow [1,1,0], Green [0,1,0], Cyan [0,1,1], Blue [0,0,1], Magenta [1,0,1]
FILTER_COLOUR_AUTO = 'Auto'; FILTER_COLOUR_OFF = 'Off'
filterColourMenuLabel = (filter: string) => `${filter} colour`

export type FilterColourMenuProps = {
    readonly id: string;                      // the popover's id; the band's button names it in popoverTarget
    readonly filter: string;
    readonly pick: MixPick;                   // the selected option
    readonly onPick: (pick: MixPick) => void;
};
export type FilterChartProps = { coverage; skycellCount; mix: MixLayer[]; onPick?: (filter: string, pick: MixPick) => void };  // onToggle goes
export type FilterBandProps = { layout; label; lit; pick: MixPick; onPick?: (pick: MixPick) => void };                        // inMix and onToggle go
export type MixLegendProps = { readonly colors: FilterColor[] };
// AreaPanelProps: onToggle becomes onPick: (filter: string, pick: MixPick) => void
```

**The band's pick:** if the filter has no layer, `'off'`. Otherwise the layer's `color`, or `'auto'` when it has none. A band is coloured iff its pick is not `'off'`, as before: the plot colour, never the image colour.

**Menu behaviour (native popover, listbox pattern):**

- **Trigger.** The band's button gets `popoverTarget={id}`, `aria-haspopup="listbox"`, and the accessible name `${label}, ${pickName}` (`F158·4, Auto`, `F213, Off`, `F106, Cyan`). `pickName` is Auto, Off or the palette label. The name carries the state, so `aria-pressed` goes. Click, Enter and Space open the menu.
- **Popover.** `popover="auto"`, so only one menu is open, an outside click closes it without a pick, and Escape closes it. Place it with CSS anchor positioning under its band (`position-area: block-end`, `position-try-fallbacks: flip-block, flip-inline`), on the floating-panel vocabulary from `components/shared/floating.module.css` via `composes`. No animation: it is opened many times a minute.
- **Options.** `role="listbox"` with `aria-label={filterColourMenuLabel(filter)}`. Order: Auto, Off, then the six palette hues, each with a swatch (`--swatch: cssRgb(color)`). The selected option has `aria-selected="true"` and a leading `✓` (a constant), so colour is not the only signal.
- **Keys.** On open, focus moves to the selected option. ArrowUp and ArrowDown move without wrapping; Home and End go to the first and last. Enter, Space or a click picks, closes, and focus returns to the band. Escape closes without a pick, with focus back on the band. Tab closes and moves on.
- **Every pick dispatches, the current option included.** Re-picking is the retry path (`RETRY_WRITERS`). `failedText` becomes `… could not be coloured · pick a band's colour again to retry`.

**Legend:** `MixLegend` sits under the chart in place of the hint whenever the mix is non-empty (`AreaPanel` computes `mixColors(mix)`).

- It is a dim lead-in `MIX_LEGEND_LABEL = 'Image colours'` followed by one entry per layer: a swatch in its image colour (`cssRgb`), then the filter id.
- It is a `<ul>` labelled by the lead-in.
- It wraps at 400 px.

**Container:** `onPick={(filter, pick) => dispatch(mixChanged(mixAfterPick(mix ?? shown, filter, pick)))}`. The toggle branch goes.

- [x] No new unit test. The pick logic is `mixAfterPick` (Task 13), and there is no DOM environment. The restored `cssRgb.test.ts` comes back with its caller.
- [x] Grep `onToggle|aria-pressed|inMix` in `packages/explorer/src` → no hits.
- [x] Browser, headless GPU only, `http://[::1]:5181`, screenshots `t14-*.png` at 1728 and 400:
  - **Dropdown open** on F158 (in the mix) and on F213 (Off).
  - **Grey and coloured bands** beside the legend.
  - Pick Magenta for F106: the legend swatch turns magenta, the band stays in its plot colour, and the mosaic re-colours.
  - F213 → Auto adds it, giving a **4+ filter mosaic** with its legend.
  - Off on the last filter shows the hint.
- [x] Keyboard only: Tab to a band, Enter opens it with focus on the selected option, the arrows move, Enter picks and focus is back on the band, Escape closes and focus is back on the band, Tab out closes. The next Tab reaches the next band. At 400 px the menu stays on screen and every option target is at least 24 px tall.
- [x] Do the `ui-ux.md` critique pass per section. Fix major and blocking findings. Remove one thing.
- [x] Commit.

## Definition of Done

**Deliverables:**

- `IMAGING_FILTERS` in `utils/filters/filters.constants.ts`.
- `filterHitSpans`, `layoutFilterChart`, `bandPath`, `wavelengthToX` in `utils/filters/`.
- `chromaticColors`, `defaultMix`, `mixFor`, `mixAfterPick`, `mixColors`, `samePick`, `pickName`, `cssRgb` in `utils/color/` (Tasks 13–14; the interim `spreadRgb`, `selectedFromRgb`, `rgbAfterToggle` are gone).
- The colour slice holds `mix: MixLayer[] | null` with the action `mixChanged` and the selector `selectMix`. `Rgb`, `RgbOverride`, `channelChosen`, `resolveRgb`, `defaultRgb`, `selectResolvedRgb` and `selectOverride` are gone.
- `PlannedTile.layers` (`MosaicLayer`), and `composeLayers` in place of `composeChannels`. The three float-tiles prep commits are on the branch (`-x`).
- `coverageLabel` in `utils/selection/`. `toggleMember` replaces `toggleSkycell`.
- Types `ImagingFilter`, `FilterHitSpan`, `FilterChartGeometry`, `BandLayout`, `FilterColor`, `MixLayer`, `MixPick`, `MosaicLayer`, `DecodedLayer`, `PaletteEntry`.
- Components `FilterChart`, `FilterBand` and `FilterColourMenu`, used by `HoverCard` (display only) and `AreaPanel` (colour menu). `MixLegend` sits in `AreaPanel`.
- `ChannelPicker`, `CoverageLine`, `CHANNEL_LABELS` and `--color-channel-*` are gone.

**Observable behaviours (manual smoke):**

- Hovering a skycell shows the chart in the hover card, with its filters lit (in their own colour where the cell's mix uses them, grey otherwise) and the rest dim outlines. There are no check marks. Leaving the skycell shows the hint again.
- Selecting an area shows the chart in the panel, with the default F106/F129/F158 in the mix: those three bands wear their own colours, the other lit bands are grey, and the legend under the chart shows their image colours (blue, green, red).
- A filter on only some of the skycells reads `F146·4`.
- Clicking a lit band opens its colour menu (Auto, Off, six hues), with the current choice marked. Picking re-colours the mosaic and the legend; the band only turns coloured or grey. Enter and Space open it, the arrows move, and Escape closes it and returns focus to the band. Where trapezoids overlap, the nearer centre wins.
- Auto or a hue on an Off band adds it. Four or more filters give a mosaic of as many layers. Off on the last filter shows the hint and clears the mosaic.
- A mix picked in one area shows, in another, only the filters that area has, or the hint if it has none.
- F146 opens its menu from its own top row.
- Missing bands do not react.
- Hover and keyboard focus each show on the band itself. At 400 px the chart fits the panel and each target is at least 24 px.

**Amended by owner rulings during execution (2026-12-12):** bands wear muted per-filter colours (tokens `--color-filter-<id>`), but only when the filter is in the mix; other lit bands are grey. No check marks or mix chips on the bands, and the chart's `selected` became the list of filter ids in the mix (`cssRgb` was dropped then; Task 14 restores it for the menu swatches and legend). See the spec's Colour paragraph.

**Amended by owner rulings (2026-12-12, second set; Tasks 11–14):** a colour menu per band replaces the toggle, the store holds the mix, and the mosaic composes N layers on the CPU (interim). `cssRgb` returns for the legend and the menu swatches.

**Deferred (do not chase):**

- GPU mixing and float tiles (the float-tiles stream replaces `composeLayers`). Until then, with more than three filters over a large area the preview cache cycles and large mixes refetch previews.
- A free colour picker beyond the six-hue palette, and the colour menu in the hover card.
- Exposure and stretch controls (the parallel stream).
- The spectroscopic elements (G150, Prism).
- Real throughput curves.
- An undo stack.
- The hover card on phones (hidden by design).
