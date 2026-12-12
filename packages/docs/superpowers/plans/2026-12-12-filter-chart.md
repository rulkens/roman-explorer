# Filter chart Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: `superpowers:subagent-driven-development`, under [`sdd-execution.md`](../conventions/sdd-execution.md) (decided; no other method). Steps use checkbox syntax. Written per [`plan-style.md`](../conventions/plan-style.md): contract code yes, implementation code no.

**Goal:** One SVG chart of Roman's imaging filters on a wavelength axis. The hover card shows it read-only. The selection panel uses it to pick the colour mix: clicking a band adds that filter to the mix or takes it out. It replaces ChannelPicker and CoverageLine.

**Architecture:** `IMAGING_FILTERS` (the band-edge table) lives in `utils/filters/filters.constants.ts`, where `utils/color` can read it as well. Pure helpers lay the chart out (`layoutFilterChart`, `bandPath`, `wavelengthToX`) and hit-test it (`filterHitSpans`, nearest band centre). `chromaticColors` turns the selected filters into one colour per filter. `FilterChart` (+ `FilterBand`) is presentational and draws whatever its props say. The colour slice still holds the R/G/B override: a thin bridge in `AreaPanelContainer` (`selectedFromRgb`, `rgbAfterToggle`) maps between the override and the chart's selection. The float-tiles stream replaces that bridge when it changes the slice to hold a set of filters.

**Tech stack:** present only (React 19.2.5, TS 6.0.3, vitest 4.1.12, classnames 2.5.1). No new dependencies. There is no DOM test environment (no jsdom, no testing-library), so tests cover the pure helpers, and component behaviour is checked in the browser (Task 10).

**Spec:** [`../specs/2026-12-12-filter-chart-design.md`](../specs/2026-12-12-filter-chart-design.md) (amended for the toggle ruling; its "Ground preparation" section lists Tasks 1–3, each its own commit, first). The store migration belongs to the float-tiles stream.

## Global constraints

- This runs in its own worktree on `feat/filter-chart`. A parallel stream later adds exposure controls to `AreaPanel`, so edits to `AreaPanel.tsx`, its CSS and `AreaPanelContainer.tsx` stay minimal and local: swap the two children and their props, nothing else.
- **The store is not touched**: `colorSlice`, `channelChosen`, `RgbOverride` and the selectors stay as they are. The filter-set slice is the float-tiles stream's job.
- `type` aliases, never `interface`. No barrels. One symbol per file in `utils/` and `@types/`. No inline types. Colours are `Vec3` from `@roman-explorer/shared/@types/math/Vec3`, never a raw tuple. Constants go in `<thing>.constants.ts`. Comments follow the budget in [`comments.md`](../conventions/comments.md).
- Components: load `create-component` first. Props-only components import nothing from the store. `style` carries only `--*` custom properties. Classes are joined with `cx`. Use tokens only (no raw colour, size or gap). Follow [`ui-ux.md`](../conventions/ui-ux.md): read it before Task 6.
- Tests follow [`testing.md`](../conventions/testing.md): hand-computed expectations, no mirrors, no restated constants. Tests live in `packages/explorer/tests/<area>/<name>.test.ts`. Run all with `npm test` from the root, or one area with `npx vitest run packages/explorer/tests/<area>`.
- Filter ids sort lexically in wavelength order: Roman names each filter by its centre wavelength in hundredths of a µm (F062 ≈ 0.62 µm). `coverageByFilter` already sorts this way. Callers that need wavelength order sort the ids; nothing re-sorts by the table. Task 4 pins this with a test.
- Screenshots run headless with GPU Chromium, never headed: `npm run shot -- '<hash>' --url 'http://[::1]:5173' --out <file>`. Leave the dev server running.

## File map

```
packages/explorer/src/
  @types/filters/{ImagingFilter,FilterHitSpan,FilterChartGeometry,BandLayout}.ts     (new)
  @types/color/FilterColor.ts                                                         (new)
  utils/filters/{filters.constants,filterHitSpans,wavelengthToX,bandPath,layoutFilterChart}.ts   (new)
  utils/color/{chromaticColors,cssRgb,spreadRgb,selectedFromRgb,rgbAfterToggle}.ts    (new)
  utils/color/defaultRgb.ts                                                           (modify)
  utils/selection/coverageLabel.ts + utils/selection/selection.constants.ts           (new)
  utils/selection/click/toggleSkycell.ts → toggleMember.ts                            (rename)
  components/FilterChart/{FilterChart.tsx,FilterChart.module.css,FilterChart.constants.ts}
  components/FilterChart/FilterBand/{FilterBand.tsx,FilterBand.module.css}           (new)
  components/HoverCard/{HoverCard.tsx,HoverCard.module.css}                           (modify)
  components/AreaPanel/{AreaPanel.tsx,AreaPanel.constants.ts}                         (modify)
  components/AreaPanel/ChannelPicker/, components/AreaPanel/CoverageLine/            (delete)
  components/containers/AreaPanelContainer.tsx                                        (modify)
packages/shared/src/styles/tokens.css                                                 (modify: drop --color-channel-*)
packages/explorer/tests/
  filters/{filterHitSpans,imagingFilters}.test.ts                                     (new)
  color/{chromaticColors,cssRgb,rgbAfterToggle}.test.ts                               (new)
  selection/coverageLabel.test.ts                                                     (new)
  selection/toggleSkycell.test.ts → toggleMember.test.ts                              (rename)
```

## Review focus

- **Nearest-centre hit-testing where bands overlap** (F087/F106, F158/F184, F184/F213). A pointer inside two trapezoids must toggle the band whose centre is nearer, never the one drawn on top (Task 4 tests, Task 7 browser check).
- **F146 has a target of its own.** It must not take a column out of the narrow bands' nearest-centre spans: under pure nearest-centre, its span would be about 20 px, below the 24 px floor (Task 4, Task 7).
- **Colour is never the only signal.** Every selected band shows a check mark and has `aria-pressed="true"`. A missing band is an outline with no target (Task 7).
- **The interim bridge is lossy, and on purpose.** Three channels can hold at most three filters. Selecting a fourth spreads R/G/B over the four, so the middle one drops out. Removing the last filter does nothing. Both are visible in the chart, which always draws what the store holds (Task 8 tests, Task 9).
- **One toggle dispatches `channelChosen` three times.** `mosaicSaga` restarts on each one and the last one wins (its `take`/`cancel` loop). Check that the mosaic ends on the final mix and that no tile error appears (Task 9).
- **The chart's viewBox width is tied to the panel's CSS width.** `FILTER_CHART_GEOMETRY.width` must equal the area panel's content width (`--panel-width` − 2 × `--space-8` = 268), or the 24 px target proof no longer holds (Task 4).

---

### Task 1: Extract the partial-coverage label (prep, own commit)

**Files:** `packages/explorer/src/utils/selection/coverageLabel.ts` (create), `packages/explorer/src/utils/selection/selection.constants.ts` (create: `COVERAGE_COUNT_SEPARATOR = '·'`), `packages/explorer/src/components/AreaPanel/CoverageLine/CoverageLine.tsx` (modify: call it), `packages/explorer/tests/selection/coverageLabel.test.ts` (create).

**Signature:** `coverageLabel(filter: string, count: number, skycellCount: number): string`
**Behaviour:** `F146·4` when `count < skycellCount`. The bare id when the filter is on every skycell. This moves the logic out of `CoverageLine.tsx` lines 12–20 unchanged, doc comment included.

- [ ] Test `coverageLabel carries the count only for a filter on some skycells`: `('F146', 4, 9)` → `'F146·4'`; `('F146', 9, 9)` → `'F146'`; `('F146', 8, 9)` → `'F146·8'`. `<` and `<=` give different results at the boundary, so the boundary case stays.
- [ ] Make `CoverageLine` call it. No visible change.
- [ ] Commit.

### Task 2: Extract `spreadRgb` from `defaultRgb` (prep, own commit)

**Files:** `packages/explorer/src/utils/color/spreadRgb.ts` (create), `packages/explorer/src/utils/color/defaultRgb.ts` (modify).

**Signature:** `spreadRgb(filters: string[]): Rgb`. The input is sorted (wavelength order) and non-empty. The result is `{ r: last, g: filters[Math.floor(n / 2)], b: first }`, the fallback branch of `defaultRgb` (lines 9–13) moved as it is.

- [ ] Make `defaultRgb` call it for the fallback.
- [ ] No new test: `defaultRgb.test.ts` "spreads across the present filters otherwise" and "gives one filter to every channel" already cover it, and `rgbAfterToggle` (Task 8) covers it through the bridge.
- [ ] Commit.

### Task 3: Rename `toggleSkycell` → `toggleMember` (prep, own commit)

**Files:** `packages/explorer/src/utils/selection/click/toggleSkycell.ts` → `toggleMember.ts`, `packages/explorer/src/utils/selection/click/selectionAfterClick.ts` (modify: import), `packages/explorer/tests/selection/toggleSkycell.test.ts` → `toggleMember.test.ts`.

**Signature:** `toggleMember(list: string[], member: string): string[]`. The behaviour does not change. Rename the parameters and the doc comment so they say "member", not "name".

- [ ] `git mv` both files and rename every symbol. Grep `toggleSkycell` afterwards: no hits.
- [ ] Commit.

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

- [ ] Test (`imagingFilters.test.ts`) `filter ids sort lexically in band-centre order`: sort a copy by id, sort another by centre, assert the same id order. Code relies on this (Global constraints), and a filter whose name broke the rule would fail here.
- [ ] Test `every filter has minUm below maxUm and a unique id` (structural invariant).
- [ ] Test (`filterHitSpans.test.ts`) `the F087/F106 overlap splits at the midpoint of their centres`: F087's span ends and F106's begins at 0.964 µm (centres 0.8685 and 1.0595). Use `toBeCloseTo`.
- [ ] Test `a point inside two bands belongs to the nearer centre`: 0.95 µm lies in both F087 and F106 and falls in F087's span. 1.70 µm lies in both F158 and F184 and falls in F158's span, because the boundary is 1.70925.
- [ ] Test `the outer spans reach the chart edges`: the first `fromUm` is 0.45 and the last `toUm` is 2.35.
- [ ] Test `every narrow span is at least the minimum target at the chart width`: `(toUm − fromUm) / (maxUm − minUm) × FILTER_CHART_GEOMETRY.width ≥ minTargetPx`. Hand check: the narrowest is F106 at about 0.212 µm, which is about 29.9 px at 268. This is a property test against the geometry, so it fails if anyone shrinks the axis, the width or a band.
- [ ] Commit.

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

- [ ] Test `two filters are blue then red`: `['F106', 'F158']` → `[0,0,1]`, `[1,0,0]`.
- [ ] Test `three filters are blue, green, red`: the colours of the default mix, matching today's R/G/B mosaic.
- [ ] Test `five filters step through cyan and yellow`: hues 240/180/120/60/0 → `[0,0,1]`, `[0,1,1]`, `[0,1,0]`, `[1,1,0]`, `[1,0,0]`.
- [ ] Test `one filter is white; none is empty`.
- [ ] Test `cssRgb scales and rounds each channel`: `[1, 0.5, 0]` → `'rgb(255 128 0)'`.
- [ ] Commit.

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

- [ ] No unit test for `layoutFilterChart` or `bandPath`: the screenshot shows a wrong path at once, and a golden path string would be a change-detector. `wavelengthToX` is covered through the Task 4 property test's arithmetic, so it needs no test of its own either.
- [ ] Screenshot (Task 10 method) the hover card over a skycell at 1728, and look at it: labels don't overlap, F146 is behind, missing bands are dim.
- [ ] Commit.

### Task 7: Interactive bands: toggle, check mark, hover and focus

**Files:** `packages/explorer/src/components/FilterChart/FilterChart.tsx`, `FilterChart.module.css`, `FilterChart.constants.ts`, `packages/explorer/src/components/FilterChart/FilterBand/FilterBand.tsx`, `FilterBand.module.css` (modify).

**Behaviour:**

- **Targets.** With `onToggle`, each lit band gets an HTML `<button type="button" aria-pressed={selected}>` inside a `<foreignObject>` covering the band's `hit` box. Its accessible name is the visible label (`F158·4`). Using a native button gives Enter, Space and focus for free.
- **Hit boxes.** A narrow band's box is its `filterHitSpans` column, from the top of the label rows down to the baseline. F146's box is its span across the wide row. The boxes never overlap, so where trapezoids overlap the nearer centre wins without any z-order logic. Shapes are `pointer-events: none`. A missing band renders no button, so its column is inert.
- **Selected look.** The band fills with its colour (`--band-color: cssRgb(color)` as a custom property), and its label gains a leading check mark (`✓`, a constant). F146 selected is its dashed outline in its colour plus a translucent fill: `color-mix(in srgb, var(--band-color) 25%, transparent)`, or whatever amount the screenshot settles on. Weight never changes on selection.
- **Hover** (behind `@media (hover: hover)`) lightens the band's outline. **Focus** (`.root:has(.hit:focus-visible)`) draws `--focus-ring` around the band's shape, not around the invisible column. Both rules live in `FilterBand.module.css` and do not reach into other components.
- **Group.** With `onToggle` the `<svg>` has `role="group"` and `aria-label="Filters"`. DOM order is F146 first, then narrow bands by wavelength. The tab order follows it.
- **Clicking** calls `onToggle(filter)` and nothing else. The chart holds no state: what is selected comes back through `selected`.

- [ ] No unit test: no DOM environment exists, and the logic that can fail (the spans) is tested in Task 4. Check it in the browser in Task 10.
- [ ] Commit.

### Task 8: The interim bridge from the R/G/B override to the chart's selection

**review: yes**

**Files:** `packages/explorer/src/utils/color/selectedFromRgb.ts`, `packages/explorer/src/utils/color/rgbAfterToggle.ts`, `packages/explorer/tests/color/rgbAfterToggle.test.ts` (create).

**Contract:**

```ts
selectedFromRgb(rgb: Rgb): string[]                       // the distinct channel filters, sorted (wavelength order)
rgbAfterToggle(rgb: Rgb, filter: string): Rgb | null      // spreadRgb(sorted(toggleMember(selectedFromRgb(rgb), filter))); null when that empties the set
```

The module headers say what these do: they map the three-channel override onto a set of filters, and they last only until the colour slice holds that set (the slice change is the float-tiles stream's job). No date and no plan name in the comments.

- [ ] Test `adding a filter to the default mix spreads R/G/B over all four`: `{r:F158, g:F129, b:F106}` + `F213` → `{r:'F213', g:'F158', b:'F106'}`. F129 drops out; this is the known loss.
- [ ] Test `removing the middle filter leaves two`: `{r:F158, g:F129, b:F106}` − `F129` → `{r:'F158', g:'F158', b:'F106'}`.
- [ ] Test `removing the only filter returns null`: `{r:F106, g:F106, b:F106}` − `F106` → `null`.
- [ ] Test `adding to a one-filter mix gives two filters`: `{r:F106, g:F106, b:F106}` + `F062` → `{r:'F106', g:'F106', b:'F062'}`.
- [ ] No separate test for `selectedFromRgb`: the four cases above exercise it, including deduplication.
- [ ] Commit.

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

- [ ] Grep afterwards for `ChannelPicker`, `CoverageLine`, `CHANNEL_LABELS`, `CHANNELS`, `color-channel` and `onChannel` across `packages/` (excluding `dist/`): no hits.
- [ ] In the browser: the default selection shows F106 blue, F129 green and F158 red, matching the mosaic's colours. Toggling F213 on re-colours the mosaic and the chart (F213 red, F158 green, F106 blue). The mosaic settles once, without tile errors.
- [ ] No new test: Task 8 covers the bridge, and the wiring is plumbing.
- [ ] Commit.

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

- [ ] Keyboard only: Tab reaches each lit band in order and the focus ring is visible on the shape. Enter and Space toggle. Escape still clears the selection as before. Missing bands are skipped.
- [ ] At 400 px nothing overflows sideways. Every band's target is at least 24 px wide (check with the dash or devtools element boxes).
- [ ] Do one pass of the `ui-ux.md` critique per section. Fix major and blocking findings. Remove one thing.
- [ ] Report: the person-and-job line from the spec, the screenshots, and one line per self-check item.

## Definition of Done

**Deliverables:**

- `IMAGING_FILTERS` in `utils/filters/filters.constants.ts`.
- `filterHitSpans`, `layoutFilterChart`, `bandPath`, `wavelengthToX` in `utils/filters/`.
- `chromaticColors`, `spreadRgb`, `selectedFromRgb`, `rgbAfterToggle` in `utils/color/`.
- `coverageLabel` in `utils/selection/`. `toggleMember` replaces `toggleSkycell`.
- Types `ImagingFilter`, `FilterHitSpan`, `FilterChartGeometry`, `BandLayout`, `FilterColor`.
- Components `FilterChart` and `FilterBand`, used by `HoverCard` (display only) and `AreaPanel` (toggle).
- `ChannelPicker`, `CoverageLine`, `CHANNEL_LABELS` and `--color-channel-*` are gone.

**Observable behaviours (manual smoke):**

- Hovering a skycell shows the chart in the hover card, with its filters lit (in their own colour where the cell's mix uses them, grey otherwise) and the rest dim outlines. There are no check marks. Leaving the skycell shows the hint again.
- Selecting an area shows the chart in the panel, with the default F106/F129/F158 in the mix: those three bands wear their own colours, the other lit bands are grey, and their buttons carry `aria-pressed`.
- A filter on only some of the skycells reads `F146·4`.
- Clicking a lit band toggles it: the band turns coloured or grey, and the mosaic re-colours. Enter and Space do the same. Where trapezoids overlap, the nearer centre wins.
- F146 toggles from its own top row.
- Missing bands do not react.
- Hover and keyboard focus each show on the band itself. At 400 px the chart fits the panel and each target is at least 24 px.

**Amended by owner rulings during execution (2026-12-12):** bands wear muted per-filter colours (tokens `--color-filter-<id>`), but only when the filter is in the mix; other lit bands are grey. No check marks or mix chips, so `cssRgb` is dropped and the chart's `selected` is the list of filter ids in the mix. See the spec's Colour paragraph.

**Deferred (do not chase):**

- The colour slice holding a filter set, and mixes larger than three filters reaching the mosaic (the float-tiles stream).
- GPU hue mixing.
- Exposure and stretch controls (the parallel stream).
- The spectroscopic elements (G150, Prism).
- Real throughput curves.
- An undo stack.
- The hover card on phones (hidden by design).
