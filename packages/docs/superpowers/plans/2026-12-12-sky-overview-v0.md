# Sky overview v0 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: `superpowers:subagent-driven-development`, under [`sdd-execution.md`](../conventions/sdd-execution.md) (decided; no other method). Steps use checkbox syntax. Written per [`plan-style.md`](../conventions/plan-style.md): contract code yes, implementation code no.

**Goal:** A full-bleed Aladin Lite sky with every Roman L3 skycell outlined by filter count; drag a box or click to select; an area panel with filter coverage and a quick-colour mosaic laid on the sky; name search.

**Architecture:** `packages/data` turns the crawl into `skycells.json`. The explorer loads it once into a resource holder (49k skycells stay out of the store). The store holds Intent only (selection, R/G/B override, opacity, search status); selectors and resolvers derive; sagas drive the sky adapter and fetch previews. Aladin Lite sits behind one adapter (`SkyAdapter`) so nothing else touches it.

**Tech Stack:** Vite 8.3.5, React 19.2.5, TS 6.0.3 (present). Added by tasks, exact pins from skymap: `vitest` 4.1.12 and `tsx` 4.23.15 (Task 1); `@reduxjs/toolkit` 2.12.0, `react-redux` 9.3.0, `redux-saga` 1.5.0 (Task 2); `aladin-lite` 3.9.5 (Task 3).

**Spec:** [`../specs/2026-12-12-sky-overview-v0-design.md`](../specs/2026-12-12-sky-overview-v0-design.md). Rulings are not reopened here. Ground preparation: the spec has no such section; the repo is a skeleton with nothing to refactor first (flagged to the controller, not silently skipped).

## Global Constraints

- `type` aliases, never `interface`; no barrels (deep relative imports); one symbol per file in `utils/` and `@types/`; comment budget per [`comments.md`](../conventions/comments.md).
- Components: load `create-component` first; store wiring only in `components/containers/<Name>Container.tsx`; look per `frontend-design` and [`ui-ux.md`](../conventions/ui-ux.md). Tests per [`testing.md`](../conventions/testing.md): only what can fail on a real bug.
- Node >= 24; dependencies pinned exactly (no `^`). Tests live in `packages/<pkg>/tests/<area>/<name>.test.ts`; root `npm test` runs `vitest run`.
- State per [`intent.md`](../conventions/intent.md): Intent in the store, derived in selectors/resolvers, effects in sagas, Aladin and caches as imperative resources. The live view (centre, zoom) is never dispatched.
- Preview URL: `https://stpubdata.s3.us-east-1.amazonaws.com/roman/public/<program>/L3/<fileSetName>_preview.png` (1080x1080 RGBA, CORS `*`).
- Aladin Lite terms of use: leave its logo and link intact. LGPL-3.0: consumed unmodified from npm.
- Mosaic cap: 64 skycells. Outline colour = number of filters (1-8), dim to bright.
- `skycells.json` and `packages/explorer/public/data/` are gitignored, never committed.

## Aladin Lite 3.9.5 groundwork (probed in a scratch dir, repo untouched)

| Capability | Result | Call surface |
| --- | --- | --- |
| ESM in a bundler | Confirmed. ESM only (`import A from 'aladin-lite'`, default export); the wasm core is inlined in `dist/aladin.js` (2.6 MB). `exports.require` points at a file the package does not ship. **No `.d.ts` shipped**, so Task 3 writes a module declaration for the surface used. | `await A.init; A.aladin(el, opts)` |
| Polygon overlays, per-shape colour | Confirmed. | `A.graphicOverlay({color, lineWidth, name})`, `A.polygon([[ra,dec],...], {color, hoverColor, lineWidth})`, `overlay.addFootprints(shapes)`, `aladin.addOverlay(overlay)`, `overlay.removeAll()`, `overlay.hide()` |
| Hover/click on shapes | Confirmed in source: `footprintHovered`, `footprintClicked`, `objectHoveredStop`, `objectClicked(null, ...)` for a click on empty sky. One callback per event name. Not confirmed: the callback receives the shape we created (Task 3 verifies; fallback inside). | `aladin.on(name, (shape, {x, y}) => ...)` |
| Rectangle selection | Confirmed but **returns screen pixels**, not a sky box: `{x, y, w, h, contains(v), bbox()}`. We convert the rect edges to sky with `pix2world` (returns `[ra, dec]`, throws or returns nothing outside the projection) and store a sky polygon. | `aladin.select('rect', cb)`, `aladin.pix2world(x, y)` |
| Image overlay by WCS | Confirmed for a URL plus a `wcs` header (TAN keywords, `NAXIS1/2`, `CD`, `CRVAL`, `CRPIX`); the doc example is JPEG, PNG not shown. Opacity via `ImageOptions.opacity` and `image.setOpacity`. Blob URL acceptance is unverified (Task 6 probes; fallback inside). | `A.image(url, {name, imgFormat, wcs, opacity})`, `aladin.setOverlayImageLayer(img, layerName)`, `aladin.removeImageLayer(layerName)` |
| Goto by name | Confirmed (Sesame via CDS). | `aladin.gotoObject(name, {success, error})` |
| Backdrop | `CDS/P/DSS2/color` and `CDS/P/2MASS/color` are present in the bundle. Default: DSS colour. | option `survey` |
| Chrome | Options present: `showZoomControl`, `showLayersControl`, `showFullscreenControl`, `showSettingsControl`, `showShareControl`, `showContextMenu`, `showFrame`, `showStatusBar`, `showCooGridControl`, `showProjectionControl`, `showSimbadPointerControl`. We hide what our panels replace. | `A.aladin(el, {...})` |

## File map

```
packages/data/src/            @types/skycells/{Skycell,SkycellFilter,InventoryRow}.ts
                              utils/{parseSRegion,parseFileSetName,groupSkycells}.ts   buildIndex.ts
packages/explorer/src/
  @types/{skycells,sky,selection,color,mosaic,store}/   contract types, one per file
  store/{index,sky,selection,color,mosaic,search}/<name>Slice.ts   store.ts  hooks.ts
  sagas/{rootSaga,loadIndexSaga,skyEventsSaga,drawOutlinesSaga,mosaicSaga,searchSaga}.ts
  resources/{skycellIndex,previewCache}.ts   resources/skyAdapter/createSkyAdapter.ts
  utils/{skycells,selection,mosaic}/<fn>.ts
  components/{SkyView,FilterCountLegend,HoverCard,IndexNotice,AreaPanel,SearchBox,shared}/   components/containers/
packages/*/tests/<area>/<name>.test.ts
```

## Review Focus

- A skycell whose corners straddle RA 0/360: Aladin may draw its outline across the whole sky (Task 3 probe; `splitAtSeam` if it does).
- A box over empty sky selects zero skycells: panel shows an empty state, nothing throws (Task 4 test, Task 5 state).
- A skycell lacking one of the chosen R/G/B filters: that channel is black, the tile still shows (Task 6 test).
- A preview that 404s or a slow network: tile skipped and counted, progress shown, a new selection cancels in-flight work (Task 6).
- `skycells.json` not built yet (gitignored): the app shows how to build it instead of a blank sky (Task 2 test, Task 3 notice).

---

### Task 1: Index builder (`inventory.jsonl` to `skycells.json`)

**review: yes**

**Files:** `package.json` (modify: devDeps `vitest`, `tsx`; scripts `test`, `build-index`), `.gitignore` (modify: `packages/explorer/public/data/`), `vitest.config.ts` (create, root; include `packages/*/tests/**/*.test.ts`), `packages/data/package.json` (modify: script `build-index`; `tsconfig.json` extending base, `typecheck` script), `packages/data/src/@types/skycells/{Skycell,SkycellFilter,InventoryRow}.ts`, `packages/data/src/utils/{parseSRegion,parseFileSetName,groupSkycells}.ts`, `packages/data/src/buildIndex.ts` (create), `packages/data/tests/skycells/{parseSRegion,parseFileSetName,groupSkycells}.test.ts` (create).

**Interfaces (Produces):** `Skycell` exactly as the spec (`name`, `corners: [number, number][]`, `programs: {id: number; title: string}[]`, `filters: SkycellFilter[]`), with `SkycellFilter = {filter: string; fileSetName: string; program: number; exposureTime: number}`. `InventoryRow` is the jsonl row (keys listed in the spec task brief: `fileSetName`, `program`, `program_title`, `productLevel`, `optical_element`, `exposure_time`, `s_region`, ...).

```ts
parseSRegion(sRegion: string): [number, number][] | null     // null when not POLYGON; corners rounded to 6 decimals
parseFileSetName(fileSetName: string): { skycell: string; filter: string }  // 4th "_" field; last field uppercased
groupSkycells(rows: InventoryRow[]): Skycell[]               // L3 only (productLevel === '3, 4'); sorted by name
```

`buildIndex.ts`: stream `packages/data/mast/inventory.jsonl` line by line, `groupSkycells`, write `packages/explorer/public/data/skycells.json` as a bare `Skycell[]`, print skycell count, filter-pair count, file size, rows skipped (unparsable region). Rounding to 6 decimals (0.004 arcsec) keeps the file near 20 MB instead of 30+. Thin I/O wrapper, untested.

**Behaviour:** per (skycell, filter) keep the row with the largest `exposure_time`; `filters` sorted by filter name (F062 < ... < F213); `programs` distinct by id; `corners` from the first row of the skycell.

- [ ] Install vitest and tsx at the pinned versions; add `vitest.config.ts`, root `test` script, gitignore line.
- [ ] Test `parseSRegion parses the double-space MAST polygon`: input `'POLYGON ICRS  81.121076164 -69.850979606 81.126014026 -69.774667517 80.905222140 -69.772811437 80.899491558 -69.849116012'` gives `[[81.121076,-69.85098],[81.126014,-69.774668],[80.905222,-69.772811],[80.899492,-69.849116]]`.
- [ ] Test `parseSRegion returns null for a region that is not a polygon` (`'CIRCLE ICRS 81 -69 0.1'`).
- [ ] Test `parseFileSetName splits skycell and filter`: `'r01020_p_v04003001005001_142p27x59y40_f158'` gives `{skycell: '142p27x59y40', filter: 'F158'}`.
- [ ] Test `groupSkycells keeps the longest exposure when visits share a skycell and filter`: two rows, exposures 100 and 300; the result has one `F158` entry with the 300 row's `fileSetName` and `exposureTime: 300`.
- [ ] Test `groupSkycells lists each filter once, sorted by name`: rows F158, F106, F158 give filters `['F106','F158']`.
- [ ] Test `groupSkycells ignores rows that are not L3 coadds`: `productLevel: '1, 2'` yields `[]`.
- [ ] Test `groupSkycells collects distinct programs`: two programs on one skycell give two `programs` entries, a repeat gives none.
- [ ] Implement; run `npm test` and `npm run build-index`; report the printed counts (the 2026-12-12 crawl had 48,893 skycells and 110,685 skycell-filter pairs; the spec assumed 10-20k, so Task 3 measures drawing cost).
- [ ] Commit.

### Task 2: Explorer store, resource holder and index-loading saga

**review: yes**

**Files:** `packages/explorer/package.json` (modify: RTK, react-redux, redux-saga, dependency `@roman-explorer/data` for the `Skycell` type), `packages/explorer/src/@types/skycells/SkycellIndex.ts`, `@types/store/{RootState,AppDispatch}.ts`, `store/index/indexSlice.ts`, `store/store.ts`, `store/hooks.ts` (`useAppDispatch`, `useAppSelector`), `sagas/{rootSaga,loadIndexSaga}.ts`, `resources/skycellIndex.ts`, `src/main.tsx` (modify: Provider, run saga, dispatch `indexRequested`), `packages/explorer/tests/sagas/loadIndexSaga.test.ts`.

**Interfaces (Produces):**

```ts
type SkycellIndex = { list: Skycell[]; byName: Map<string, Skycell> }   // Resource, never in the store
getSkycellIndex(): SkycellIndex | null;  setSkycellIndex(index: SkycellIndex): void   // resources/skycellIndex.ts

type IndexState = { status: 'idle' | 'loading' | 'ready' | 'error'; generation: number; error: string | null }
indexRequested(): Action;  indexLoaded(p: { count: number }): Action;  indexFailed(p: { message: string }): Action
useSkycellIndex(): SkycellIndex | null   // reads generation from the store, returns the holder's index (descriptor pattern, intent.md)
```

`loadIndexSaga`: on `indexRequested`, `fetch('/data/skycells.json')`, build `SkycellIndex`, `setSkycellIndex`, `put(indexLoaded({count}))` (reducer bumps `generation`). A non-OK response or throw puts `indexFailed` with a message that names `npm run build-index`.

- [ ] Test `loadIndexSaga stores the index and reports its count` using `runSaga` with a stubbed `fetch` returning two skycells: dispatched actions equal `[indexLoaded({count: 2})]` and `getSkycellIndex()?.byName.get('a')` is the first skycell.
- [ ] Test `loadIndexSaga reports a missing file as indexFailed`: stub `fetch` resolving `{ok: false, status: 404}`: dispatched action is `indexFailed` whose message contains `build-index`.
- [ ] Implement store (default middleware; no `Set`s or handles in state) and wire `main.tsx`. `npm run typecheck`, `npm test`.
- [ ] Commit.

### Task 3: Full-bleed sky, outlines by filter count, legend, hover card

**review: yes**. Load `create-component` first; look per `frontend-design` and `ui-ux.md`.

**Files:** `packages/explorer/package.json` (modify: `aladin-lite` 3.9.5), `src/@types/aladin/aladin-lite.d.ts` (create: module declaration for exactly the calls in the groundwork table), `src/@types/sky/{SkyEvent,SkyAdapter}.ts`, `src/resources/skyAdapter/createSkyAdapter.ts`, `src/resources/skyAdapter/skyAdapterHolder.ts` (`getSkyAdapter`/`setSkyAdapter`), `src/store/sky/skySlice.ts`, `src/sagas/{skyEventsSaga,drawOutlinesSaga}.ts` (+ `rootSaga.ts` modify), `src/utils/skycells/filterCountColor.ts`, `src/components/shared/floating.module.css`, `src/components/SkyView/SkyView.{tsx,module.css}`, `FilterCountLegend/`, `HoverCard/`, `IndexNotice/`, `containers/{SkyViewContainer,HoverCardContainer,IndexNoticeContainer}.tsx`, `src/App.tsx` (modify: layer the panels over the sky), `tests/skycells/filterCountColor.test.ts`.

**Interfaces (Produces):**

```ts
type SkyEvent =
  | { kind: 'hover'; skycell: string | null }
  | { kind: 'click'; skycell: string | null }          // null = click on empty sky
  | { kind: 'area'; polygon: SkyPolygon };             // Task 4

type SkyAdapter = {
  drawOutlines(skycells: Skycell[], colorOf: (s: Skycell) => string): void;  // 8 overlays, one per filter count
  setHighlight(skycells: Skycell[]): void;                                    // selected outlines, one extra overlay
  subscribe(listener: (e: SkyEvent) => void): () => void;
  beginAreaSelect(): void;                                                    // aladin.select('rect', ...) then pix2world on sampled edges
  showMosaic(tiles: MosaicTile[], opacity: number): void;                     // Task 6
  setMosaicOpacity(opacity: number): void;                                    // Task 6
  clearMosaic(): void;                                                        // Task 6
  gotoName(name: string): Promise<void>;                                      // rejects when Sesame cannot resolve
}
createSkyAdapter(host: HTMLElement): Promise<SkyAdapter>
filterCountColor(count: number): string                                       // 1..8 -> hex, dim to bright
type SkyState = { ready: boolean; hovered: string | null }  // skyReady(), hoverChanged(name | null)
```

**Adapter decisions:** `A.aladin` with `survey: 'CDS/P/DSS2/color'`, `projection: 'AIT'`, `fov: 360`, and the `show*Control` options off except the logo (kept). Outline shapes keep a `Map<shape, name>`; `footprintHovered`/`footprintClicked`/`objectHoveredStop`/`objectClicked(null)` map to `SkyEvent`. The hover card sits at a fixed position (no per-frame mouse coordinates in React). `skyEventsSaga` bridges `subscribe` through an `eventChannel` and puts `hoverChanged` (click and area are handled in Task 4). `drawOutlinesSaga` runs once both `skyReady` and `indexLoaded` have happened.

**Colour ramp:** 8 steps, dim (`#3b4a6b`-ish) to bright (`#ffd166`-ish); the implementer tunes both ends on the DSS backdrop and on 2MASS (swap the `survey` option once to check), legible on both.

- [ ] Install `aladin-lite`; write the declaration file; typecheck.
- [ ] Test `filterCountColor gets brighter with every extra filter`: relative luminance of `filterCountColor(1..8)` is strictly increasing, all 8 values distinct.
- [ ] Probe (not committed): in `createSkyAdapter`, confirm the `footprintHovered` argument is the polygon we created. If not, fall back to `aladin.on('mouseMove')` plus a point lookup through Task 4's `selectSkycellsInPolygon` (a 3-vertex polygon of radius 1e-6 degrees around the pointer).
- [ ] Probe: draw all skycells and move the view at fov 360, 60 and 5. If drawing 49k polygons is not smooth below fov 20 degrees, apply the spec's fallback: draw skycell centres (`A.catalog` of sources) while fov > 20 and polygons below. Record the measurement in the dispatch reply.
- [ ] Probe: from the real index, list skycells with RA span > 180 (corners on both sides of 0/360) and look at one on screen. If the outline smears across the sky, add `utils/skycells/splitAtSeam.ts` (`splitAtSeam(corners: [number, number][]): [number, number][][]`, test: corners `[359.99,0],[0.01,0],[0.01,0.1],[359.99,0.1]` give two polygons, none with an RA span > 180), and draw the pieces.
- [ ] Implement adapter, slice, sagas, components (`IndexNotice` states: loading, error with the `build-index` hint, hidden when ready). Panels float over the sky; the legend is bottom-left, the hover card top-left under the future search box.
- [ ] Commit.

### Task 4: Box select, click select, selection in the store, selector

**review: yes**. Load `create-component` first only if a component file is touched (none expected).

**Files:** `src/@types/sky/SkyPolygon.ts`, `src/@types/selection/Selection.ts`, `src/store/selection/selectionSlice.ts`, `src/utils/selection/{selectSkycellsInPolygon,resolveSelection}.ts`, `src/sagas/{skyEventsSaga,drawOutlinesSaga}.ts` (modify: route click/area, highlight), `src/resources/skyAdapter/createSkyAdapter.ts` (modify: `beginAreaSelect`), `src/App.tsx` (modify: a box-select toggle control and Esc clears), `src/components/SelectToolButton/` + container, `tests/selection/{selectSkycellsInPolygon,resolveSelection}.test.ts`.

**Interfaces:**

```ts
type SkyPolygon = [number, number][]                   // [ra, dec] ICRS degrees, >= 3 vertices, any RA convention
type Selection =
  | { kind: 'none' }
  | { kind: 'skycell'; name: string }
  | { kind: 'area'; polygon: SkyPolygon }
selectionChanged(s: Selection): Action;  selectionCleared(): Action               // single write path
selectSkycellsInPolygon(skycells: Skycell[], polygon: SkyPolygon): Skycell[]
resolveSelection(selection: Selection, index: SkycellIndex | null): Skycell[]     // [] for none, unknown name, no index
```

**Algorithm (the one thing the signature does not determine):** project in a local tangent plane so RA wrap and high declination vanish. Centre = normalised mean of the polygon's unit vectors; gnomonic (xi, eta) about it for polygon and skycell corners; a vertex more than 80 degrees from the centre excludes that skycell, and a polygon with such a vertex returns `[]` (too large, the panel says so). Reject with bounding boxes first. A skycell is selected when any of its vertices lies in the polygon, any polygon vertex lies in the skycell, or any edges cross (works for non-convex sampled boxes). Aladin's rect is turned into a polygon by sampling 4 points per edge through `pix2world`; if any corner is off the projection the adapter ignores the drag and the select tool stays armed.

**Click rule:** `click` with a skycell name puts `selectionChanged({kind:'skycell', name})`; click on empty sky does nothing (selection persists; `Esc` or the panel close button dispatches `selectionCleared`). Box drag puts `kind: 'area'`; the select tool disarms after one drag.

- [ ] Test `selects skycells whose outline overlaps the polygon`: polygon RA 10..11, Dec 0..1 selects the 0.1-degree skycell centred (10.5, 0.5), not the one at (12, 0.5).
- [ ] Test `selects a skycell when the polygon sits wholly inside it`: polygon 0.01-degree square inside a 0.1-degree skycell selects it (no polygon-vertex-in-skycell shortcut missing).
- [ ] Test `selects a skycell crossed by a thin polygon with no vertex inside it`: polygon RA 9..13, Dec 0.49..0.51 against the skycell at (10.5, 0.5) selects it.
- [ ] Test `handles a polygon straddling RA 0/360`: polygon RA 359.9..0.1 (vertices at 359.9 and 0.1), Dec -0.1..0.1 selects skycells centred (359.95, 0) and (0.05, 0) and not (180, 0).
- [ ] Test `selects the real skycell at Dec -70`: the example `s_region` corners from Task 1 against a polygon wholly inside it select it; a polygon at RA 81.30..81.40 same Dec band does not.
- [ ] Test `selects skycells inside a polygon around the pole`: polygon vertices (0,-89.8), (90,-89.8), (180,-89.8), (270,-89.8) selects the skycell at (45,-89.95) and not (45,-89).
- [ ] Test `returns nothing for a polygon wider than 80 degrees from its centre`: equilateral triangle at RA 0, 120, 240 on the equator gives `[]`.
- [ ] Test `resolveSelection resolves a name, and gives [] for an unknown name or no index`.
- [ ] Implement; draw the selected outlines through `setHighlight` in the saga; commit.

### Task 5: Area panel (coverage line and R/G/B pickers)

**review: yes**. Load `create-component` first; `frontend-design` and `ui-ux.md` for the look. Design-brief states: empty (0 skycells: "No Roman skycells here"), one skycell, many, too-large polygon, mosaic capped (Task 6 fills the mosaic line).

**Files:** `src/@types/color/{Rgb,RgbOverride}.ts`, `src/store/color/colorSlice.ts`, `src/utils/selection/{coverageByFilter,typicalExposure,formatExposure,defaultRgb,resolveRgb}.ts`, `src/components/AreaPanel/AreaPanel.{tsx,module.css}`, `AreaPanel/{CoverageLine,ChannelPicker,OpacitySlider}/`, `containers/AreaPanelContainer.tsx`, `src/App.tsx` (modify), `tests/selection/{coverageByFilter,typicalExposure,formatExposure,defaultRgb,resolveRgb}.test.ts`.

**Interfaces:**

```ts
type Rgb = { r: string; g: string; b: string }                // filter ids
type RgbOverride = Partial<Rgb>
channelChosen(p: { channel: 'r' | 'g' | 'b'; filter: string }): Action;  opacityChanged(opacity: number): Action  // default opacity 0.8
type FilterCoverage = { filter: string; count: number }
coverageByFilter(skycells: Skycell[]): FilterCoverage[]       // filters present only, sorted by name
typicalExposure(skycells: Skycell[]): number                  // median exposureTime over every filter entry, seconds
formatExposure(seconds: number): string
defaultRgb(coverage: FilterCoverage[]): Rgb
resolveRgb(coverage: FilterCoverage[], override: RgbOverride): Rgb
```

**Rules:** `defaultRgb`: if F158, F129 and F106 are all present use `{r: F158, g: F129, b: F106}`; otherwise spread: sort the present filters, `b` = first, `r` = last, `g` = index `floor(n / 2)`. `resolveRgb`: per channel, the override when that filter is present in the area, else the default. The panel shows `<filter>·<count>` per filter only when `count < skycell count` (`F146·4`), the programs (ids), `formatExposure(typicalExposure) + '/filter'`, the three `<select>`s (options = filters present), opacity, a close button (`selectionCleared`). `formatExposure`: round first; a rounded value < 1000 is whole seconds (`'66 s'`), else kilo-seconds with one decimal (`'1.6 ks'`).

- [ ] Test `coverageByFilter counts how many skycells carry each filter`: A{F106,F158}, B{F158}, C{F158,F213} give `[{F106,1},{F158,3},{F213,1}]`.
- [ ] Test `typicalExposure is the median over every filter entry`: entries 100, 300, 200, 1000 give 250.
- [ ] Tests `formatExposure writes seconds under 1000 as whole seconds` (66.41 gives `'66 s'`), `... writes longer exposures as ks with one decimal` (1600 gives `'1.6 ks'`), `... rolls 999.6 up to ks` (gives `'1.0 ks'`).
- [ ] Test `defaultRgb prefers F158/F129/F106 when all three are present`.
- [ ] Test `defaultRgb spreads across the present filters otherwise`: F062, F106, F158, F213 give `{r:'F213', g:'F158', b:'F062'}`.
- [ ] Test `defaultRgb gives one filter to every channel when only one is present`.
- [ ] Test `resolveRgb keeps an override present in the area and falls back for one that is not`: coverage F106, F129, F158; override `{r:'F213', g:'F106'}` gives `{r:'F158', g:'F106', b:'F106'}`.
- [ ] Implement components (panel appears only when the selection is not `none`) and container; screenshot the states at 1728 and 400 wide and look at them.
- [ ] Commit.

### Task 6: Quick-colour mosaic on the sky

**review: yes**. Load `create-component` first for the panel's mosaic status line (an addition to `AreaPanel`).

**Files:** `src/@types/mosaic/{MosaicTile,MosaicPlan,RgbaImage}.ts`, `src/store/mosaic/mosaicSlice.ts`, `src/utils/mosaic/{previewUrl,planMosaic,skycellWcs,composeChannels}.ts`, `src/resources/previewCache.ts`, `src/sagas/mosaicSaga.ts` (+ `rootSaga.ts`), `src/resources/skyAdapter/createSkyAdapter.ts` (modify: `showMosaic`, `setMosaicOpacity`, `clearMosaic`), `src/components/AreaPanel/MosaicStatus/` (+ container wiring), `tests/mosaic/{previewUrl,planMosaic,skycellWcs,composeChannels}.test.ts`.

**Interfaces:**

```ts
type RgbaImage = { width: number; height: number; data: Uint8ClampedArray }
type MosaicTile = { name: string; wcs: WcsHeader; image: Blob }   // WcsHeader = the TAN keyword object Aladin's A.image takes
type MosaicPlan =
  | { status: 'capped'; count: number }
  | { status: 'ok'; tiles: { name: string; corners: [number, number][]; urls: [string | null, string | null, string | null] }[] }
type MosaicState = { status: 'idle' | 'capped' | 'loading' | 'ready'; done: number; total: number; failed: number }
previewUrl(program: number, fileSetName: string): string
planMosaic(skycells: Skycell[], rgb: Rgb, cap?: number): MosaicPlan              // cap defaults to 64
skycellWcs(corners: [number, number][], sizePx: number): WcsHeader
composeChannels(r: RgbaImage | null, g: RgbaImage | null, b: RgbaImage | null): RgbaImage
mosaicProgress(p: { done: number; total: number; failed: number }): Action;  mosaicCleared(): Action;  mosaicReady(): Action
```

**Rules:** `planMosaic` returns `capped` when `skycells.length > cap` (no mosaic; the panel says "select 64 skycells or fewer for a colour mosaic, N selected"); a channel whose filter the skycell lacks gets `null`. `composeChannels` reads each preview's red channel as its grey value (previews are a single stretched filter); alpha is the maximum of the supplied alphas. `skycellWcs` builds a TAN header centred on the skycell with `NAXIS1 = NAXIS2 = sizePx`, mapping image corners to the `s_region` corners through a constant `PREVIEW_CORNER_ORDER`, settled by the first probe below. Tile size: `sizePx` 540 (previews are decoded at half size with `createImageBitmap(blob, {resizeWidth: 540})`; 64 full-size tiles would be ~300 MB of textures; my call, the spec is silent).

**Saga:** `takeLatest` over `[selectionChanged, selectionCleared, channelChosen, indexLoaded]` (one exported constant, the writer actions): resolve selection, `resolveRgb`, `planMosaic`; fetch previews 6 at a time through `previewCache` (abortable, cancelled when a new selection arrives), compose each tile on a canvas, `adapter.showMosaic(tiles, opacity)`; failed fetches count in `failed` and the tile is skipped. `opacityChanged` calls `setMosaicOpacity` and does not refetch. Cleared or capped selections call `clearMosaic`.

- [ ] Probe (not committed): lay one real preview on the sky with a candidate corner order and compare against the DSS backdrop at the same place; settle `PREVIEW_CORNER_ORDER` and confirm Aladin accepts a blob URL for a PNG with a `wcs` option. If blob URLs fail, pass a data URL. If Aladin cannot lay the image at all, use the spec's fallback: render the composed mosaic in the panel and skip the sky overlay. If 64 image layers are unusable, merge the tiles into one canvas in a single TAN WCS centred on the selection.
- [ ] Test `previewUrl builds the MAST preview URL`: `previewUrl(1020, 'r01020_p_v04003001005001_142p27x59y40_f158')` equals `'https://stpubdata.s3.us-east-1.amazonaws.com/roman/public/1020/L3/r01020_p_v04003001005001_142p27x59y40_f158_preview.png'`.
- [ ] Test `planMosaic reports capped above 64 skycells`: 65 skycells give `{status:'capped', count:65}`; 64 give `status: 'ok'`.
- [ ] Test `planMosaic gives null for a channel the skycell lacks` and `planMosaic uses the fileSetName and program of the filter's entry`.
- [ ] Test `skycellWcs maps each image corner to its skycell corner`: for the example `s_region` corners, push the four pixel corners of the 540 px image through a test-local TAN inverse (written independently of the implementation); each lands within 1e-6 degrees of the matching corner.
- [ ] Test `composeChannels takes red from the R preview, green from the G, blue from the B`: three 2x2 images with red values `[10,20,30,40]`, `[50,60,70,80]`, `[90,100,110,120]`, all opaque; first output pixel `[10,50,90,255]`, last `[40,80,120,255]`.
- [ ] Test `composeChannels leaves a missing channel black`: `g = null` gives green 0 everywhere.
- [ ] Test `composeChannels is transparent where every preview is transparent`: alpha 0 in all three gives alpha 0.
- [ ] Implement; check on a 5-skycell area and a 64-skycell area (progress shown past 1 s, opacity slider live).
- [ ] Commit.

### Task 7: Search box

**review: yes**. Load `create-component` first.

**Files:** `src/store/search/searchSlice.ts`, `src/sagas/{searchSaga,rootSaga}.ts`, `src/components/SearchBox/SearchBox.{tsx,module.css}`, `containers/SearchBoxContainer.tsx`, `src/App.tsx` (modify).

**Interfaces:**

```ts
type SearchState = { status: 'idle' | 'searching' | 'notFound' }
searchSubmitted(p: { name: string }): Action;  searchResolved(): Action;  searchFailed(): Action
```

`searchSaga`: `takeLatest(searchSubmitted)`: `getSkyAdapter().gotoName(name)`; resolve puts `searchResolved`, rejection puts `searchFailed`. The input's draft text is local component state (it is not Intent until submitted); the box shows `searching` (moving indicator) and `notFound` ("No object called ...") states, clears the error on typing. Placeholder `search NGC 2862…`. No new test: a thin saga over the adapter call, nothing here the compiler or the owner check does not catch.

- [ ] Implement, wire into `rootSaga`, `npm run typecheck`.
- [ ] Commit.

### Task 8: Run and see (owner check)

No code changes. **Files:** none (screenshots and the Playwright script stay in the scratchpad).

- [ ] `npm run build-index` against the finished crawl; start the server with the `dev` skill and leave it running.
- [ ] With `example-skills:webapp-testing` (Playwright): load the app at 1728 and 400 wide; search `NGC 2862`; drag a box over a field; click one skycell; change an R/G/B filter and the opacity; press Esc. Screenshot each state.
- [ ] Look at every screenshot against `ui-ux.md`, fix major findings, then put the screenshots and the Definition-of-Done behaviours below to the owner as dash `ask_user` checks (one per item).
- [ ] No commit unless a fix was needed; then one commit per fix.

## Definition of Done

**Deliverables:** `packages/data/src/buildIndex.ts` and its utils with tests; `packages/explorer/public/data/skycells.json` (generated, ignored); store, sagas and resource holders under `packages/explorer/src/{store,sagas,resources}`; `SkyAdapter` over Aladin Lite with its module declaration; components `SkyView`, `FilterCountLegend`, `HoverCard`, `IndexNotice`, `SelectToolButton`, `AreaPanel` (+ `CoverageLine`, `ChannelPicker`, `OpacitySlider`, `MosaicStatus`), `SearchBox` and their containers; the pure selector `selectSkycellsInPolygon`.

**Observable behaviours (manual smoke):**
- The sky opens full-bleed on DSS colour with skycell outlines; outline brightness rises with filter count and the legend shows 1 to 8.
- Hovering a skycell shows its name, program, filters and exposure in the hover card; leaving clears it.
- Arming the select tool and dragging a box selects every skycell it touches (highlighted outlines); a click selects one skycell; Esc and the panel close button clear.
- The area panel lists each filter with `·count` only where not all skycells have it, programs, and typical exposure (`1.6 ks/filter`); a box over empty sky shows "No Roman skycells here".
- R/G/B defaults are F158/F129/F106 when present; changing a picker re-colours the mosaic; the opacity slider changes it live without refetching.
- A selection of 64 or fewer skycells lays a colour mosaic on the sky with visible progress; 65 or more shows the cap message and no mosaic.
- Searching `NGC 2862` flies to it; a nonsense name shows "not found" in the box.
- With `skycells.json` missing, the app shows the `npm run build-index` hint.

**Deferred (do not chase):** ASDF reading, real composites and seam removal (per-skycell stretch seams are expected), pyramids, remix, deployment, the skymap integration, a backdrop switch (DSS only), mosaic ordering beyond the 64 cap, URL deep-linking of selections.
