# Sky overview v0 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: `superpowers:subagent-driven-development`, under [`sdd-execution.md`](../../conventions/sdd-execution.md) (decided; no other method). Steps use checkbox syntax. Written per [`plan-style.md`](../../conventions/plan-style.md): contract code yes, implementation code no.

**Goal:** A full-bleed Aladin Lite sky with every Roman L3 skycell outlined by filter count; Shift-drag a box or click to select (Shift-click adds or removes); an area panel with filter coverage and a quick-colour mosaic laid on the sky; name search.

**Architecture:** `packages/data` turns the crawl into a D1 seed (`build/seed.sql`) and a coverage MOC; `packages/api` (Cloudflare Worker + D1, local `wrangler dev`) answers skycells by HEALPix range. The explorer shows the MOC zoomed out and fetches the skycells in view into a resource cache (they stay out of the store). Tasks 1–4 first built a static `skycells.json` path; Tasks 4a–4d replace it (amendment 2026-12-12, spec "Data backend"). The store holds Intent only (selection, R/G/B override, opacity, search status); selectors and resolvers derive; sagas drive the sky adapter and fetch previews. Aladin Lite sits behind one adapter (`SkyAdapter`) so nothing else touches it.

**Tech Stack:** Vite 8.3.5, React 19.2.5, TS 6.0.3 (present). Added by tasks, exact pins from skymap: `vitest` 4.1.12 and `tsx` 4.23.15 (Task 1); `@reduxjs/toolkit` 2.12.0, `react-redux` 9.3.0, `redux-saga` 1.5.0 (Task 2); `aladin-lite` 3.9.5 (Task 3); `@hscmap/healpix` 1.4.12 (MIT; Tasks 4b, 4d); `wrangler` 4.173.1 and `@cloudflare/workers-types` 5.20261210.1 (Task 4c).

**Spec:** [`../specs/2026-12-12-sky-overview-v0-design.md`](../../specs/completed/2026-12-12-sky-overview-v0-design.md). Rulings are not reopened here. Ground preparation: none for Tasks 1–4 (skeleton repo). For the data backend, the spec's "Ground preparation" section: Task 4a is the prep commit, Tasks 4b–4d are growth.

## Global Constraints

- `type` aliases, never `interface`; no barrels (deep relative imports); one symbol per file in `utils/` and `@types/`; comment budget per [`comments.md`](../../conventions/comments.md).
- Components: load `create-component` first; store wiring only in `components/containers/<Name>Container.tsx`; look per `frontend-design` and [`ui-ux.md`](../../conventions/ui-ux.md). Tests per [`testing.md`](../../conventions/testing.md): only what can fail on a real bug.
- Node >= 24; dependencies pinned exactly (no `^`). Tests live in `packages/<pkg>/tests/<area>/<name>.test.ts`; root `npm test` runs `vitest run`.
- State per [`intent.md`](../../conventions/intent.md): Intent in the store, derived in selectors/resolvers, effects in sagas, Aladin and caches as imperative resources. The live view (centre, zoom) is never dispatched.
- Preview URL: `https://stpubdata.s3.us-east-1.amazonaws.com/roman/public/<program>/L3/<fileSetName>_preview.png` (1080x1080 RGBA, CORS `*`).
- Aladin Lite terms of use: leave its logo and link intact. LGPL-3.0: consumed unmodified from npm.
- `createSkyAdapter` stays a thin composition (owner, 2026-12-12: no god file): it creates Aladin and wires one module per concern under `resources/skyAdapter/` (view events, outline layer + hit-testing, area select, coverage layer, mosaic layer, goto); pure geometry lives in `utils/sky/`. A new adapter capability is a new module, not more lines in `createSkyAdapter`.
- Mosaic cap: 64 skycells. Outline colour = number of filters (1-8), dim to bright.
- Generated data is never committed: `packages/explorer/public/data/`, `packages/data/build/`, `.wrangler/` are gitignored.
- HEALPix: NESTED, `HP_ORDER = 9`, one constant in `packages/data/src/skycells.constants.ts`, imported by api and explorer. API row cap 5,000 (`tooWide` above it); outlines drawn only at view radius ≤ 2° (`OUTLINE_MAX_RADIUS_DEG`, chosen with the cap: the densest field holds 2,450 skycells within 2°, and 0 of 515 sampled views answered `tooWide`). `MAX_RANGES` is 128, defined once in `packages/api` and imported by the explorer.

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
packages/data/src/            @types/skycells/{Skycell,SkycellFilter,InventoryRow}.ts   skycells.constants.ts
                              utils/{parseSRegion,parseFileSetName,groupSkycells,skycellHp,seedSql,coverageMoc}.ts   buildIndex.ts
packages/api/                 wrangler.jsonc   migrations/0001_skycells.sql
                              src/{worker.ts,api.constants.ts}   src/@types/SkycellsResponse.ts   src/utils/{parseHpRanges,rowsToSkycells}.ts
packages/explorer/src/
  @types/{skycells,sky,selection,color,mosaic,store}/   contract types, one per file
  store/{skycells,sky,selection,color,mosaic,search}/<name>Slice.ts   store.ts  hooks.ts
  sagas/{rootSaga,fetchSkycellsSaga,skyEventsSaga,drawOutlinesSaga,mosaicSaga,searchSaga}.ts   sagas/url/{initialViewSaga,writeViewHashSaga,hashChangeSaga,debugHashSaga}.ts
  api/fetchSkycells.ts   resources/{skycellCache,previewCache}.ts
  resources/skyAdapter/createSkyAdapter.ts (composition only) + one module per concern: viewEvents, pointerEvents, keepPanStart, areaSelect, gotoName, mosaicLayer, layers/ (background, coverage, outline, constellation)
  utils/{skycells,selection,sky,mosaic}/<fn>.ts
  components/{SkyView,FilterCountLegend,HoverCard,SkycellsNotice,AreaPanel,DebugToolbar,SearchBox,shared}/   components/containers/
packages/*/tests/<area>/<name>.test.ts
```

## Review Focus

- A skycell whose corners straddle RA 0/360: Aladin may draw its outline across the whole sky (Task 3 probe; `splitAtSeam` if it does).
- A box over empty sky selects zero skycells: panel shows an empty state, nothing throws (Task 4 test, Task 5 state).
- A skycell lacking one of the chosen R/G/B filters: that channel is black, the tile still shows (Task 6 test).
- A preview that 404s or a slow network: tile skipped and counted, progress shown, a new selection cancels in-flight work (Task 6).
- A view straddling RA 0/360 or containing a pole: the skycells on both sides / around the pole arrive (Task 4d `viewCover` tests).
- API not running or not seeded: the app says how to start and seed it instead of a blank sky (Task 4d test, notice copy).
- A box drawn while zoomed out (nothing cached under it): its skycells are fetched, then selected (Task 4d saga test).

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

- [x] Install vitest and tsx at the pinned versions; add `vitest.config.ts`, root `test` script, gitignore line.
- [x] Test `parseSRegion parses the double-space MAST polygon`: input `'POLYGON ICRS  81.121076164 -69.850979606 81.126014026 -69.774667517 80.905222140 -69.772811437 80.899491558 -69.849116012'` gives `[[81.121076,-69.85098],[81.126014,-69.774668],[80.905222,-69.772811],[80.899492,-69.849116]]`.
- [x] Test `parseSRegion returns null for a region that is not a polygon` (`'CIRCLE ICRS 81 -69 0.1'`).
- [x] Test `parseFileSetName splits skycell and filter`: `'r01020_p_v04003001005001_142p27x59y40_f158'` gives `{skycell: '142p27x59y40', filter: 'F158'}`.
- [x] Test `groupSkycells keeps the longest exposure when visits share a skycell and filter`: two rows, exposures 100 and 300; the result has one `F158` entry with the 300 row's `fileSetName` and `exposureTime: 300`.
- [x] Test `groupSkycells lists each filter once, sorted by name`: rows F158, F106, F158 give filters `['F106','F158']`.
- [x] Test `groupSkycells ignores rows that are not L3 coadds`: `productLevel: '1, 2'` yields `[]`.
- [x] Test `groupSkycells collects distinct programs`: two programs on one skycell give two `programs` entries, a repeat gives none.
- [x] Implement; run `npm test` and `npm run build-index`; report the printed counts (the 2026-12-12 crawl had 48,893 skycells and 110,685 skycell-filter pairs; the spec assumed 10-20k, so Task 3 measures drawing cost).
- [x] Commit.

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

- [x] Test `loadIndexSaga stores the index and reports its count` using `runSaga` with a stubbed `fetch` returning two skycells: dispatched actions equal `[indexLoaded({count: 2})]` and `getSkycellIndex()?.byName.get('a')` is the first skycell.
- [x] Test `loadIndexSaga reports a missing file as indexFailed`: stub `fetch` resolving `{ok: false, status: 404}`: dispatched action is `indexFailed` whose message contains `build-index`.
- [x] Implement store (default middleware; no `Set`s or handles in state) and wire `main.tsx`. `npm run typecheck`, `npm test`.
- [x] Commit.

### Task 3: Full-bleed sky, outlines by filter count, legend, hover card

**review: yes**. Load `create-component` first; look per `frontend-design` and `ui-ux.md`.

**Files:** `packages/explorer/package.json` (modify: `aladin-lite` 3.9.5), `src/@types/aladin/aladin-lite.d.ts` (create: module declaration for exactly the calls in the groundwork table), `src/@types/sky/{SkyEvent,SkyAdapter}.ts`, `src/resources/skyAdapter/createSkyAdapter.ts`, `src/resources/skyAdapter/skyAdapterHolder.ts` (`getSkyAdapter`/`setSkyAdapter`), `src/store/sky/skySlice.ts`, `src/sagas/{skyEventsSaga,drawOutlinesSaga}.ts` (+ `rootSaga.ts` modify), `src/utils/skycells/filterCountColor.ts`, `src/components/shared/floating.module.css`, `src/components/SkyView/SkyView.{tsx,module.css}`, `FilterCountLegend/`, `HoverCard/`, `SkycellsNotice/`, `containers/{SkyViewContainer,HoverCardContainer,SkycellsNoticeContainer}.tsx`, `src/App.tsx` (modify: layer the panels over the sky), `tests/skycells/filterCountColor.test.ts`.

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
  getView(): ViewLink;  setView(view: ViewLink): void                         // centre, fov, rotation (Task 10)
  setHover(skycell: Skycell | null): void;  setLayerVisible(id: LayerId, visible: boolean): void
  setCoverageOpacity(opacity: number): void
  showMosaic(tiles: MosaicTile[], opacity: number, onProgress): Promise<void>;  // Task 6; resolves when the build ends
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

- [x] Install `aladin-lite`; write the declaration file; typecheck.
- [x] Test `filterCountColor gets brighter with every extra filter`: relative luminance of `filterCountColor(1..8)` is strictly increasing, all 8 values distinct.
- [x] Probe (not committed): in `createSkyAdapter`, confirm the `footprintHovered` argument is the polygon we created. If not, fall back to `aladin.on('mouseMove')` plus a point lookup through Task 4's `selectSkycellsInPolygon` (a 3-vertex polygon of radius 1e-6 degrees around the pointer).
- [x] Probe: draw all skycells and move the view at fov 360, 60 and 5. If drawing 49k polygons is not smooth below fov 20 degrees, apply the spec's fallback: draw skycell centres (`A.catalog` of sources) while fov > 20 and polygons below. Record the measurement in the dispatch reply.
- [x] Probe: from the real index, list skycells with RA span > 180 (corners on both sides of 0/360) and look at one on screen. If the outline smears across the sky, add `utils/skycells/splitAtSeam.ts` (`splitAtSeam(corners: [number, number][]): [number, number][][]`, test: corners `[359.99,0],[0.01,0],[0.01,0.1],[359.99,0.1]` give two polygons, none with an RA span > 180), and draw the pieces.
- [x] Implement adapter, slice, sagas, components (`SkycellsNotice` states: loading, error with the `build-index` hint, hidden when ready). Panels float over the sky; the legend is bottom-left, the hover card top-left under the future search box.
- [x] Commit.

### Task 4: Box select, click select, selection in the store, selector

**review: yes**. Load `create-component` first only if a component file is touched (none expected).

**Files:** `src/@types/sky/SkyPolygon.ts`, `src/@types/selection/Selection.ts`, `src/store/selection/selectionSlice.ts`, `src/utils/selection/{selectSkycellsInPolygon,resolveSelection}.ts`, `src/sagas/{skyEventsSaga,drawOutlinesSaga}.ts` (modify: route click/area, highlight), `src/resources/skyAdapter/createSkyAdapter.ts` (modify: Shift-drag box via `areaSelect`), `src/App.tsx` (modify: `ClearSelectionKeyContainer`, Esc clears), `tests/selection/{selectSkycellsInPolygon,resolveSelection}.test.ts`.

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

**Algorithm (the one thing the signature does not determine):** project in a local tangent plane so RA wrap and high declination vanish. Centre = normalised mean of the polygon's unit vectors; gnomonic (xi, eta) about it for polygon and skycell corners; a vertex more than 80 degrees from the centre excludes that skycell, and a polygon with such a vertex returns `[]` (too large, the panel says so). Reject with bounding boxes first. A skycell is selected when any of its vertices lies in the polygon, any polygon vertex lies in the skycell, or any edges cross (works for non-convex sampled boxes). Aladin's rect is turned into a polygon by sampling 4 points per edge through `pix2world`; if any corner is off the projection the adapter ignores the drag and leaves the selector on.

**Click rule:** `click` with a skycell name puts `selectionChanged({kind:'skycell', name})`; click on empty sky does nothing (selection persists; `Esc` or the panel close button dispatches `selectionCleared`). A Shift-drag box puts `kind: 'area'`; a plain drag pans.

- [x] Test `selects skycells whose outline overlaps the polygon`: polygon RA 10..11, Dec 0..1 selects the 0.1-degree skycell centred (10.5, 0.5), not the one at (12, 0.5).
- [x] Test `selects a skycell when the polygon sits wholly inside it`: polygon 0.01-degree square inside a 0.1-degree skycell selects it (no polygon-vertex-in-skycell shortcut missing).
- [x] Test `selects a skycell crossed by a thin polygon with no vertex inside it`: polygon RA 9..13, Dec 0.49..0.51 against the skycell at (10.5, 0.5) selects it.
- [x] Test `handles a polygon straddling RA 0/360`: polygon RA 359.9..0.1 (vertices at 359.9 and 0.1), Dec -0.1..0.1 selects skycells centred (359.95, 0) and (0.05, 0) and not (180, 0).
- [x] Test `selects the real skycell at Dec -70`: the example `s_region` corners from Task 1 against a polygon wholly inside it select it; a polygon at RA 81.30..81.40 same Dec band does not.
- [x] Test `selects skycells inside a polygon around the pole`: polygon vertices (0,-89.8), (90,-89.8), (180,-89.8), (270,-89.8) selects the skycell at (45,-89.95) and not (45,-89).
- [x] Test `returns nothing for a polygon wider than 80 degrees from its centre`: equilateral triangle at RA 0, 120, 240 on the equator gives `[]`.
- [x] Test `resolveSelection resolves a name, and gives [] for an unknown name or no index`.
- [x] Implement; draw the selected outlines through `setHighlight` in the saga; commit.

### Task 4a: The index holder becomes a growing cache (prep, own commit)

**review: yes**. Behaviour unchanged: still fed by `skycells.json`, in one merge. Commit message starts `refactor:`.

**Files:** `src/@types/skycells/SkycellIndex.ts` → `SkycellCache.ts`; `src/resources/skycellIndex.ts` → `skycellCache.ts`; `src/store/index/indexSlice.ts` → `src/store/skycells/skycellsSlice.ts` (+ `store.ts`, `RootState`); `src/store/hooks.ts`; `src/sagas/{loadIndexSaga,drawOutlinesSaga}.ts`; `src/components/containers/{HoverCardContainer,SkycellsNoticeContainer}.tsx`; `src/utils/selection/resolveSelection.ts` and every other reader found by `grep -rn "SkycellIndex\|skycellIndex\|indexLoaded\|state.index" packages/explorer`; their tests.

**Interfaces:**

```ts
type SkycellCache = { byName: Map<string, Skycell>; fetchedRanges: [number, number][] }   // order-HP_ORDER ranges, inclusive
getSkycellCache(): SkycellCache                                    // never null; starts empty
mergeSkycells(cells: Skycell[], ranges: [number, number][]): void  // by name, later wins; appends ranges
type FetchState = { status: 'idle' | 'loading' | 'ready' | 'tooWide' | 'error'; error: string | null }
type SkycellsState = { view: FetchState; area: FetchState; generation: number; coverageError: string | null }   // one status per fetch stream
skycellsRequested(target); skycellsCached(target); skycellsMerged(target) /* bumps generation */; skycellsTooWide(target); skycellsFailed({ target, message }); skycellsCancelled(target)   // target: 'view' | 'area'
useSkycellCache(): SkycellCache                                    // re-read on generation
resolveSelection(selection: Selection, cache: SkycellCache, areaTooWide: boolean): Skycell[]   // a too-wide area resolves to []
```

`drawOutlinesSaga`: after `skyReady`, `takeEvery([skycellsMerged, viewSettled])` redraws the cached skycells inside the current view (was: every cached skycell, once on `indexLoaded`).

- [x] Test `mergeSkycells merges by name and records ranges`: merge `[a, b]` with `[[0, 3]]`, then `[b2, c]` (b2 named `b`) with `[[8, 8]]`: `byName.size` 3, `byName.get('b')` is b2, `fetchedRanges` `[[0,3],[8,8]]`.
- [x] Adapt the existing `loadIndexSaga` and `resolveSelection` tests to the new names; all green; typecheck; screenshot unchanged from D2.
- [x] Commit.

### Task 4b: Seed and coverage builder (`packages/data`)

**review: yes**.

**Files:** `packages/data/package.json` (dep `@hscmap/healpix`; `exports` `./skycells.constants`), `src/skycells.constants.ts` (`HP_ORDER = 9`), `src/utils/{skycellHp,seedSql,coverageMoc}.ts`, `src/utils/groupSkycells.ts` (tiebreak), `src/buildIndex.ts` (also write `build/seed.sql` and `../explorer/public/data/coverage.moc.json`; keep `skycells.json` until Task 4d), `.gitignore` (`packages/data/build/`), `tests/skycells/{skycellHp,seedSql,coverageMoc,groupSkycells}.test.ts`.

**Interfaces:**

```ts
skycellHp(corners: [number, number][]): number           // order-HP_ORDER NESTED pixel of the normalised mean of the corner unit vectors
seedSql(skycells: Skycell[]): string                      // DELETE FROM each table, then INSERT batches of <= 500 rows, for the schema below
coverageMoc(hps: number[]): { [order: string]: number[] } // { "9": sorted unique }
```

Schema (owned by Task 4c's migration; the seed must match it):

```sql
CREATE TABLE skycell (name TEXT PRIMARY KEY, hp INTEGER NOT NULL, corners TEXT NOT NULL) STRICT;   -- corners: JSON [[ra,dec],…]
CREATE INDEX skycell_hp ON skycell (hp);
CREATE TABLE program (id INTEGER PRIMARY KEY, title TEXT NOT NULL) STRICT;
CREATE TABLE skycell_program (skycell TEXT NOT NULL, program INTEGER NOT NULL, PRIMARY KEY (skycell, program)) STRICT, WITHOUT ROWID;
CREATE TABLE coadd (skycell TEXT NOT NULL, filter TEXT NOT NULL, file_set_name TEXT NOT NULL, program INTEGER NOT NULL,
  exposure_time REAL NOT NULL, PRIMARY KEY (skycell, filter)) STRICT, WITHOUT ROWID;
```

- [x] Test `skycellHp is the pixel of the skycell centre`: corners around (10.5, 0.5) give `ang2pix_nest(2**9, theta, phi)` of (10.5, 0.5); corners straddling RA 0 (359.95..0.05, Dec 0) give the pixel of (0, 0), not of (180, 0).
- [x] Test `seedSql doubles single quotes`: a program title `Sagittarius' arm` appears as `'Sagittarius'' arm'`.
- [x] Test `seedSql writes one skycell row with its hp and corners JSON, and batches 1,001 skycells into 3 skycell INSERTs`.
- [x] Test `coverageMoc sorts and de-duplicates`: `[5, 3, 5]` gives `{ "9": [3, 5] }`.
- [x] Test `groupSkycells breaks exposure ties by higher program, then fileSetName`: two F158 rows of 100 s from programs 1020 and 1006 keep 1020's.
- [x] Run `npm run build-index`; report seed size and MOC cell count. Commit.

### Task 4c: Skycell API (`packages/api`, Worker + D1)

**review: yes**. Load the `wrangler` skill first.

**Files:** `packages/api/{package.json,tsconfig.json,wrangler.jsonc}`, `migrations/0001_skycells.sql` (the schema in Task 4b), `src/worker.ts`, `src/@types/SkycellsResponse.ts`, `src/api.constants.ts`, `src/utils/{parseHpRanges,rowsToSkycells}.ts`, `tests/api/{parseHpRanges,rowsToSkycells}.test.ts`; root `package.json` (scripts `dev:api`, `migrate`, `seed`); `.gitignore` (`.wrangler/`); `packages/explorer/vite.config.ts` (proxy `/api` → `http://localhost:8787`); `.claude/dev-servers.json` (second server `api`, match `wrangler` in `packages/api`).

**Interfaces:**

```ts
type SkycellsResponse = { skycells: Skycell[] } | { tooWide: true }   // exported for the explorer
// GET /api/skycells?hp=<a-b,c-d,…>  → 200 SkycellsResponse · 400 bad hp · Cache-Control: public, max-age=300
parseHpRanges(param: string | null): [number, number][] | null       // null: missing, non-integer, a > b, outside 0..12·4^HP_ORDER−1, or > MAX_RANGES (128)
rowsToSkycells(cells: SkycellRow[], coadds: CoaddRow[], programs: ProgramRow[]): Skycell[]   // row types mirror the schema; filters sorted by name
```

D1 binding `INDEX_DB`, database `roman-index` (local only). The range condition is built from the validated integers inline (`hp BETWEEN 0 AND 3 OR …`), because D1 allows 100 bound parameters. Skycells `LIMIT ROW_CAP + 1` (5,000): more rows answer `tooWide`; coadds and programs come in the same `db.batch` with `skycell IN (SELECT name … same condition)`. Scripts: `migrate` = `wrangler d1 migrations apply roman-index --local`, `seed` = `wrangler d1 execute roman-index --local --file=../data/build/seed.sql`, `dev:api` = `wrangler dev --port 8787`.

- [x] Tests `parseHpRanges` accepts `"0-3,10-10"` as `[[0,3],[10,10]]`; rejects `"3-1"`, `"a-b"`, `"-1-2"`, a value of 12·4^9, 129 ranges, and `null`.
- [x] Test `rowsToSkycells groups coadds and programs under their skycell`: two skycells, three coadds, one shared program give two Skycells with filters sorted and corners parsed.
- [x] `npm run migrate && npm run seed`, start `dev:api`; `curl` the range holding `142p27x59y40` (NGC 2862) and see it, with 7 filters; a whole-sky range answers `tooWide`. Commit.

### Task 4d: The explorer reads the API

**review: yes**. Load `create-component` first if the notice changes.

**Files:** `src/@types/sky/{SkyEvent,SkyAdapter}.ts`, `src/resources/skyAdapter/createSkyAdapter.ts` (+ constants), `src/utils/sky/{viewCover,missingRanges}.ts`, `src/api/fetchSkycells.ts`, `src/sagas/{fetchSkycellsSaga,skyEventsSaga,rootSaga}.ts`, delete `src/sagas/loadIndexSaga.ts` + its test and the `skycells.json` output in `packages/data/src/buildIndex.ts`, `src/main.tsx`, `SkycellsNotice` copy, `tests/sky/{viewCover,missingRanges}.test.ts`, `tests/sagas/fetchSkycellsSaga.test.ts`.

**Interfaces:**

```ts
type SkyEvent = … | { kind: 'view'; center: [number, number]; radius: number }   // degrees; radius = half the view diagonal
SkyAdapter.showCoverage(mocUrl: string): Promise<void>                           // Aladin MOC layer, under the outlines; rejects when the file is missing
viewCover(center: [number, number], radius: number): [number, number][]           // order-HP_ORDER ranges, sorted, merged, <= MAX_RANGES (128)
missingRanges(ranges: [number, number][], fetched: [number, number][]): [number, number][]   // drops ranges inside a fetched one
fetchSkycells(ranges: [number, number][], signal: AbortSignal): Promise<SkycellsResponse>
function* fetchMissingSaga(ranges: [number, number][], target: 'view' | 'area'): Generator   // shared by view and area selection
```

`viewCover`: pad the radius by one skycell radius (0.055°); for k from `HP_ORDER` down to 0 take `query_disc_inclusive_nest` at order k until the MERGED ranges number ≤ `MAX_RANGES` (pixels merge when adjacent, so counting pixels coarsens too early); each cell p becomes `[p·4^(HP_ORDER−k), (p+1)·4^(HP_ORDER−k) − 1]`; merge adjacent. `view` events are not dispatched (the live view stays out of the store): `skyEventsSaga` forks `fetchMissingSaga` 250 ms after the last `view` event (cancelling the previous) when radius ≤ 2°; above it the outline layer hides its outlines (it does not clear them). `selectionChanged` with an area runs `fetchMissingSaga(viewCover(polygon centre, polygon radius))`. `fetchMissingSaga`: `skycellsRequested`, fetch, then `mergeSkycells` + `skycellsMerged`, or `skycellsTooWide`, or `skycellsFailed` naming `npm run dev:api` and `npm run seed`. On `skyReady`, `showCoverage('/data/coverage.moc.json')`.

- [x] Test `viewCover covers both sides of RA 0`: centre (0, 0), radius 1: ranges contain the pixels of (359.9, 0) and (0.1, 0), not of (180, 0).
- [x] Test `viewCover covers around the pole`: centre (0, −90), radius 1: contains the pixels of (45, −89.5) and (225, −89.5).
- [x] Test `viewCover pads by a skycell radius`: a point 1.05° from the centre is covered at radius 1.
- [x] Test `viewCover stays at or under MAX_RANGES sorted, non-overlapping ranges` at radius 3.
- [x] Test `missingRanges drops a range inside a fetched one and keeps a partial overlap`.
- [x] Test `fetchMissingSaga merges the answer`, and `… reports tooWide and merges nothing` (`runSaga`, stubbed `fetch`).
- [x] Frame time (owner saw 55 ms/frame with all 49k outlines drawn): measure with the browser performance panel at the outline threshold over the densest field; if over 16 ms, lower the radius threshold and `ROW_CAP` together until under, and report the values.
- [x] Run against `dev:api`: zoomed out shows the MOC, zooming to NGC 2862 draws its outlines, hover works, a box drawn zoomed out selects. Commit.

### Task 4e: Coverage coloured by filter count, edges that follow the cells (owner request; done)

**Files:** `packages/data/src/{buildIndex,skycells.constants}.ts` (`COVERAGE_ORDER = 11`, 1.7' pixels), `src/utils/coverage/{skycellPixels,pixelFilterCounts,coverageMocs,normaliseMoc}.ts`, `src/utils/geometry/{pointInPolygon,makeTangentProjector,toUnitVector}.ts` (the last two moved from the explorer), `packages/explorer/src/resources/skyAdapter/layers/coverageLayer.ts`.

**Interface:** `coverage.moc.json` is `{ [filterCount]: Moc }`, one MOC per count. `skycellPixels(corners, order)` gives the order-11 pixels whose centre is inside a skycell polygon (tested in a tangent plane about the skycell, so the RA seam and poles need no case); `pixelFilterCounts` takes the highest count per pixel; `coverageLayer.show` draws each MOC in `filterCountColor(count)`.

- [x] Tests for `skycellPixels`, `pixelFilterCounts`, `coverageMocs`, `normaliseMoc`; rebuilt `coverage.moc.json` and the coverage matches the skycell outlines when zoomed in. Commit.

### Task 5: Area panel (coverage line and R/G/B pickers)

**review: yes**. Load `create-component` first; `frontend-design` and `ui-ux.md` for the look. Design-brief states: empty (0 skycells: "No Roman skycells here"), one skycell, many, too-large polygon, too many to fetch (`skycells.status === 'tooWide'`: "Too many skycells here; draw a smaller box"), mosaic capped (Task 6 fills the mosaic line).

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

- [x] Test `coverageByFilter counts how many skycells carry each filter`: A{F106,F158}, B{F158}, C{F158,F213} give `[{F106,1},{F158,3},{F213,1}]`.
- [x] Test `typicalExposure is the median over every filter entry`: entries 100, 300, 200, 1000 give 250.
- [x] Tests `formatExposure writes seconds under 1000 as whole seconds` (66.41 gives `'66 s'`), `... writes longer exposures as ks with one decimal` (1600 gives `'1.6 ks'`), `... rolls 999.6 up to ks` (gives `'1.0 ks'`).
- [x] Test `defaultRgb prefers F158/F129/F106 when all three are present`.
- [x] Test `defaultRgb spreads across the present filters otherwise`: F062, F106, F158, F213 give `{r:'F213', g:'F158', b:'F062'}`.
- [x] Test `defaultRgb gives one filter to every channel when only one is present`.
- [x] Test `resolveRgb keeps an override present in the area and falls back for one that is not`: coverage F106, F129, F158; override `{r:'F213', g:'F106'}` gives `{r:'F158', g:'F106', b:'F106'}`.
- [x] Implement components (panel appears only when the selection is not `none`) and container; screenshot the states at 1728 and 400 wide and look at them.
- [x] Commit.

### Task 6: Quick-colour mosaic on the sky

**review: yes**. Load `create-component` first for the panel's mosaic status line (an addition to `AreaPanel`).

**Files:** `src/@types/mosaic/{MosaicTile,MosaicPlan,RgbaImage}.ts`, `src/store/mosaic/mosaicSlice.ts`, `src/utils/mosaic/{previewUrl,planMosaic,skycellWcs,composeChannels}.ts`, `src/resources/previewCache.ts`, `src/sagas/mosaicSaga.ts` (+ `rootSaga.ts`), `src/resources/skyAdapter/mosaicLayer.ts` (create: `showMosaic`, `setMosaicOpacity`, `clearMosaic`; `createSkyAdapter` only wires it in), `src/components/AreaPanel/MosaicStatus/` (+ container wiring), `tests/mosaic/{previewUrl,planMosaic,skycellWcs,composeChannels}.test.ts`.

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

**Saga:** `takeLatest` over `[selectionChanged, selectionCleared, channelChosen, skycellsMerged]` (one exported constant, the writer actions): resolve selection, `resolveRgb`, `planMosaic`; fetch previews 6 at a time through `previewCache` (abortable, cancelled when a new selection arrives), compose each tile on a canvas, `adapter.showMosaic(tiles, opacity)`; failed fetches count in `failed` and the tile is skipped. `opacityChanged` calls `setMosaicOpacity` and does not refetch. Cleared or capped selections call `clearMosaic`.

- [x] Probe (not committed): lay one real preview on the sky with a candidate corner order and compare against the DSS backdrop at the same place; settle `PREVIEW_CORNER_ORDER` and confirm Aladin accepts a blob URL for a PNG with a `wcs` option. If blob URLs fail, pass a data URL. If Aladin cannot lay the image at all, use the spec's fallback: render the composed mosaic in the panel and skip the sky overlay. If 64 image layers are unusable, merge the tiles into one canvas in a single TAN WCS centred on the selection.
- [x] Test `previewUrl builds the MAST preview URL`: `previewUrl(1020, 'r01020_p_v04003001005001_142p27x59y40_f158')` equals `'https://stpubdata.s3.us-east-1.amazonaws.com/roman/public/1020/L3/r01020_p_v04003001005001_142p27x59y40_f158_preview.png'`.
- [x] Test `planMosaic reports capped above 64 skycells`: 65 skycells give `{status:'capped', count:65}`; 64 give `status: 'ok'`.
- [x] Test `planMosaic gives null for a channel the skycell lacks` and `planMosaic uses the fileSetName and program of the filter's entry`.
- [x] Test `skycellWcs maps each image corner to its skycell corner`: for the example `s_region` corners, push the four pixel corners of the 540 px image through a test-local TAN inverse (written independently of the implementation); each lands within 1e-6 degrees of the matching corner.
- [x] Test `composeChannels takes red from the R preview, green from the G, blue from the B`: three 2x2 images with red values `[10,20,30,40]`, `[50,60,70,80]`, `[90,100,110,120]`, all opaque; first output pixel `[10,50,90,255]`, last `[40,80,120,255]`.
- [x] Test `composeChannels leaves a missing channel black`: `g = null` gives green 0 everywhere.
- [x] Test `composeChannels is transparent where every preview is transparent`: alpha 0 in all three gives alpha 0.
- [x] Implement; check on a 5-skycell area and a 64-skycell area (progress shown past 1 s, opacity slider live).
- [x] Commit.

### Task 7: Search box

**review: yes**. Load `create-component` first.

**Files:** `src/store/search/searchSlice.ts`, `src/sagas/{searchSaga,rootSaga}.ts`, `src/components/SearchBox/SearchBox.{tsx,module.css}`, `containers/SearchBoxContainer.tsx`, `src/App.tsx` (modify).

**Interfaces:**

```ts
type SearchState = { status: 'idle' | 'searching' | 'notFound' }
searchSubmitted(p: { name: string }): Action;  searchResolved(): Action;  searchFailed(): Action
```

`searchSaga`: `takeLatest(searchSubmitted)`: `getSkyAdapter().gotoName(name)`; resolve puts `searchResolved`, rejection puts `searchFailed`. The input's draft text is local component state (it is not Intent until submitted); the box shows `searching` (moving indicator) and `notFound` ("No object called ...") states, clears the error on typing. Placeholder `search NGC 2862…`. No new test: a thin saga over the adapter call, nothing here the compiler or the owner check does not catch.

- [x] Implement, wire into `rootSaga`, `npm run typecheck`.
- [x] Commit.

### Task 7b: Shift-click selects several skycells (owner request, 2026-12-12)

**Owner:** "can you make it so we can select multiple cells with shift + click".

**Interfaces (replace the single-skycell variant; no second path beside it):**

```ts
type Selection =
  | { kind: 'none' }
  | { kind: 'skycells'; names: string[] }        // was { kind: 'skycell'; name }; a plain click gives names: [name]
  | { kind: 'area'; polygon: SkyPolygon }
type SkyEvent = … | { kind: 'click'; skycell: string | null; additive: boolean }   // additive = Shift held
toggleSkycell(names: string[], name: string): string[]   // utils/selection: adds if absent, removes if present, keeps order
```

**Rules:**
- Click (no Shift) on a skycell: `selectionChanged({kind:'skycells', names:[name]})`. Click on empty sky: nothing (unchanged).
- Shift+click on a skycell: toggles it. From `none`: `[name]`. From `skycells`: `toggleSkycell`. From `area`: start from the area's resolved skycell names (the saga resolves them from the cache), then toggle. Toggling the last one off gives `{kind:'none'}`.
- Shift+click on empty sky: nothing.
- Shift is read from the click's own DOM event in the adapter module that handles clicks (a pointer listener on the Aladin host), not from global key state.
- `resolveSelection` resolves `skycells` by name from the cache (unknown names skipped). Highlight, area panel and mosaic follow from `resolveSelection`: no other change.
- Help copy (the hover card and area panel share one hint, `selectHint.constants.ts`) mentions Shift-drag and Shift-click.

**Tests:**
- `toggleSkycell adds an absent name and removes a present one, keeping order`: `(['a','b'],'c')` → `['a','b','c']`; `(['a','b','c'],'b')` → `['a','c']`.
- `resolveSelection resolves several names and skips unknown ones`.
- Saga test: shift-click from an area selection gives `skycells` with the area's names plus the clicked one; shift-click on the only selected skycell gives `none`.

### Task 8: Run and see (owner check)

No code changes. **Files:** none (screenshots and the Playwright script stay in the scratchpad).

- [x] `npm run build-index && npm run migrate && npm run seed` against the finished crawl; start both dev servers (app with the `dev` skill, `npm run dev:api` in the background) and leave them running.
- [ ] With `example-skills:webapp-testing` (Playwright): load the app at 1728 and 400 wide; search `NGC 2862`; Shift-drag a box over a field; click one skycell; Shift-click to add and remove; press Esc mid-drag; change an R/G/B filter and the opacity; press Esc. Screenshot each state.
- [x] Look at every screenshot against `ui-ux.md`, fix major findings, then put the screenshots and the Definition-of-Done behaviours below to the owner as dash `ask_user` checks (one per item).
- [x] No commit unless a fix was needed; then one commit per fix.

> Closed 2026-12-12: the owner stopped the screenshot pass at merge (PR #1), so the 1728/400 screenshots were not taken. The owner checked the eight Definition-of-Done behaviours below in the dash instead, on main after PR #4, and all passed.

### Task 9: Debug toolbar with sky layers (owner request; done)

**Files:** `src/@types/layers/*`, `src/store/{layers,debug}/*` (`LAYERS` in `layers.constants.ts`: background map, Roman coverage, constellations), `src/sagas/debug/layersSaga.ts`, `src/sagas/url/debugHashSaga.ts`, `src/resources/skyAdapter/layers/{backgroundLayer,constellationLayer}.ts` (+ constants) and `SkyAdapter.setLayerVisible`, `src/components/DebugToolbar/*` + container, `src/utils/sky/url/parseDebugHash.ts`, `src/utils/sky/splitAtRaSeam.ts`, `public/static/constellations/` (vendored lines and names, licence beside them), `tests/{sagas/layersSaga,sky/layersSlice,sky/url/parseDebugHash,sky/splitAtRaSeam}.test.ts`.

**Interface:** the store owns which layers show (`state.layers[id]`, `layerToggled`); `layersSaga` pushes all once at start, then each toggle, through `SkyAdapter.setLayerVisible(id, visible)`. The panel is open by default (offsets clear of the CDS logo and the legend); `#debug` dispatches `debugOpened`, a key toggles it. A new layer is one `LAYERS` row plus its case in `setLayerVisible`. Constellation lines are split at the RA 0/360 seam.

- [x] Tests: toggling a layer, the hash parses, `splitAtRaSeam`. Open `#debug`, toggle each layer on and off. Commit.

### Task 10: Later additions (contract only; done)

- **View link.** `#ra=…&dec=…&fov=…[&rot=…]` (`VIEW_HASH_REQUIRED_KEYS`, `VIEW_HASH_ROTATION_KEY`; `rot` omitted when 0). `initialViewSaga` applies it on load, `writeViewHashSaga` writes it back with `replaceState` when the view settles, `hashChangeSaga` moves the view on `hashchange`. Parse is `parseViewHash(hash): ViewLink | null`; format keeps other params (`#debug`).
- **Shift-drag box.** `areaSelect` turns Aladin's selector on at a Shift-press and off at release; Esc cancels the gesture; a plain drag pans, a plain click selects one skycell, Shift-click toggles. The selection survives Esc (`ClearSelectionKeyContainer` never sees it).
- **`keepPanStart`.** Aladin keeps only the last `mousemove` per frame as its pan; the patch merges the pending pan start with the newest end (`next && pending ? {s1: pending.s1, s2: next.s2} : next`) so bursts of moves do not lose distance.
- **Mosaic progress row.** `MosaicStatus` always lays out a counter line and a `role="progressbar"` bar (no jump when a build starts or ends); a separate `role="status"` note carries the cap message and failures ("n skycells could not be coloured · pick a filter again to retry"); the counter is `aria-hidden`.
- **Reticle kept off.** Aladin's selection reticle stays hidden; the box is the only feedback.
- **`ClearSelectionKeyContainer`.** Esc dispatches `selectionCleared`; mounted once in `App`.
- **Hover.** The whole hovered cell fills (`setHover`), not only its outline. **Constellations** are drawn but inert (not hoverable or clickable).
- **Shift hints** hide under `(hover: none), (pointer: coarse)` via `fineOnly` in `shared/floating.module.css`, around one shared string.

## Definition of Done

**Deliverables:** `packages/data/src/buildIndex.ts` and its utils with tests; `build/seed.sql` and `coverage.moc.json` (generated, ignored); `packages/api` (Worker, migration, tests); store, sagas and resource holders under `packages/explorer/src/{store,sagas,resources}`; `SkyAdapter` over Aladin Lite with its module declaration; components `SkyView`, `FilterCountLegend`, `HoverCard`, `SkycellsNotice`, `DebugToolbar`, `AreaPanel` (+ `CoverageLine`, `ChannelPicker`, `OpacitySlider`, `MosaicStatus`), `SearchBox` and their containers; the pure selector `selectSkycellsInPolygon`.

**Observable behaviours (manual smoke):**
- The sky opens full-bleed on DSS colour with Roman's coverage as a MOC layer; zoomed in (≤ 6° view), skycell outlines appear, brightness rising with filter count; the legend shows 1 to 8.
- Hovering a skycell shows its name, program, filters and exposure in the hover card; leaving clears it.
- Shift-dragging a box selects every skycell it touches (highlighted outlines; a plain drag pans); a click selects one skycell, Shift-click adds or removes; Esc (also mid-drag) and the panel close button clear.
- The area panel lists each filter with `·count` only where not all skycells have it, programs, and typical exposure (`1.6 ks/filter`); a box over empty sky shows "No Roman skycells here".
- R/G/B defaults are F158/F129/F106 when present; changing a picker re-colours the mosaic; the opacity slider changes it live without refetching.
- A selection of 64 or fewer skycells lays a colour mosaic on the sky with visible progress; 65 or more shows the cap message and no mosaic.
- Searching `NGC 2862` flies to it; a nonsense name shows "not found" in the box.
- With the API down or unseeded, the app names `npm run dev:api` and `npm run seed`.

**Deferred (do not chase):** the MAST detail passthrough, D1/R2 deployment, cache eviction, ASDF reading, real composites and seam removal (per-skycell stretch seams are expected), pyramids, remix, deployment, the skymap integration, a backdrop switch (DSS only), mosaic ordering beyond the 64 cap, URL deep-linking of selections, touch box select and multi-select (desktop-only in v0: they need Shift; touch selects one skycell by tap; a touch gesture is a follow-up).
