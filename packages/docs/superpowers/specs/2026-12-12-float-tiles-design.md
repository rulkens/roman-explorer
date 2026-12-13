# Float tiles and colour recipes — design

Status: draft 2026-12-12, revised with the owner's builder-check rulings · rulings: [design ledger](../../../../.superpowers/sdd/float-tiles/progress.md) (Owner rulings, ask Cx9A, Prjo, 2JbD, 9TLH) · research: [Roman preview image pipeline](../../research/reports/Roman%20preview%20image%20pipeline.md) · sibling: [filter chart](2026-12-12-filter-chart-design.md) (builds the mix slice this spec consumes) · measured: seam/decode spike and overlay spike (2026-12-12, scratchpad `spike/seams-report.md`, `overlay-spike/REPORT.md`; facts carried below)

Calls the owner did not make are marked *controller's call* with a one-line reason; everything else is an owner ruling.

## Intent

**Person and job.** As a visitor looking at a Roman area, I need one seamless colour image of it that I can tune, so that I see what Roman saw rather than the patchwork MAST's per-file previews make.

**Why.** v0 stacks MAST `_preview.png` files: each is stretched on its own 2–98 %, so neighbouring skycells disagree, and 8-bit afmhot loses the faint end. Seams go away when normalisation moves out of the data and into shared constants (research). So we serve the science array as floats, bin it into levels, and colour it on the GPU from one set of uniforms.

**The whole pipeline is data.** A *recipe* is an ordered list of typed steps from the S3 file to the pixel. In this PR the prep steps are fixed and shown read-only, so the chain reads whole; the recipe's steps are render steps and change uniforms only. A *preset* is a named recipe. Store, localStorage and the dev server all hold the same versioned recipe JSON. The visitor tunes it with exposure controls; a step editor exposes every render step.

**Reopens grill Q6 for dev only.** Q6 ruled 8-bit asinh baked tiles. This spec serves float32 levels from a Vite dev middleware; how production delivers tiles stays open, and Q6 stands for production until a production design replaces it.

## Goals, non-goals, anti-goals

- **Goals:** seam-free colour for a selection of up to 16 skycells, streamed coarse to fine, MAST previews standing in until the floats arrive; N filters per colour (NASA mixes several per hue); four presets (A spread hues, the default; B fixed hue per filter; C NASA Carina groups; MAST-like); render edits answer within a frame and upload nothing; one recipe format persisted three ways; a step editor.
- **Non-goals:** editable prep (crop, a prep hash, rebuilds: deferred, the cache key is the coadd alone); reordering steps; production tile delivery and the browser worker + OPFS cache (designed so the decoder moves there, not built); seam matching across projection regions or visits beyond neighbour pairs; recipes in the URL; touch-specific editor gestures; a WebGPU-less fallback.
- **Anti-goals:** per-tile stretch of any kind; a second renderer kept "just in case" (the Aladin PNG path and the chart's interim CPU compose are deleted); a shader generated from the recipe; knobs the data doesn't need.

## Approaches considered

| | Question | Picked | Rejected, and why |
|---|---|---|---|
| 1 | Where floats come from | **Vite dev middleware in TS**, range-reads S3, pure decoder, disk cache | Python prep step (a second language for one decoder); browser-only decode (no shared cache yet) |
| 2 | Who draws | **WebGPU overlay above Aladin**, transparent premultiplied, overlay-only | Aladin FITS HiPS (no N-filter mix, no recipe); keeping the Aladin PNG path as fallback (two renderers) |
| 3 | Colour model | **N layers of {coadd, colour}, from the chart's mix slice** | R/G/B triple (caps NASA's 7-filter mixes at 3) |
| 4 | Default colour | **A: spread hues over the mix (`chromaticColors`)**, overridable per filter from the chart's dropdown | B fixed hues and C groups ship as presets |
| 5 | Normalisation | **Auto per filter from stats pooled over every coadd seen this session, then one shared stretch, gain on top**; pooled from level 2 (1200 px) | Per-tile percentiles (seams); pooling over the current plan only (a skycell recolours when the box grows); one black point for all filters (colour casts) |
| 6 | Pipeline shape | **Recipe = typed steps in a fixed order, toggled and tuned; presets = named recipes** | Hard-coded pipeline with a settings object; reorderable steps (needs a shader generator) |
| 7 | Float sampling | **r32float + explicit `unfilterable-float` layout + `textureLoad` + NaN-skipping manual bilinear** | `float32-filterable` (≈ 59 % on Safari; still bleeds NaN) |
| 8 | Seams | **Fixed crop to the 4800-px core + match neighbours**: per-tile offset from median(A−B) over the overlap strip, as a uniform (spike: offsets are measured, not zero) | Feathering overlaps (needs the weight block); per-tile sky subtraction (removes real diffuse light) |
| 9 | Projection sync | **WGSL AIT in the vertex shader, drawn from a rAF loop registered after `A.aladin()`** (overlay spike: 0 stale frames, ≤ 0.32 device px from Aladin) | CPU `world2pix` + per-chunk homography (superseded); Aladin events + rAF (1 stale frame per drag start, once 164 px over ~8 frames); a rAF registered before Aladin's (1 frame late on wheel) |
| 10 | Cold placeholder | **Each mixed filter's MAST preview, decoded to grey, as a low-res layer in the same GPU mix** | A per-cell CPU composite (a second colour path); a blank cell for minutes |

## Ground preparation

Checked with `refactor-ground` (owner signed off in ask Cx9A). **float-tiles builds on `feat/filter-chart`** and rebases onto it. That branch carries:

1. **The three float prep commits**, cherry-picked from `feat/float-tiles` (`290d743`, `1272406`, `0c48fe3`): one selector resolves the area's colours, taking coverage as an argument; the plan names coadds (`CoaddRef = { program, fileSetName }`, `previewUrl(coadd)` in `services/buildTile/utils/`, `mosaicSignature` signs refs); display settings reach the sky as one row (`followDisplaySaga` + `DISPLAY_WRITERS` push `selectMosaicDisplay` → `MosaicDisplay`).
2. **The mix slice**: the filters in the mix plus an optional per-filter colour override (`Vec3`; absent = auto via `chromaticColors`). `PlannedTile` carries N layers `{ coadd: CoaddRef; colour: Vec3 }`, drawn by an interim CPU weighted compose of the PNG previews; a per-band colour dropdown sits in the panel; the R/G/B override and its bridge are gone.

This spec consumes that slice and does not redefine it. `chromaticColors` (sRGB weights) is the one colour function; the GPU linearises its output.

**How the feature grows that ground** (phase 2; no half-rename survives the PR):
- `PlannedTile.layers` drops `colour`: colour becomes a render uniform in `MosaicDisplay`, so a colour pick never restarts the plan (*controller's call*: colour in the plan was right only while the CPU compose baked it). `CoaddRef` moves to `packages/data/src/@types/levels/`, so the manifest and the plan share it. `previewUrl` moves to `services/previewCache/utils/` when `buildTile` goes, since `previewCache` is then the only preview fetcher.
- `MosaicDisplay` grows into the full render row (contract below); `selectMosaicDisplay(state, mix)` moves to `store/@global/selectors/` because it reads recipe, mix and measured facts; `DISPLAY_WRITERS` gains the recipe's render actions, the mix's colour actions and the measured-fact actions; the adapter call becomes `overlay.setDisplay`.
- The chart's dropdown shows the effective colour: the override, else the recipe's colour for that filter (`layerColours`), so under preset B or C "auto" means the preset's colour (*controller's call*: one answer to "what colour is this filter").
- `SagaContext` gains `mosaicOverlay`, `levelSource` and `recipeFiles` (persistence).

**Amendments since sign-off** (later rulings win): stretch lives in the recipe's `stretch` step, per-filter gain in `normalise.perFilter`, opacity in `display`, so the mix slice holds no stretch. "Offsets zero unless measured": the spike measured them, so `background` is a real step, on in every preset. "Pooled coarse-level stats": p99.5 drifts +35 % at 79 px but +2.5 % at 1250 px, and p99.9 does not survive binning, so stats pool from level 2 (1200 px) and `normalise.high` stops at 99.5. D11 (owner ruling, 2026-12-13): the recipe owns the mix, and the mix slice is gone; see "Phase D addendum: the recipe owns the mix".

**Growth after prep:** pure ASDF decode + pyramid in `packages/data`; the levels and recipes dev plugins (`apply: 'serve'`); `services/gpu` (skymap `initGpu`); `services/mosaicOverlay` + WESL (the spike's AIT ported); `services/levelSource`; the recipe registry and slice; the editor components; the preview decode from `feat/v0-task8` (`b96c034` reads previews through MAST's afmhot, `previewValue`; `3db8927` masks no data as white joined to the edge, `noDataMask`), cherry-picked and reviewed on the way in, since neither has been reviewed.

**Deleted in phase 2, so old and new never stand side by side:** `services/skyAdapter/layers/mosaicLayer.ts` (+ constants, test, `MosaicLayer`, `PlacedImage`), the chart's interim CPU compose (`composeChannels` or its successor, + tests), `services/buildTile/`, `utils/mosaic/skycellWcs.ts` (+ test) and `WcsHeader`, `MosaicTile`, `RgbaImage`, `MOSAIC_TILE_PX`, `SkyAdapter.showMosaic|setMosaicOpacity|clearMosaic`, `flushBatchSaga`, `tileWorkerSaga`, `buildMosaicSaga`, `opacityChanged`. Kept: `previewCache`, `previewUrl` (moved), `PREVIEW_CORNER_ORDER`, `NODATA_BYTE` (`noDataMask` reads it), `MAX_MOSAIC_SKYCELLS` (64, previews); new `MAX_FLOAT_SKYCELLS` (16).

## The recipe

Steps run in a **fixed order**; they toggle and tune, never reorder. A recipe lists each kind at most once and may omit optional ones.

**Prep is fixed** and is not part of the recipe: source (the coadd's science array, block 0) → mask (non-finite = no data; verified, no data is NaN) → crop (100-px border, 5000 → 4800 core) → bin (NaN-aware 2×2 mean, NaN only where all four are NaN). The editor shows these as a constant list of read-only rows, `PREP_ROWS` (*controller's call*: a step nobody can edit is a label, not data; when prep becomes editable its steps join `steps` with registry defaults, no version bump).

| # | Kind | Required | Params | Default (preset A) |
|---|---|---|---|---|
| 1 | `background` | no | none: match neighbours (per-tile offset from the overlap strips) | on |
| 2 | `normalise` | yes | `low`, `high` percentiles (high ≤ 99.5); `perFilter` overrides | 5, 99.5 |
| 3 | `stretch` | yes | `curve`, `black`, `white` (to 100, log: 1 is the high percentile), `softness` (normalised units) | asinh, 0, 20, 0.15 |
| 4 | `colour` | yes | `mode` + its params | hues (D11; was spread) |
| 5 | `combine` | yes | `mode` | lupton |
| 6 | `display` | yes | `gain`, `opacity` | 1, 0.8 |

- **`background` matches neighbours** (spike facts: neighbours share `crval`, their `crpix` differ by exactly 4800, so they meet in a 200-px strip at integer offsets. Where they differ, A−B is one constant per pair, 0–0.03 MJy/sr: ≈ 1σ per pixel, 3–5σ at coarse levels). The build keeps each coadd's overlap strips before the crop, binned 8× (an *edges* file; 8 divides 4800, so binned strips stay aligned). The client takes median(A−B) per neighbour pair in the plan and solves one offset per tile, least squares with zero mean per connected group. Pure utils: `neighbourPairs(manifests)`, `pairOffset(edgesA, edgesB, side)`, `solveOffsets(pairs)`. It is a render step (*controller's call*: a per-tile scalar is a uniform, so toggling is instant, and each tile's cache stays a pure function of its source file).
- **`normalise`** maps each filter's pooled `[p_low, p_high]` to `[0, 1]`; `perFilter[f].sky|spread` (MJy/sr) replace the measured values; `perFilter[f].gain` multiplies after.
- **`colour`** gives each mixed filter an sRGB `Vec3`. Since D11 the colour lives on the recipe's mix entry: `hues` draws an entry's colour, and an entry without one takes `chromaticColors` over the mix (one filter: white, so it draws grey to white). Filters sharing a colour form a group (*controller's call*: C's groups are B's per-filter colours with repeats, so one mode serves both). `colormap` ignores colours. (Before D11: `spread` and `fixed` modes, and a per-filter override in the mix slice.)
- **`combine: 'lupton'`** accumulates linear colour, stretches mean intensity and rescales by the same ratio, so stars keep colour (research, astropy `make_lupton_rgb`). The channels scale from `black`, not 0, so a black below the sky lifts a pixel whose mean is negative. **`'add'`** stretches each layer, then sums (NASA / Pixel Clarity style).
- **Resolve** (*controller's call*: a missing filter must not draw a seam): one global set of layer weights, linearised and white-balanced over the mix (each RGB component sums to 1 over the mixed filters, so a flat spectrum reads white and adding a filter doesn't brighten). Per pixel, the accumulated colour is divided by the summed weight (mean of its RGB) of the layers with a finite sample, so a cell or saturated core missing a filter shifts hue but never darkens. No per-cell rebalance.
- **`colormap`** is valid only with `combine: 'add'`; its input is the alpha-normalised mean of the stretched layers; the validator rejects colormap + lupton (*controller's call*: lupton's colour ratio has no meaning for a single-channel map).
- Starting numbers are tuned by eye in phase 2 and measured against NASA press images (look round 1): low p5 keeps the sky dark grey instead of clipping half the field to black, and white 20 (about p99.99) keeps galaxy cores under white. The presets carry them.

**Presets** are recipe JSON files in `packages/explorer/src/recipes/presets/`, tracked in git, imported statically and parsed at load. All share `normalise` and `display`, `background` on:

| Preset | `stretch` | `colour` | `combine` |
|---|---|---|---|
| A Spread hues (default) | asinh | `spread` | lupton |
| B Fixed hues | asinh | `fixed`: one colour per filter by log wavelength, F062 hue 240° … F213 0° | lupton |
| C NASA Carina | asinh | `fixed`: blue F062+F087, green F106+F129, red F158+F184+F213 | lupton |
| MAST-like | linear; `normalise` 2 → 98 | `colormap` afmhot | add |

Spread and Fixed hues use low p5, white 20 and softness 0.15; NASA Carina low p2, white 20 and softness 0.05 (a nebula fills the field, so its sky sits lower). Phase D supersedes the Carina row and adds three NASA presets (see Phase D, Presets). MAST-like uses pooled stats, so it shows MAST's stretch character without MAST's seams.

## Contracts

`type` aliases only; one type per file under `@types/<area>/`; filenames = type names. Recipe types live in `packages/shared/src/@types/recipe/`, so the middleware and the explorer read one definition.

```ts
type FilterId = string;                         // 'F158'
type Recipe = { version: 2; id: string; name: string; updatedAt: string; mix: MixLayer[] | null; steps: Step[] };   // version 2: D11; null = the area's default three
type MixLayer = { readonly filter: FilterId; readonly color?: Vec3 };   // sRGB 0–1; no `color` key = the colour step's hue
type Step = BackgroundStep | NormaliseStep | FadeStep | StretchStep | ColourStep | CombineStep
  | LuminanceStep | ToneStep | SaturationStep | DisplayStep;   // Phase C adds fade, Phase D the optional three
type StepKind = Step['kind'];
type BackgroundStep = { kind: 'background' };                  // match neighbours; offsets are measured, not authored
type NormaliseStep = { kind: 'normalise'; low: number; high: number; perFilter: Record<FilterId, FilterNormalise> };
type FilterNormalise = { sky?: number; spread?: number; gain?: number };
type FadeStep = { kind: 'fade'; k: number };                   // σ
type StretchStep = { kind: 'stretch'; curve: 'asinh' | 'linear' | 'log'; black: number; white: number;
  softness: number; soften: 'fixed' | 'noise'; noiseSigmas: number };
type ColourStep = { kind: 'colour' } & ColourMode;
type ColourMode =
  | { mode: 'hues' }                                            // an entry's colour, else chromaticColors over the mix
  | { mode: 'colormap'; map: 'afmhot' | 'grey' };
type CombineStep = { kind: 'combine'; mode: 'lupton' | 'add' | 'screen' };
type LuminanceStep = { kind: 'luminance'; filter: FilterId; amount: number };
type ToneStep = { kind: 'tone'; contrast: number; curve: number[] };      // five knots at L = 0, ¼, ½, ¾, 1
type SaturationStep = { kind: 'saturation'; saturation: number; vibrance: number };
type DisplayStep = { kind: 'display'; gain: number; opacity: number };
```

**Registry** (`STEP_REGISTRY: { [K in StepKind]: StepDef<K> }`): the editor and the validator read it, so adding a step is one entry plus its shader code.

```ts
type StepDef<K extends StepKind> = {
  kind: K; order: number; required: boolean; label: string;
  defaults: Extract<Step, { kind: K }>; fields: FieldSpec[];
  summary: (step: Extract<Step, { kind: K }>) => string;      // the collapsed row's text
};
type FieldSpec =
  | { type: 'number'; key: string; label: string; min: number; max: number; step: number; scale: 'linear' | 'log'; unit?: string }
  | { type: 'choice'; key: string; label: string; options: { value: string; label: string }[] }
  | { type: 'filterNumbers'; key: string; label: string; field: keyof FilterNormalise };
type RecipeIssue = { step: number | null; message: string };   // reader's words, shown beside the cause
```

Pure utils (one per file): `parseRecipe(json: unknown): Recipe | RecipeIssue[]` (unknown version or kind, or colormap + lupton → issues, the file untouched; a missing param → registry default, so adding params needs no version bump; a breaking change bumps `version` with one migration); `layerColours(colour, mix, luminance): Record<FilterId, Vec3>` (sRGB; `hues` delegates to `mixColors`; the chart's dropdown reads it too); `balanceWeights(colours): Record<FilterId, Vec3>` (linearise, white-balance; Phase D: one entry per colour group, `Vec3[]`); `mosaicDisplay(recipe, mix, stats, offsets): MosaicDisplay` (the body of `selectMosaicDisplay`).

**Level wire format.** A coadd's core (4800 px after crop) is binned into levels 0–5 (4800 … 150 px, exact halvings) and cut into chunks of at most 600 px: 8×8 chunks at level 0, 4×4, 2×2, then one each for levels 3–5 (*controller's call*: 600 = 4800/8 keeps every chunk 1.4 MB and lets deep zoom fetch only what is on screen). Each chunk carries a 1-px gutter from its neighbours (NaN past the core) so the manual bilinear needs no cross-texture taps.

| Offset | Type | Field |
|---|---|---|
| 0 | 4 × ASCII | magic `RXL1` |
| 4 | u32 LE | width, gutter included |
| 8 | u32 LE | height, gutter included |
| 12 | u32 LE | gutter px per side (1) |
| 16 | f32 LE × width × height | MJy/sr, row-major, row 0 = array row 0 (FITS y = 1, south); NaN = no data |

Disk holds exactly these bytes; the middleware gzips on the wire when the browser asks (*controller's call*: the browser decodes `Content-Encoding` itself; float16 deferred until measured).

```ts
type CoaddRef = { program: number; fileSetName: string };      // as landed in prep 2, moved to packages/data
type ChunkKey = { fileSetName: string; level: number; cx: number; cy: number };
type TanWcs = { crval: Vec2; crpix: Vec2; cd: Mat2 };          // degrees; crpix 0-based on the cropped core
type Histogram = { min: number; max: number; counts: number[] }; // fixed bins on asinh(v); mergeable by adding counts
type LevelManifest = {
  format: 'rx-levels'; version: 3; coadd: CoaddRef; filter: FilterId;
  corePx: number; chunkPx: number; gutterPx: number; levels: number;
  wcs: TanWcs; histogram: Histogram;                            // level 2 (1200 px): p99.5 within ~3 % of full res
  edgeBin: number;                                              // 8: overlap strips binned 8x, see the edges file
  sigma: SigmaGrid;                                             // Phase C: each level's sky noise
};
type LevelChunk = { key: ChunkKey; width: number; height: number; gutter: number; data: Float32Array };
type GreyImage = { width: number; height: number; data: Float32Array };   // a decoded preview, 0–1, NaN = no data
```

**Dev endpoints** (levels plugin, `/levels`; recipes plugin, `/recipes`; both `apply: 'serve'`, two plugins for two concerns):

| Request | Answer |
|---|---|
| `GET /levels/:program/:fileSetName/manifest.json` | `LevelManifest` once built; otherwise starts the build and answers 202 + `Retry-After` |
| `GET /levels/:program/:fileSetName/:level/:cx_:cy` | one chunk, `application/octet-stream`; 404 until the manifest exists |
| `GET /levels/:program/:fileSetName/edges` | the four overlap strips, each 200 × 5000 px binned 8× to 25 × 625; `RXL1` layout, 625 wide × 100 tall, rows in order x-low, x-high (transposed), y-low, y-high |
| `GET /recipes` · `PUT /recipes/:id` · `DELETE /recipes/:id` | user-saved recipes as `Recipe` JSON |

- **Manifest protocol** (*controller's call*: a request held open for minutes would pin one of the browser's ~6 HTTP/1.1 connections per origin): the client polls a 202 with backoff from `Retry-After`. The manifest is written last, so its presence means the chunks and edges exist.
- **Disk:** `<main checkout>/.data-cache/levels/<fileSetName>/manifest.json` (shared by every worktree), `…/edges.f32`, `…/L<k>/<cx>_<cy>.f32`, gitignored. The cache is unbounded in dev; `npm run cache:clear -w @roman-explorer/data` empties it and the server logs its size at start (*controller's call*: eviction is middleware code and tests a dev cache doesn't need). User-saved recipes: `packages/data/recipes/saved/<id>.json`, gitignored.
- **Build:** range-read the file's tail and parse its `#ASDF BLOCK INDEX` for block 0's offset (a real coadd's YAML head runs past 2 MB), parse the block header, range-read `used_size` bytes, decode `[u32 BE len][u32 LE raw size][lz4]` chunks (verified framing), cut the edge strips, crop, bin, chunk, histogram, write. In-flight builds dedupe per coadd; at most 3 run at once, in process (*controller's call*, spike-measured: the fetch takes ~4.7 s at ~14 MB/s while decode takes 60 ms and the pyramid 109 ms, so a worker pool buys nothing yet). A client abort does not cancel a build (*controller's call*: the build warms the cache for the next look).
- **Pure parts** (`packages/data/src/utils/asdf/`, `utils/levels/`): `findFirstBlock`, `parseBlockHeader`, `parseAsdfTree` (shape + TAN WCS from `roman.meta.wcs`), `decodeLz4Chunks`, `cutEdges`, `cropCore`, `binLevel`, `chunkLevel`, `levelHistogram`, `mergeHistograms`, `histogramPercentile`, `encodeChunk`, `decodeChunk`. The I/O (range reads, files) lives in the plugin folder. Left to the builder: own lz4 block decoder or `lz4js`; the `yaml` package for the tree.

**Overlay API** (`services/mosaicOverlay/createMosaicOverlay.ts`):

```ts
type OverlayHost = { insertCanvas(canvas: HTMLCanvasElement): void; readView(): OverlayView };   // from the adapter
type OverlayView = { centre: Vec2; fovDeg: number; rotationDeg: number; size: Vec2; dpr: number };  // size in CSS px
type MosaicOverlay = {
  setScene(scene: OverlayScene): void;              // what to draw; drops textures outside it
  uploadLevel(chunk: LevelChunk): void;             // r32float, writeTexture
  uploadPreview(cell: string, filter: FilterId, grey: GreyImage): void;   // the cold placeholder, r32float
  evict(keys: ChunkKey[]): void;
  setDisplay(display: MosaicDisplay): void;         // uniforms only, never an upload
  clear(): void;
  destroy(): void;
};
type OverlayScene = { cells: SceneCell[] };
type SceneCell = { name: string; corners: Vec2[]; coadds: SceneCoadd[] };   // corners: full 5000 px, from the index
type SceneCoadd = { filter: FilterId; ref: CoaddRef; wcs: TanWcs | null };  // null until its manifest arrives
type MosaicDisplay = {                              // prep 3's one row, grown
  layers: LayerParams[];                            // one per mixed filter, any number
  groupWeights: Vec3[];                             // linear, balanced over colour groups; index = LayerParams.group
  stretch: Omit<StretchStep, 'kind'>; combine: CombineStep['mode']; colormap: 'afmhot' | 'grey' | null;
  offsets: Record<string, number>; fade: number | null; gain: number; opacity: number;   // offsets: fileSetName → MJy/sr, {} when background is off
  luminance: number;                                // the luminance step's amount; 0 absent or unmixed
  tone: ToneParams; saturation: Omit<SaturationStep, 'kind'>;   // identity when absent
};
type LayerParams = { filter: FilterId; group: number | 'luminance'; sky: number; spread: number; gain: number;
  measured: boolean; sigmas: number[] };            // sigmas: pooled σ per level, MJy/sr
type ToneParams = { contrast: number; curve: number[]; tangents: number[] };   // tangents: monotoneTangents of curve
type GpuStatus = 'pending' | 'ready' | 'unsupported' | 'lost';
```

`createMosaicOverlay(host): Promise<MosaicOverlay>` rejects when WebGPU is missing; `SkyViewContainer` creates it after the adapter has run `A.aladin()`, sets the context and dispatches `gpuStatusChanged`.

**Store slices** (`@types/store/`; the mix slice is the chart's):

```ts
type RecipeState = { current: Recipe; saved: Record<string, Recipe>; disk: DiskStatus; diskReason: string | null; issues: RecipeIssue[] };   // current.id names its source
type DiskStatus = 'unknown' | 'saving' | 'saved' | 'unreachable' | 'failed';
type MosaicState = MosaicProgress & {
  status: 'idle' | 'capped' | 'previewsOnly' | 'loading' | 'ready'; gpu: GpuStatus;
  stats: Record<FilterId, Histogram>; pooled: string[];     // fileSetNames merged this session; grows only
  offsets: Record<string, number>;                          // solved over the plan's edges
};
```

- **Actions:** `recipeChosen(id)`, `stepPatched({ kind, patch })`, `stepEnabled({ kind, on })`, `stepReset(kind)`, `recipeSaved()`, `recipeSavedAs(name)`, `recipeDeleted(id)`, `recipeRestored(recipe)` (undo), `libraryLoaded`, `diskStatusChanged`; `statsMeasured`, `offsetsMeasured`, `gpuStatusChanged`, `mosaicProgress` (throttled: a run's start, manifests, edges, failures, coarse-level arrivals, and a finished run wanting again).
- **Saving** (*controller's call*: no name collisions, no surprise copies): Save overwrites the user-saved recipe `current` came from (same random id, new `updatedAt`); Save as… creates a new random id; presets are read-only, so from a preset only Save as… shows.

## Store, sagas and services (intent.md)

| Thing | Layer | Home | Single writer → reader |
|---|---|---|---|
| Current recipe (its mix included, since D11), saved recipes | Intent | `recipe` slice | actions → selectors |
| Layer colours, render params, percentiles, "modified" | Derived | selectors (`selectMosaicDisplay`, `selectIsModified`) | nobody → overlay, panel, chart dropdown |
| Pooled histograms, neighbour offsets, progress, GPU status, disk status | Measured facts (descriptors) | `mosaic`, `recipe` slices | one saga each → selectors |
| Float chunks, GPU textures, preview images, live view | Resource | `levelSource`, `mosaicOverlay`, Aladin | services; sagas orchestrate |

*Controller's call*: pooled histograms and solved offsets are dispatched as measured facts (≈ 40 KB of manifest per coadd, most of it the 16 384-bin histogram; one number per tile), so percentiles and the display row stay pure selectors over the store, and the chunks never enter it.

- **`mosaicSaga`** (store/mosaic): writers = selection, cache merges, and the recipe's `MIX_WRITERS` (since D11). Signature = cells + mixed filters, so a render edit or colour pick never restarts it. On change: `setScene`, previews for every cell × mixed filter, then `streamLevelsSaga` when the plan has at most 16 cells (`previewsOnly` above that, `capped` above 64).
- **Previews:** `previewCache` fetches each `_preview.png`; `previewValue` inverts afmhot and `noDataMask` marks white joined to the edge as NaN; `uploadPreview`. A preview draws in its cell × filter until that filter's float level is drawable there, stretched like the floats. Its values are its own coadd's 2–98 % stretch, so once that coadd's manifest (and so its level-2 histogram) is known, its sky and spread are re-expressed per cell in preview units, tile offset included, and it lands on the shared float normalisation with no seam and no jump when the floats replace it. Before the manifest arrives, and in previews-only mode (17–64 cells), constants measured from NGC 2862 F158 stand in, and MAST's per-file seams can show. It covers the full 5000 px, so it is cropped to the core like the floats (UV inset 100/5000).
- **`streamLevelsSaga`**: on scene or view events, `wantedChunks(scene, view)` (pure: cells in view, the coarsest level whose pixels are at least as fine as the screen's, coarse before fine, centre outwards) → fetch through `levelSource` → `uploadLevel`; LRU eviction by a chunk count. One prioritised queue: manifests and edges at most 2 in flight (polling 202s with backoff), chunks at most 4, a coadd's chunks only after its manifest; unwanted in-flight requests aborted (*controller's call*: 2 + 4 stays within the browser's 6 connections per origin, leaving none starved). Explicit run state object, as `MosaicRun` is today.
- **`measureSaga`**: on each manifest whose coadd is not in `pooled`, merge its histogram into its filter's → `statsMeasured` (stats never shrink on a selection change); on each edges file, re-solve the plan's offsets → `offsetsMeasured` (both throttled). Floats for a filter draw once its stats exist; until then its preview stands in.
- **`followDisplaySaga`** (prep 3, grown): on `DISPLAY_WRITERS`, `selectMosaicDisplay` → `overlay.setDisplay`. The only path from a render edit to the GPU.
- **`recipePersistenceSaga`** (store/recipe): hydrate on start from localStorage and `GET /recipes`, newest `updatedAt` wins per id (*controller's call*: disk and browser both stay usable alone); write `current` to localStorage on change (debounced); save and delete go to both, then `diskStatusChanged`.
- **Projection** (port of the spike's `overlay.wgsl`): each chunk or preview is a small vertex grid whose unit vectors are computed on the CPU in f64 (TAN pixel → sky; preview: the index corners) and stored as f32 offsets from the cell's anchor. Per frame the CPU builds, in f64, the rotation taking the view centre to +x with Aladin's roll applied to the sphere (a 2D screen rotation is 15 px off at fov 60°) and each anchor's view vector; the vertex shader adds the offset and projects with the algebraic AIT (Metal's f32 `atan2`/`asin` drifted 0.87 px at fov 0.25°). AIT only: the app's projection is fixed (`SKY_PROJECTION`).
- **Drawing:** per chunk × layer, accumulated additively into an `rgba16float` target (`add`: stretched × weight; `lupton`: normalised × weight; plus the weight sum of finite samples for the resolve); a resolve pass divides by that sum, applies Lupton, colormap, gain, opacity, sRGB encode, premultiplied out. No-data stays transparent, so Aladin shows through. Per cell × filter only one level draws: the finest whose visible chunks are all resident, else the preview (`drawableLevel`, pure), so parents never double-count. Skymap patterns: `initGpu` drop-and-clamp, premultiplied canvas, WESL `?static`, dynamic-offset uniforms.
- **Frame loop:** a `requestAnimationFrame` loop started after `A.aladin()` reads `host.readView()` each frame and draws only when the view, scene, textures or display changed (spike: 0 stale frames). The overlay never subscribes to Aladin events: `aladin.on` keeps one callback per event, and `watchView` holds them.
- **Placement:** the canvas is inserted before `aladin.view.catalogCanvas` (no z-index), `pointer-events: none`, sized from `aladin.view.width/height` × `devicePixelRatio` (Aladin floors its div size). Outlines, hover and the selection box stay on top.

## UI

**Place.** Everything sits in the existing area panel: the filter chart (with its per-band colour dropdown) on top, then the recipe row, the exposure controls, status, and a collapsed **Steps** section. Without a selection there is no float image, so there is nothing to tune.

**Layouts considered:** (a) a section in the area panel, steps as an accordion; (b) a second panel at the left edge, opened from the area panel; (c) a sheet over the sky. **Picked (a):** one panel for one job, with no second layout at 400 px. (b) puts two panels on one job and they collide at 400 px; (c) is a modal over the content without data at risk.

```
┌ Area · 12 skycells ──────────────── Close ┐
│ [filter chart: click a band to mix it]    │
│ Programs 1020 · 1.6 ks per filter         │
│ Recipe [Spread hues ▾] Modified · Reset   │
│        Save · Save as…                    │
│ Black    ──●──────   White   ───────●──   │
│ Softness ─●───────   Opacity ──────●───   │
│ Building 5 of 36 tiles · previews shown   │
│ ▸ Steps                                   │
└───────────────────────────────────────────┘
  ▾ Steps
  Prepare · fixed
     Source      science array
     Mask        no data is transparent
     Crop        100 px border · 4800 core
     Bin         2×2 mean
  Render · instant
   ✓ Background  match neighbours · 4 offsets
   ✓ Normalise   p5 → p99.5              ›
   ✓ Stretch     asinh · soft 0.15       ›   ← one row open at a time
     Curve [asinh|linear|log]  Black ─●─  White ─●─  Softness ─●─   Reset step
   ✓ Colour      spread                  ›
   ✓ Combine     shared intensity        ›
   ✓ Display     gain 1 · opacity 0.80   ›
```

- **Recipe row:** native `<select>` with groups "Presets" and "Saved". "Modified" shows (text, not only colour) when `current` differs from its source; "Reset" returns to the source. "Save" shows only for a modified user-saved recipe. "Save as…" opens an inline name field: Enter saves, Escape cancels, the typed name is kept on a click away. A saved recipe can be deleted from the row; the status line then shows "Deleted · Undo" (`recipeRestored`), with no confirmation dialog.
- **Exposure controls** are not new state: a constant list of `(kind, key)` pairs (stretch black, white, softness; display opacity) rendered by the same field components as the editor.
- **Step editor:** render rows from the registry, under the read-only `PREP_ROWS`. Optional steps have a checkbox; a required step shows a tick, no control. The open row shows its `FieldSpec` fields and "Reset step". `normalise` lists the mixed filters with measured sky/spread (dim, `tabular-nums`) and an override and gain per filter. `colour` switches mode (Filter hues, Colour map); a filter's colour is picked on its band (D11). Escape collapses the open row, then the section.
- **Save status** (`role="status"`, beside the recipe row): "Saved" · "Saving…" · "Saved in this browser only, dev server unreachable" · "Not saved: <reason>". Parse issues (`role="alert"`) name the step and the fix.
- **States:**
  - No selection: no panel.
  - Empty mix: "Pick a filter in the chart".
  - One filter: grey to white.
  - Loading: progress in words; previews stand in, in the mix's colours, replaced per filter as floats arrive.
  - Partial: a cell lacking a mixed filter draws without it (hue shifts, brightness holds).
  - 17–64 skycells: previews only, each levelled from its own sky, "Select 16 skycells or fewer for full resolution · previews shown".
  - Capped (over 64): as today.
  - Failed tiles: "2 tiles failed · Build again" (the whole area starts again).
  - No WebGPU: "Colour previews need WebGPU. Open this page in Chrome or Edge." in place of the controls.
  - GPU lost: "Colour previews stopped · Reload page".
  - Production build (no middleware): previews only, "Full resolution needs the dev server · previews shown".
  - Longest content: every step open in turn, 8 filters.
- **Widths:** 1728 and 400. At 400 the panel reflows as today, sliders take the full width, and every target is ≥ 24 px. Screenshots of every state at both widths before commit (ui-ux "Before you commit").

## Testing (testing.md: only what can break)

- **Decoder, against fixtures:** `findFirstBlock` and `parseBlockHeader` on a synthetic ASDF head; `decodeLz4Chunks` on a small multi-chunk fixture with known floats (framing contract); `parseAsdfTree` WCS pinned to an astropy reference value for one real header (the reference's crpix-origin warning).
- **Hand-computed:** `binLevel` (4×4 → 2×2 with NaN, an all-NaN block stays NaN); `cropCore`; `chunkLevel` gutter (equals the neighbour's edge, NaN past the core); `pairOffset` on two strips that differ by a known constant; `solveOffsets` on a 3-tile chain with hand-solved offsets; `histogramPercentile` on a small set. `previewValue` and `noDataMask` keep the tests their commits bring.
- **Properties:** `decodeChunk(encodeChunk(x))` round-trips NaN; percentiles of `mergeHistograms(a, b)` equal those of one histogram over both sets; `solveOffsets` result has zero mean per group and leaves identical neighbours at 0; `balanceWeights` sums to white for any mix; an override beats every colour mode in `layerColours`; `drawableLevel` never yields two levels for one cell × filter; `wantedChunks` level choice at its `≤` boundary (a classifier), coarse first, nothing out of view.
- **Persisted format:** every preset parses; an unknown version or kind, or colormap + lupton, returns issues; a missing param takes its default (keep-rule: on-disk contract).
- **Sagas with fakes:** a render edit or colour pick calls `setDisplay` and fetches nothing; a re-seen coadd is not merged twice and a smaller selection keeps the stats; a corrupt localStorage entry leaves the presets and reports an issue; an unreachable server still saves locally and says so; Save keeps the id, Save as… makes a new one.
- **Middleware with a fake range reader and a temp dir:** a cold manifest answers 202, then 200 once built; a second request is served from disk with no read; two concurrent requests build once; a fourth build waits; an aborted request still finishes its build.
- **GPU:** one headless check on real WebGPU (GPU flags per project memory, renderer logged): a 2×2 texture with one NaN reads back the renormalised bilinear and transparency where all taps are NaN; projected skycell corners land within 0.5 device px of Aladin's `world2pix` across fov 2° → 0.01° and a rotation (the spike's check). Not in CI.
- **Not tested:** registry entry lists, preset values, component layout, type shapes.

## Phasing (one PR on top of `feat/filter-chart`)

| Phase | Lands | Running thing |
|---|---|---|
| 0 | Rebase onto `feat/filter-chart` (prep commits + mix slice); cherry-pick `b96c034`, `3db8927` | the chart's app, suite green |
| 1 | Pure decoder and pyramid, chunk codec, histograms; edges; levels plugin with disk cache, 202 protocol, `cache:clear` | `curl` a manifest (202, then 200) and a chunk for an NGC 2862 coadd; second call instant |
| 2 | `services/gpu`, overlay with WGSL AIT and the frame loop, previews in the GPU mix, `streamLevelsSaga`, `measureSaga` (stats + neighbour offsets); preset A as the only recipe, already in its final JSON format; no-WebGPU notice; **Aladin PNG path and CPU compose deleted** | select NGC 2862: one seamless colour image streaming coarse to fine |
| 3 | Registry, `parseRecipe`, presets B, C, MAST-like; `recipe` slice; persistence saga; recipes plugin | switch presets; a stretch edit is instant; reload keeps the recipe |
| 4 | Recipe row, exposure controls, step editor, save, save as, delete, undo; every UI state | screenshots at 1728 and 400 |
| 5 | `comment-audit`, `deletion-audit`, `feature-done`; ADRs for the overlay (spike facts) and recipe-as-data | — |

Built per the v0 table: plan under `plan-style.md`, `entanglement-radar` over the plan, SDD execution, `create-component` for each component, `review: yes` on the decoder, sagas, projection and the cherry-picked preview decode.

## Risks

- **Cold cost.** Block 0 is ≈ 100 MB compressed (measured 2026-12-12: lz4 barely compresses the floats, `usedSize` 100 378 640 of `dataSize` 100 000 000; the spike's fetch took 4.7 s, ~99 % of build time). A 16-cell × 3-filter selection is ≈ 5 GB, about 6 minutes at ~14 MB/s, on a cold cache. Mitigations: visible-first priority, 3 builds at a time, previews stand in.
- **Disk.** ≈ 125 MB per coadd across all levels, unbounded; a full 16 × 3 selection is ≈ 6 GB. If it bites: cache levels 1–5 and rebuild level-0 chunks from a stored lz4 chunk index (chunks decode independently).
- **Aladin internals.** Placement and sizing read private `aladin.view` fields (`catalogCanvas`, `width`, `height`); an Aladin upgrade can move them. The GPU check above catches a projection drift.
- **Stats settle while loading:** pooled stats change as manifests arrive (never on a selection shrink). If it looks bad, freeze the stats once the visible cells are in.
- **Seams across visits or regions:** the spike measured same-visit neighbours only (offsets 0–0.03 MJy/sr, constant per pair). Pairs from different visits may need more than one constant; tiles in different projection regions don't align and are not matched.
- **Saturated cores** may be NaN in L3 (undocumented). They would draw as holes and can't be told from no data without the weight block.
- **Lupton under N layers** may look flatter than NASA's hand-layered images (research). The `add` mode and presets let us compare.

## Phase C: noise from the data, checksums on download

**Owner rulings (2026-12-12, revised).** Two optional render steps use a noise level σ measured from the science array itself: a noise-aware stretch and an S/N fade. Every block the build reads is checked against its header's MD5. No extra array is fetched (err and weight would cost another ≈ 100 MB each, and the network is the bottleneck). The weight-0 mask is dropped because no-coverage pixels are already NaN. There is no depth or context view.

**Where σ comes from.**
- The build measures a robust sky σ on a fixed **6 × 6 grid of cells per level** and stores it in the manifest. The cells are 800, 400, 200, 100, 50 and 25 px; every level divides exactly, so a level-5 cell still holds 625 pixels. *Controller's call:* every level side divides by 6, and a level-5 cell keeps 625 px, so clipping a crowded cell still leaves well over the 100-pixel minimum. The grid does not follow the chunk grid, which collapses to one chunk at levels 3–5 and would lose the depth changes inside a coadd at coarse zoom.
- **The estimator:** take the cell's finite pixels, subsampled on a fixed stride to at most 40 000. Iterate up to 5 times: median m, σ = 1.4826 · MAD, then drop pixels with |v − m| > 3σ, stopping early once nothing more is dropped. The answer is `null` when fewer than 100 pixels remain or σ is 0. Clipping removes sources, so what is left is the sky's noise.
- **How σ scales with binning.** The mean of n independent pixels has σ/√n, so a 2×2 bin would halve σ (σ_L = σ_0 / 2^L). Drizzled coadds correlate neighbouring pixels, so the real drop per level is smaller and unknown in advance. **Each level therefore stores the σ measured on its own pixels**, never a value derived from level 0. A test pins the estimator to the √n law on independent synthetic noise.
- **Manifest:** `LevelManifest` goes to `version: 2` and gains `sigma: SigmaGrid`. The store treats a manifest of any other version as absent, so a stale cache rebuilds on the next request; chunk files are unchanged. There are no new routes, no new trees and no new chunk planes.

```ts
type SigmaGrid = { cells: number; levels: (number | null)[][] };   // levels[k]: cells×cells row-major, row 0 = array row 0; MJy/sr; null = too few finite pixels
```

**Checksums.**
- `parseBlockHeader` reads bytes 38–53 as `checksum: Uint8Array | null`, where all zeros means none.
- The build hashes the block's `usedSize` bytes after the header (the compressed data) before decoding. A mismatch throws, and the existing "500 + reason once" path reports it. A block with no checksum builds and logs one line.
- Hashing ≈ 100 MB costs about 150 ms against seconds of download.
- *Controller's call:* verification is **always on**. It shows as a fixed prep row, "Verify · MD5 of every block read", and is not a recipe toggle. A recipe is render data that the server never sees, and a toggle would have to enter the cache key while changing nothing on screen.

**Recipe changes** (fixed order; steps come out in registry order):

| # | Kind | Stage | Change |
|---|---|---|---|
| 1 | `background` | render | none |
| 2 | `normalise` | render | none |
| 3 | **`fade`** (new, optional) | render | `k` (σ, default 2): `n *= smoothstep(0, k, (v − tileOffset − sky) / σ)`, so pixels below kσ go to sky (normalised 0) |
| 4 | `stretch` | render | gains `soften: 'fixed' \| 'noise'` (registry default `'fixed'`) and `noiseSigmas` (0.5–50, log, default 20). With `'noise'`, softness per pixel is `noiseSigmas · σ / spread` (normalised units): gain is an exposure on the filter, so the knee stays at the filter's own noise and gain acts as it does with fixed softness |
| 5–7 | `colour`, `combine`, `display` | render | none |

- *Controller's call:* the noise-aware stretch is a **stretch option, not a separate step**. Softness is one fact, so it gets one writer; a separate step that overrides `stretch.softness` would give it two.
- `FieldSpec` (number) gains `showWhen?: { key; equals }`, so the editor and the exposure controls show Softness under `fixed` and Sigmas under `noise`. Until the filter's σ is pooled, noise mode draws with Softness, so Softness shows and Sigmas shows disabled with its `disabledNote`, "needs float data · using Softness" (*coordinator ruling*: a control that does nothing says why).
- `StretchCurve` folds into `StretchStep['curve']`, because `packages/shared/src/@types/recipe/` is at the 12-entry cap and `FadeStep` needs the slot.
- A missing `soften` parses to `'fixed'`, so a user-saved recipe keeps its look. No version bump: per the existing policy, new params take their defaults.
- **Fade stays off** in every preset (it hides real faint light; the visitor opts in).
- **Noise softening goes on** in Spread hues, Fixed hues and NASA Carina. MAST-like stays `fixed`. *Controller's call:* it now costs no download, and making cells of unequal depth look alike is what the feature is for. `noiseSigmas` is 20 in the registry, Spread hues and Fixed hues: measured at NGC 2862 and Abell 3128, noise mode at 20σ lands within 0.01 sky L of the fixed look at softness 0.15, so previews, which draw with `softness`, look like the floats that replace them. (Phase D: all four NASA presets soften at noise, Carina and Galactic Centre at 7, Abell 3128 and Fornax A at 40, each with a `softness` tuned to match on previews.)

**GPU.**
- **One pooled σ per filter and level** (*coordinator ruling*, Phase C fix S1): the store pools the finite cells of every coadd's σ grid per filter and level when its manifest arrives (`poolSigma`, behind the same never-pooled-twice guard as the histograms), and `mosaicDisplay` hands each layer their medians (`sigmaMedians`, NaN where a level has none). The whole mosaic softens and fades by one number per filter, so no step appears where two cells meet; a per-cell σ differed by up to 1.5× across a boundary and drew one (seam-check, noise and fade modes).
- `packDisplay` writes two floats into each layer record, σ over the layer's MJy/sr spread so it is in the same normalised units as n: `stretchSigma` from level 0 (see Risks) and `fadeSigma` from the drawn level. A preview softens by the same pooled σ, so it looks like the floats that replace it, and draws no fade (`fadeSigma` NaN). NaN, or σ ≤ 0, falls back to `softness` and no fade. No σ texture, no extra binding: accumulate group 1 is the layer record and the values texture, as before.
- **Uniforms:** the display row gains `soften` u32, `noiseSigmas`, `fade` u32 and `fadeK` (32 → 48 B). The layer record gains `stretchSigma` @44 and `fadeSigma` @48 (still 64 B, under the 256-B stride).
- **Lupton** stretches the summed intensity in the resolve pass, so the per-pixel softness has to reach that pass. The accumulate pass writes a second target, `r16float`, holding Σ softness·mean(weight). The resolve pass divides it by the weight sum, which gives the weight-mean softness, and `stretch()` takes that softness as an argument. In fixed mode the target holds `display.softness` everywhere, so there is one code path with no branch on the mode.
- Taking the weight-mean of the layers' softness, rather than combining their σ in quadrature, overestimates the intensity's noise by up to √N; `noiseSigmas` absorbs that constant.

**The cold placeholder.** σ arrives with the manifest, before any chunk can draw, so a float chunk always has its filter's pooled σ, and previews soften by it too; they never fade. Noise mode falls back to `softness` only until a filter's σ is pooled (a production build with no level source, the first manifests not yet arrived), and the panel then shows Softness with Sigmas disabled (*coordinator ruling*).

**Testing** (only what can break):
- `robustSigma` by hand and on seeded Gaussian noise with outliers.
- The `sigmaGrid` cell layout and its null cells.
- The √n binning property.
- A checksum mismatch fails the build and writes no manifest.
- A v1 manifest rebuilds.
- `parseRecipe` defaults for the new fields.
- `poolSigma` and `sigmaMedians` by hand; the reducer pools a coadd's σ once.
- `packDisplay` offsets and the σ floats over the spread.
- GPU check `noise`: fade and noise softness against hand values, each reading σ from its own level; the resolve's Lupton reads the softness target and applies black first (`lupton-softness`, `lupton-black`).
- seam-check in fixed, noise and fade (k 2) modes over two fields: NGC 2862 under Spread hues and Carina under NASA Carina, each boundary in four stretches. In each stretch, a ramp across the line is fitted out first (one slope for both sides, an intercept per side, over sigma-clipped row means 6 px deep). The step between the intercepts must be ≤ 1σ, where σ is the rms of the clipped pixels. A gradient in the sky (a nebula crossing the line) passes, and a seam fails (*coordinator ruling*, Phase D fix wave: the check must not pass or fail on scene structure).

**Risks.**
- **A visible jump at each level swap.** A finer level's σ is larger than its coarser neighbour's (binning averages noise down), so the drawn level's softness rises when a finer level replaces a coarser one; measured 1.2–1.7 per step. The stretch therefore reads the filter's pooled level-0 σ, while the fade keeps the drawn level's, since that is the S/N test on the value drawn.
- **Very crowded cells.** In crowded fields, clipping leaves a σ biased high; the median over every pooled cell keeps a few such cells from moving the filter's σ, and a null cell simply adds nothing.
- **One σ hides depth changes.** A pooled σ softens a deep cell and a shallow one alike, so a shallow cell's noise shows a little more. The alternative, a σ per cell, drew a visible step wherever two cells of unequal depth met.
- **The pooled σ drifts with the session.** Like the histograms, it pools every coadd seen so far, so panning to new coadds of a filter can nudge its σ and the softness with it.

**Deferred:** err, weight and context arrays; a depth view; a σ from the err array if the data-estimated σ proves too coarse.

## Phase D: press-look steps

**Owner goals (2026-12-12):** seamless mosaics, and parity with NASA's press images ([research report](../../research/reports/Press%20image%20parity%20for%20Roman%20mosaics.md)). Phase C's fix wave already re-anchored the stretch (normalise low p5, white 20 on a 0.01–100 log range, softness 0.15, noiseSigmas 20) and fixed Lupton's black, which closed most of look round 1's gap. Phase D adds the report's remaining cheap, per-pixel steps: hue groups stretched as one, a Screen combine, an optional luminance layer, NASA's published Roman colour maps as presets with per-group gains, and finishing (contrast, a curve, saturation and vibrance in OKLab). All are render steps: uniforms only, nothing fetched, in the fixed order.

**Seamlessness invariant.** Nothing is computed per tile or per viewport. The only per-tile number stays the measured background offset; every other parameter is a global uniform from the recipe and the session-pooled `MosaicState.stats`/`sigmas`. No framebuffer reduction, no per-cell anchor, no auto-levels from what is on screen.

**Ground preparation** (`refactor-ground`; prep commits first):
1. `packages/shared/src/@types/recipe/` is at its 12-entry cap. The seven step types move to `recipe/steps/` (6 entries above, 10 in `steps/` after Phase D).
2. `packages/explorer/src/utils/recipe/` (11 entries) mixes the recipe *format* (parse, library, bake, summaries) with turning a recipe into GPU uniforms. The second concern moves to `utils/display/`: `mosaicDisplay`, `measuredRange` (becoming `measuredRanges`) and the `UNMEASURED_*` constants (`display.constants.ts`; `recipe.constants.ts` goes). Phase D's new pure helpers land there.
3. **Groups are the missing joint.** Every filter accumulates `weight · stretch(n)` in one pass, so a stretch can only run per filter (add) or on the shared intensity (lupton). Grouped stretch, Screen and luminance need a per-group sum *before* the curve. The accumulate pass therefore draws **one colour group at a time** into a group target, and a new composite pass stretches the group, applies its weight and blends it into the Phase C target pair. The weight moves from the per-filter layer record to a group record. With distinct colours every group is one filter, so add and lupton draw as before.

**Order and spaces** (fixed; ✚ = new in Phase D):

| # | Kind | Space | Params (defaults) |
|---|---|---|---|
| 1 | `background` | linear, per filter (accumulate) | as Phase C |
| 2 | `normalise` | linear, per filter | as Phase C |
| 3 | `fade` | linear, per filter | as Phase C |
| 4 | `stretch` | per group (composite); lupton: intensity (resolve) | as Phase C |
| 5 | `colour` | groups: filters with an equal sRGB colour | as today |
| 6 | `combine` | display-referred linear (composite + resolve) | `mode`: lupton \| add \| ✚screen |
| 7 | ✚`luminance` (opt.) | display-referred linear | `filter` F146, `amount` 1 |
| 8 | ✚`tone` (opt.) | OKLab L | `contrast` 1, `curve` [0, .25, .5, .75, 1] |
| 9 | ✚`saturation` (opt.) | OKLab C | `saturation` 1, `vibrance` 0 |
| 10 | `display` | output | as today; gain scales the linear colour before tone's clip, opacity last |

- **Hue groups.** A group is the set of mixed filters that share an sRGB colour, numbered in mix order. *Controller's call:* no toggle; with distinct colours a group is one filter, and stretching same-hue filters separately is not a press look. Within a group the members' normalised values are averaged over the members with a finite sample, so a missing filter never darkens its group; across groups the resolve divides by the summed weight of the groups present, as today. **Per-group gains** need no new field: `normalise.perFilter[f].gain` on every member scales the group's mean (look round 1: NASA's warmth is a chosen gain, not a neutral balance). `colormap` gives every filter [1, 1, 1], so it becomes one group and the map shows the stretched mean flux. For MAST-like (linear, clamped) that differs from the old mean of clamped stretches only where a member clips; D4's 📸 measures it.
- **Screen**: 1 − Π(1 − W_g·s_g), s_g the stretched group. The composite sums −ln(1 − min(W_g·s_g, 0.999)) additively and the resolve takes 1 − exp(−Σ / a); no new blend state, and dividing by the coverage `a` keeps "never darkens". Screen uses the same balanced group weights as add and lupton. Where hues overlap (more than three groups) Screen's white falls short of 1; display gain compensates (a white reference is Phase E's two-point balance). `colormap` needs `add`.
- **Exact sky percentiles, then neutral sky** (*coordinator ruling*, after D6). A CPU-only neutral sky (each filter's pooled p50 moved to one normalised level) was built and reverted (D6, f73f1a1 → 482c765): at Abell 3128 it drew the sky yellow (8-bit 29/28/18 vs 24/27/30 with the `low` anchor; NASA 16/11/19), because the pooled histogram's bins are ~0.015 MJy/sr (~7σ) wide at the sky and F062 puts 83 % of its counts in one bin, so p5 and p50 are guesses inside one bin. That makes **every** percentile anchor near the sky a guess (normalise `low`, the defaults, preset tuning), so Phase D fixes the stats first (D7b): the manifest histogram gets bins fine enough that pooled p5 and p50 land within 0.1σ of the exact percentiles (the manifest version bumps, caches rebuild, pooling is unchanged). With exact percentiles the neutral formula drew 18/19/20. D7c re-landed it; the phase review removed it. Under noise softening it tints the sky (D10: each filter's normalised median sits a different number of σ above black, so Abell 3128 drew green, 146°, and Fornax A cyan, 229°, while `low` stayed grey), so a neutral sky returns with Phase E's two-point balance through the CPU stretch twin. Every preset uses the `low` anchor. The two-point `balance` stays deferred: look round 1 found NASA's casts are chosen per-group gains, which `perFilter.gain` already holds.
- **Luminance (LRGB).** The named filter takes no hue: hues spread over the rest of the mix, and its entry's colour is ignored. It accumulates as its own group into a luminance target. In the resolve, after the combine: Y_L = stretch(mean) of that group; Yt = mix(Y(c), Y_L, amount) with Rec.709 Y; c′ = c·Yt/Y(c), grey Yt where Y(c) ≈ 0. Chromaticity is kept and luminance set, as in Lupton. *Controller's call:* NASA does not publish how F146 was blended; this is the hue-preserving reading. If the filter is not in the mix, the step draws nothing and its row says so (the "a dead control says why" rule). `colormap` rejects a luminance step (a map has no chromaticity to keep). Where colour coverage is 0 the pixel stays transparent.
- **Tone and saturation** act on display-referred linear colour, first clipped hue-preservingly (÷ max when it exceeds 1). In OKLab, contrast is a power curve about L = 0.5; the curve is a monotone cubic (Fritsch–Carlson; tangents on the CPU) through 5 knots at fixed x, its end knots the output black and white. (a, b) scale by L′/L, so tone changes lightness, not saturation. Then C′ = C·saturation·(1 + vibrance·(1 − min(C/0.33, 1))). A gamut clip, sRGB and opacity follow. Display gain runs *before* the first clip (*controller's ruling*, D8 review): it is an exposure control, and after the clip a gain below 1 could no longer bring back a clipped core, so with every finishing step absent the output would differ from Phase C's. *Controller's call:* the input black and white are `stretch.black`/`white`, the output ones the curve's end knots; no third Black slider.

**Recipe format.** `version` stays 1. The new steps are optional kinds and `screen` is a new choice, so every saved recipe parses unchanged (existing defaults policy). `curve` is validated as 5 numbers, each 0–1 and non-decreasing. The one look change is add mode with repeated colours, which now stretches per group; no saved preset used it, so *controller's call:* no version bump.

**GPU.** Per frame: clear the composite pair. For each colour group with draws, render it into the group target (rgba16float, cleared: Σn, Σ finite members, Σ softness) and composite it (add: W·stretch(N, soft); screen: −ln(1 − W·s); lupton: W·N; alpha mean(W); softness target soft·mean(W)). Then render the luminance group into its own target, then resolve. Draws per frame are unchanged; the extra cost is one clear and one fullscreen composite per group (≤ 8).

| Uniform | Layout (bytes) |
|---|---|
| layer record (accumulate, 256 B stride) | 48 B: anchor vec3f @0, tileOffset @12, sky @16, spread @20, filterGain @24, preview @28, stretchSigma @32, fadeSigma @36 (`weight` leaves) |
| group record (composite, 256 B stride) | 16 B: weight vec3f @0 |
| display row | Phase C @0–44; lumAmount @48 (64 B, D7); curveY vec4f @64, curveM vec4f @80, curveY4 @96, curveM4 @100, contrast @104, saturation @108, vibrance @112 (128 B, D8) |

Absent steps write identity values (amount 0, identity knots, contrast 1, saturation 1, vibrance 0): one shader path, no branch per step.

**Presets** (stretch asinh, background on). Spread hues, Fixed hues and MAST-like are unchanged. The NASA presets carry NASA's published maps, Screen, opacity 1 (a press image shows only Roman's light) and per-group gains; their numbers start from look round 1 and are tuned against NASA's images in D10 (📸). The table holds the starting numbers; the tuned ones are in the preset JSON and the D10 tuning log (Carina's gains, for one, moved from blue ×0.85 to green ×0.85).

| Preset | Groups (blue → red) | Luminance | Starting numbers | Map source |
|---|---|---|---|---|
| NASA Carina | F062+F087 · F106+F129 · F158+F184+F213 | — | low 2; red ×1.3, blue ×0.85; display gain 1.15 | STScI page, direct |
| NASA Galactic Centre | F062+F106 · F158 · F184+F213 | — | low 2 | NASA asset page, direct |
| NASA Abell 3128 | F062 · F106 · F158+F213 | F146 | low 5 | search extract |
| NASA Fornax A | F062 · F158 · F213 | F146 | low 5 | search extract |

*Controller's call:* no LMC preset yet. Its program-1008 coadds 404 (the `groupSkycells` mirroring bug in `preview-404-report.md`), so the preset could not be checked; it returns when the LMC renders. Orion has no published map. `tone` and `saturation` enter a NASA preset only where the side-by-side shows they close a visible gap.

**Testing** (only what can break): `layerGroups` (equal colours → one group, the luminance filter alone); `monotoneTangents` (the sampled Hermite never falls, on random knots); `parseRecipe` (curve rules, Screen + colormap and luminance + colormap rejected, an old recipe unchanged); `packDisplay` offsets; GPU checks `groups`, `screen`, `luminance` and `finish` against hand values, including "every new step absent = Phase C output".

**Risks.**
- **Pass cost.** Eight groups at 4K come to ~1 GB/frame of composite bandwidth, measured at D4. The overlay redraws only on change.
- **Finer bins cost manifest size and a cold rebuild.** More bins enlarge every manifest's histogram (measured in D7b: ~7 KB → ~40 KB) and the version bump rebuilds every cached coadd once.
- **The F146 blend is unpublished**, so the luminance mix is a reading, not a copy.
- **Search-extract maps.** Abell 3128 and Fornax A may be wrong in a filter; the side-by-side is the check.
- **What a global curve cannot do.** Look round 1's largest remaining gap is local contrast (Fornax A's rings, Carina's dust edges), and NGC 2862's diagonal colour patches are sky steps inside the F062/F213 coadds. Both are Phase E.
- **Retouching parity is out of reach** (bloom, ghosts, the worm).
- **Known gap: previews draw NASA Carina's sky bluer than floats** (8-bit 108/92/139 against 118/99/114; NASA 112/100/116). One fixed `softness` cannot match per-filter noise knees, and the public build is previews-only, so visitors see the bluer sky. Phase E, beside the Galactic Centre chroma gap.
- **The background offset leaves ~0.7σ at a change of visit at coarse levels** (NGC 2862 x58y39|x58y40, 0.85σ worst with the ramp fit). It is within the 1σ limit, but it is the line closest to failing.
- **Known: five near-black pixels flip hue** in Carina under Spread hues (half-float precision in the group target). Noted, no change.

**Phase E candidates** (neighbourhood and data-side ops, not now):
- **Multiscale local contrast / HDR** (starlet base compression, star-masked): look round 1's largest remaining gap.
- **Sky-surface background**: an optional per-coadd coarse sky-median grid, built server-side like the σ grid and subtracted bilinearly; off for nebula presets. It removes the exposure-box sky steps inside coadds (NGC 2862: F213 +0.56σ, F062 −0.25σ), which no per-tile offset can.
- **Two-point balance** (sky → neutral grey, a white reference → white, through a CPU twin of `stretch()`): the presets use the `low` sky plus group gains, and this is where a neutral sky returns.
- **Cross-step rules the editor can read** (`recipeConflicts(steps): RecipeIssue[]`, pure, called by `parseRecipe`): today "a colour map needs Add" and "luminance needs Filter hues" live in `parseRecipe` alone, so the editor offers the conflicting choice and the parse issue explains it afterwards (by design for Phase D). The editor would disable the choice with the issue as its note. It lands in the `utils/recipe` subfolder Phase E's ground prep plans.
- σ-guided denoise (starlet threshold K·σ_j on the pooled σ, linear, per group); star reduction; saturated-core fill; OKLab chroma-noise filtering.

From the report's halo analysis, a J-scale starlet reaches 2(2^J − 1) px (14 px for 3 scales, 254 for 7), too deep for 600 px chunks, so the neighbourhood ops run in screen space on the composited framebuffer, padded by the kernel radius; radii in arcseconds, coarse scales from pyramid levels, thresholds from global stats only, normalised convolution Σw·v/Σw so NaN and unloaded neighbours fade out.

### Phase D addendum: the recipe owns the mix (D11)

**Owner ruling (2026-12-13), verbatim:** "the recipe should also include the filter bands". It holds for every recipe, presets and saved ones alike:
- each recipe holds the full mix: which filters are on, and each filter's colour;
- choosing a recipe sets the chart's mix;
- changing a band in the chart marks the recipe modified;
- Save and Save as persist the mix;
- the NASA presets carry the published maps: Carina B = F062+F087, G = F106+F129, R = F158+F184+F213; Galactic Centre B = F062+F106, G = F158, R = F184+F213; Abell 3128 and Fornax A their LRGB maps (luminance F146), as their preset JSON already has them.

This answers Phase D's open question (should a NASA preset set the mix?): yes, and so does every recipe.

**The recipe owns the mix.** `Recipe.mix` is the one home of the mix, and the `color` slice is deleted; a band pick writes `current.mix` through one recipe action. *Controller's call*, under the coordinator's constraint that the slice and the recipe must not mirror each other. Why:
- The ruling makes the mix part of what a recipe is. Choose, modified, Save, Save as, undo and the `current` kept in localStorage already treat `current` as one value, so a mix inside it needs no new path.
- Rejected: the slice owns the mix and the recipe holds a copy, written on choose and baked on save. That is two homes, a modified flag that reads two slices, and a bake that stays. It is the mirror the constraint forbids.

**One home for a filter's colour.** Before D11 a filter's colour had two homes: a `fixed` colour in the recipe and a pick in the slice. The pick won, and the swatch editor had to clear it. Now the mix entry is the only home: an entry's `color` is the filter's colour, and an entry without one takes the colour step's hue. `fixed` therefore folds into one mode: a recipe whose entries all carry colours is what `fixed` was, and a filter `fixed` did not name is now a filter that is off. `spread` and `fixed` become `hues`. The bake on save goes, since nothing outside the recipe is left to bake in.

**Ground preparation** (`refactor-ground`; prep commits first, Task D11a):
1. `MixLayer` moves from `packages/explorer/src/@types/color/` to `packages/shared/src/@types/recipe/`, because `Recipe` (shared) now names it; `filter` becomes `FilterId`.
2. **One list of the actions that change `current`** (`CURRENT_WRITERS`, in `store/recipe/recipeWriters.constants.ts`). The `current` debounce in `recipePersistenceSaga` and `DISPLAY_WRITERS` each list them by hand, and D11 would add its mix action to both. Both read the one constant, and D11 adds `MIX_WRITERS` beside it for the mosaic.
3. `stepsEqual(a: Step[], b: Step[])` becomes `sameValue(a: unknown, b: unknown)`, so the modified flag compares the mix with the same key-order-free equality as the steps.

Growth after prep: a `mix` field on `Recipe` · a `hues` mode in place of `spread` and `fixed` · `mixChanged` and `selectMix` in the recipe slice · one version 1 upgrade · `mix` in each preset file.

**Contracts.**

```ts
// packages/shared/src/@types/recipe/
type Recipe = { version: 2; id: string; name: string; updatedAt: string; mix: MixLayer[] | null; steps: Step[] };   // null: the area's default three
type MixLayer = { readonly filter: FilterId; readonly color?: Vec3 };   // sRGB 0–1; no `color` key = the colour step's hue
type ColourMode = { mode: 'hues' } | { mode: 'colormap'; map: 'afmhot' | 'grey' };

// store/recipe
mixChanged(mix: MixLayer[])                    // current.mix = mix; callers pass filter-id order (mixAfterPick keeps it)
selectMix(state: RootState): MixLayer[] | null // current.mix
selectIsModified(state: RootState): boolean    // name, mix or steps differ from the source (sameValue), or the source is gone
CURRENT_WRITERS, MIX_WRITERS: string[]         // store/recipe/recipeWriters.constants.ts; MIX_WRITERS: mixChanged, recipeChosen, libraryLoaded

// utils
upgradeV1(json: Record<string, unknown>): Record<string, unknown>   // a version 1 file as version 2; parseRecipe validates the result
layerColours(colour: ColourStep, mix: MixLayer[], luminance: FilterId | null): Record<FilterId, Vec3>
  // hues: the entry's colour, else chromaticColors over the hued mix (mixColors); colormap: white
mixFor(coverage: FilterCoverage[], mix: MixLayer[] | null): MixLayer[]   // the recipe's mix less the filters the area lacks; null: defaultMix(coverage)
sameValue(a: unknown, b: unknown): boolean                          // deep, key-order-free; a key holding undefined counts as absent
```

Deleted: the `color` slice (`store/color/`, `ColorState`, `RootState.color`), `bakeColours`, the `spread` and `fixed` modes, the `filterColours` field spec and the `FilterColours` swatches.

**Rules.**
- **An area shows the intersection; the recipe keeps every entry.** The chart, the hover card and the mosaic draw `mixFor(coverage, recipe.mix)`. A pick edits the recipe's whole mix (`mixAfterPick`), so the entries of filters this area lacks survive it and Save keeps them. A null mix (the generic presets) is the area's default three (`defaultMix`: F106/F129/F158 where all three are observed, else the shortest, middle and longest); a pick on it starts from that default and marks the recipe modified, as the mix is no longer null. An area with none of the recipe's filters shows the empty-mix state ("Pick a filter in the chart").
- **A hue is derived wherever no colour is set.** `chromaticColors` spreads over the drawn hued filters, blue to red, as before; Spread hues and MAST-like carry `null` (the area's default three, uncoloured). A colour map ignores entry colours.
- **The luminance filter is an entry like any other.** The luminance step names which mixed filter sets luminance and takes no hue; unmixed, the step draws nothing and its row says so (D7, unchanged).
- **Writers.** The recipe slice's writer lists live beside it in `store/recipe/recipeWriters.constants.ts`. `CURRENT_WRITERS` gains `mixChanged`, so a pick restyles at once and reaches `current` in localStorage: the mix now survives a reload. `MIX_WRITERS` names the actions that change `current.mix` (`mixChanged`, `recipeChosen`, `libraryLoaded`), and `MOSAIC_WRITERS` takes it whole. A step edit writes no mix, so a slider tick does not re-plan.
- **Undo and Save carry the mix inside the recipe.** `recipeRestored` and `saveSaga` need nothing new; `saveSaga` stores `current` as it is.
- **The modified flag** compares the mix as it compares the steps, through `sameValue`, which now reads values as their JSON does: a key holding `undefined` counts as absent. A pick walked back to the source's state therefore reads as unmodified, whichever way a writer spells an uncoloured entry.
- **A band that takes no hue says why.** Under `colormap` a colour pick would mark the recipe modified and change nothing. The band menu's luminance rule (hues disabled, a note says why) becomes one rule for a filter that takes no hue: the luminance filter, or any filter under a colour map. Every hue choice, Auto included, is disabled with the reason; only Off stays live (a pick there would change nothing visible yet mark the recipe modified).
- **The editor.** The Colour step's mode is "Filter hues" or "Colour map". A filter's colour is picked on its band: Auto, Off or one of six hues. *Controller's call:* the `fixed` swatch row (`FilterColours`, any colour through the system picker) is deleted, not rewired to the mix: two pickers for one value, and the palette holds every colour the NASA presets use. Cost: a colour outside the palette (Fixed hues has some) is written in a recipe file, not picked in the app.

**Presets** (version 2; entries in filter order; blue `[0,0,1]`, green `[0,1,0]`, red `[1,0,0]`; steps unchanged except the colour mode):

| Preset | Colour step | Mix |
|---|---|---|
| Spread hues | hues | null (the area's default three) |
| Fixed hues | hues | F106, F129, F158, each with its former `fixed` colour |
| NASA Carina | hues | F062, F087 blue · F106, F129 green · F158, F184, F213 red |
| NASA Galactic Centre | hues | F062, F106 blue · F158 green · F184, F213 red |
| NASA Abell 3128 | hues | F062 blue · F106 green · F146 uncoloured (luminance) · F158, F213 red |
| NASA Fornax A | hues | F062 blue · F146 uncoloured (luminance) · F158 green · F213 red |
| MAST-like | colormap afmhot | null (the area's default three) |

**Owner ruling (2026-12-13, reverses the all-eight call):** the generic presets keep three filters, as before: the same default look and fetch count. *Controller's call* on how: the per-area default (`defaultMix`) becomes a value the recipe holds, `mix: null`, still the recipe's one field; `mixFor` keeps its null branch and is the only reader that resolves it; a band pick materialises it (`mixAfterPick` takes the area's default as the base, and a result equal to that default stays null). Spread hues and MAST-like carry `null`. *Fix round 1:* Fixed hues carries the natural three (F106, F129, F158) as coloured entries, since its colours have no other home (null would make it Spread hues): three fetches, as before. Where an area lacks the triple it draws the intersection, not a default.

**Version 2, one upgrade** (ADR 0002: a breaking change bumps `version` with one migration). `parseRecipe` reads versions 1 and 2, and a version 1 file goes through `upgradeV1` first:
- a `fixed` colour step becomes `hues`, with one entry per named filter carrying its colour, plus the luminance step's filter, uncoloured, when that step is present;
- a `spread` step becomes `hues`, and a `spread` or `colormap` recipe gets mix null, the area's default, as version 1 drew it.

A file stays as it was until its next Save writes version 2; a persisted `current` upgrades the same way. `parseRecipe` validates `mix`: null, or an array whose entries each name an imaging filter once, a `color` being three numbers from 0 to 1. The result comes out in filter-id order with no `color` key on an uncoloured entry; anything else is an issue with `step: null`. Any other version is an issue naming the versions this app reads.

**Testing** (only what can break):
- `parseRecipe`: a version 1 `fixed` recipe with a luminance step upgrades to its colours plus the luminance filter, uncoloured; a version 1 `spread` or `colormap` recipe gets mix null; a bad entry (an unknown filter, a repeat, a colour out of range) is an issue; entries come out in filter order; every preset's mix survives as written (an unsorted preset would read as modified at once); version 3 is unsupported.
- Recipe slice: a band pick marks the recipe modified, and Auto back to the source's state clears it.
- `sameValue`: a key holding `undefined` counts as absent.
- `mosaicSaga`: choosing a recipe with other filters re-plans the mosaic (`recipeChosen` in `MOSAIC_WRITERS`).
- No new test for the deletions, the writer list or the menu rule: plumbing the suite and the 📸 cover.
- 📸 from a cold start (fresh storage): each NASA preset, in its own field, sets the chart to its map and draws it.

**Risks.**
- **Fixed hues draws the intersection** where an area lacks F106, F129 or F158; the generic presets otherwise draw and fetch what they did before D11.
- **The version 1 upgrade guesses nothing:** a saved `spread` or `colormap` recipe becomes `mix: null`, as version 1 drew it; a `fixed` one becomes its colours as entries.
- **Off forgets a filter's colour.** An entry is a filter and its colour together, so Off then Auto gives the spread hue, not the old colour; choosing the recipe again restores it. Rejected alternative: an on-list plus a colour map that outlives Off, at the cost of a new shape in the chart, `mixFor`, `layerColours` and `mixColors`.

## Open questions

None open. Phase D's question (should a NASA preset set the mix?) has the owner's ruling, above. The earlier controller's call (a save bakes the mix's picks into `fixed` colours; loading clears them) is superseded by it: the mix is in the recipe, so nothing is baked or cleared.
