# Float tiles and colour recipes — design

Since R1 (2026-12-13) the code says ProcessingRecipe and the UI says Preset; this record keeps the original "recipe" wording.

Status: draft 2026-12-12, revised with the owner's builder-check rulings · rulings: [design ledger](../../../../../.superpowers/sdd/float-tiles/progress.md) (Owner rulings, ask Cx9A, Prjo, 2JbD, 9TLH) · research: [Roman preview image pipeline](../../../research/reports/Roman%20preview%20image%20pipeline.md) · sibling: [filter chart](2026-12-12-filter-chart-design.md) (builds the mix slice this spec consumes) · measured: seam/decode spike and overlay spike (2026-12-12, scratchpad `spike/seams-report.md`, `overlay-spike/REPORT.md`; facts carried below)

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
| 5 | Normalisation | **Auto per filter from stats pooled over the selected area's coadds, then one shared stretch, gain on top**; pooled from level 2 (1200 px). Pooling per area is an owner ruling (2026-12-13, Phase E "Pooling per area") | Per-tile percentiles (seams); pooling over every coadd seen this session (a look depends on the visit order, measured in E5); one black point for all filters (colour casts) |
| 6 | Pipeline shape | **Recipe = typed steps in a fixed order, toggled and tuned; presets = named recipes** | Hard-coded pipeline with a settings object; reorderable steps (needs a shader generator) |
| 7 | Float sampling | **r32float + explicit `unfilterable-float` layout + `textureLoad` + NaN-skipping manual bilinear** (Phase E: chunks upload as r16float from manifest v4; the layout and the manual bilinear stay) | `float32-filterable` (≈ 59 % on Safari; still bleeds NaN) |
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

Disk holds exactly these bytes; the middleware gzips on the wire when the browser asks (*controller's call*: the browser decodes `Content-Encoding` itself). **Manifest v4 (Phase E, owner ruling)** measured float16 and adopted it for level chunks: a chunk is the `RXH1` layout (this header with magic `RXH1`, then f16 LE), gzipped once at build and served as stored; the edges file keeps `RXL1`. See "Manifest v4: f16 chunks".

```ts
type CoaddRef = { program: number; fileSetName: string };      // as landed in prep 2, moved to packages/data
type ChunkKey = { fileSetName: string; level: number; cx: number; cy: number };
type TanWcs = { crval: Vec2; crpix: Vec2; cd: Mat2 };          // degrees; crpix 0-based on the cropped core
type Histogram = { min: number; max: number; counts: number[] }; // fixed bins on asinh(v); mergeable by adding counts
type LevelManifest = {
  format: 'rx-levels'; version: 4; coadd: CoaddRef; filter: FilterId;
  corePx: number; chunkPx: number; gutterPx: number; levels: number;
  wcs: TanWcs; histogram: Histogram;                            // level 2 (1200 px): p99.5 within ~3 % of full res
  edgeBin: number;                                              // 8: overlap strips binned 8x, see the edges file
  sigma: SigmaGrid;                                             // Phase C: each level's sky noise
};
type LevelChunk = { key: ChunkKey; width: number; height: number; gutter: number; data: Float32Array };   // the build's f32 chunk
type F16Chunk = { key: ChunkKey; width: number; height: number; gutter: number; bits: Uint16Array };     // Phase E: the wire and GPU form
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
- **Disk:** `<main checkout>/.data-cache/levels/<fileSetName>/manifest.json` (shared by every worktree), `…/edges.f32.gz`, `…/L<k>/<cx>_<cy>.f16.gz` (`edges.f32` and `.f32` chunks before manifest v4), gitignored. The cache is unbounded in dev; `npm run cache:clear -w @roman-explorer/data` empties it and the server logs its size at start (*controller's call*: eviction is middleware code and tests a dev cache doesn't need). User-saved recipes: `packages/data/recipes/saved/<id>.json`, gitignored.
- **Build:** range-read the file's tail and parse its `#ASDF BLOCK INDEX` for block 0's offset (a real coadd's YAML head runs past 2 MB), parse the block header, range-read `used_size` bytes, decode `[u32 BE len][u32 LE raw size][lz4]` chunks (verified framing), cut the edge strips, crop, bin, chunk, histogram, write. In-flight builds dedupe per coadd; at most 3 run at once, in process (*controller's call*, spike-measured: the fetch takes ~4.7 s at ~14 MB/s while decode takes 60 ms and the pyramid 109 ms, so a worker pool buys nothing yet). A client abort does not cancel a build (*controller's call*: the build warms the cache for the next look).
- **Pure parts** (`packages/data/src/utils/asdf/`, `utils/levels/`): `findFirstBlock`, `parseBlockHeader`, `parseAsdfTree` (shape + TAN WCS from `roman.meta.wcs`), `decodeLz4Chunks`, `cutEdges`, `cropCore`, `binLevel`, `chunkLevel`, `levelHistogram`, `mergeHistograms`, `histogramPercentile`; the chunk codec in `utils/codec/` (`encodeF32Chunk`, `decodeF32Chunk`, and since manifest v4 `encodeF16Chunk`, `decodeF16Chunk`). The I/O (range reads, files) lives in the plugin folder. Left to the builder: own lz4 block decoder or `lz4js`; the `yaml` package for the tree.

**Overlay API** (`services/mosaicOverlay/createMosaicOverlay.ts`):

```ts
type OverlayHost = { insertCanvas(canvas: HTMLCanvasElement): void; readView(): OverlayView };   // from the adapter
type OverlayView = { centre: Vec2; fovDeg: number; rotationDeg: number; size: Vec2; dpr: number };  // size in CSS px
type MosaicOverlay = {
  setScene(scene: OverlayScene): void;              // what to draw; drops textures outside it
  uploadLevel(chunk: F16Chunk): void;               // r16float, writeTexture of the raw bits (r32float before manifest v4)
  uploadPreview(cell: string, filter: FilterId, grey: GreyImage): void;   // the cold placeholder, r32float
  evict(keys: ChunkKey[]): void;
  setDisplay(display: MosaicDisplay): void;         // uniforms only, never an upload
  clear(): void;
};
type OverlayScene = { cells: SceneCell[] };
type SceneCell = { name: string; corners: Vec2[]; coadds: SceneCoadd[] };   // corners: full 5000 px, from the index
type SceneCoadd = { filter: FilterId; ref: CoaddRef; wcs: TanWcs | null };  // null until its manifest arrives
type MosaicDisplay = {                              // prep 3's one row, grown
  layers: LayerParams[];                            // one per mixed filter, any number
  groupWeights: Vec3[];                             // linear, balanced over colour groups; index = LayerParams.group
  stretch: Omit<StretchStep, 'kind'>; combine: CombineStep['mode']; colormap: 'afmhot' | 'grey' | null;
  offsets: Record<string, number>; fade: number | null; gain: number; opacity: number;   // offsets: MJy/sr by fileSetName, {} when background is off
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
  stats: Record<FilterId, Histogram>; sigmas: Record<FilterId, number[][]>;   // the area's streamed coadds pooled (MeasuredPools)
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
- **`measureSaga`**: one batched worker (`measureBatchSaga`) keeps the area's manifests and edges by fileSetName, drops any outside the area's skycells, then re-pools each filter's histogram and σ pool → `statsMeasured` when its manifests changed, and re-solves the offsets → `offsetsMeasured` when its edges did (see "Pooling per area"). Batched per 500 ms window; a selection, cache or mix change ends the window at once. Floats for a filter draw once its stats exist; until then its preview stands in.
- **`followDisplaySaga`** (prep 3, grown): on `DISPLAY_WRITERS`, `selectMosaicDisplay` → `overlay.setDisplay`. The only path from a render edit to the GPU.
- **`recipePersistenceSaga`** (store/recipe): hydrate on start from localStorage and `GET /recipes`, newest `updatedAt` wins per id (*controller's call*: disk and browser both stay usable alone); write `current` to localStorage on change (debounced); save and delete go to both, then `diskStatusChanged`.
- **Projection** (port of the spike's `overlay.wgsl`): each chunk or preview is a small vertex grid whose unit vectors are computed on the CPU in f64 (TAN pixel → sky; preview: the index corners) and stored as f32 offsets from the cell's anchor. Per frame the CPU builds, in f64, the rotation taking the view centre to +x with Aladin's roll applied to the sphere (a 2D screen rotation is 15 px off at fov 60°) and each anchor's view vector; the vertex shader adds the offset and projects with the algebraic AIT (Metal's f32 `atan2`/`asin` drifted 0.87 px at fov 0.25°). AIT only: the app's projection is fixed (`SKY_PROJECTION`).
- **Drawing:** per chunk × layer, accumulated additively into an `rgba16float` target (`add`: stretched × weight; `lupton`: normalised × weight; plus the weight sum of finite samples for the resolve); a resolve pass divides by that sum, applies Lupton, colormap, gain, opacity, sRGB encode, premultiplied out. No-data stays transparent, so Aladin shows through. Per cell × filter only one level draws: the finest whose visible chunks are all resident, else the preview (`drawableLevel`, pure), so parents never double-count. Skymap patterns: premultiplied canvas, WESL `?static`, dynamic-offset uniforms.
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
- **Properties:** `decodeF32Chunk(encodeF32Chunk(x))` round-trips NaN, and an f16 chunk keeps NaN and ±Infinity; percentiles of `mergeHistograms(a, b)` equal those of one histogram over both sets; `solveOffsets` result has zero mean per group and leaves identical neighbours at 0; `balanceWeights` sums to white for any mix; an override beats every colour mode in `layerColours`; `wantedChunks` level choice at its `≤` boundary (a classifier), coarse first, nothing out of view.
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
- **Stats settle while loading:** pooled stats change as manifests arrive, and when the box grows. If it looks bad, freeze the stats once the visible cells are in.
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
- **The pooled σ moves with the box.** Like the histograms, it pools the area's coadds, so growing the box to new coadds of a filter can nudge its σ and the softness with it.

**Deferred:** err, weight and context arrays; a depth view; a σ from the err array if the data-estimated σ proves too coarse.

## Phase D: press-look steps

**Owner goals (2026-12-12):** seamless mosaics, and parity with NASA's press images ([research report](../../../research/reports/Press%20image%20parity%20for%20Roman%20mosaics.md)). Phase C's fix wave already re-anchored the stretch (normalise low p5, white 20 on a 0.01–100 log range, softness 0.15, noiseSigmas 20) and fixed Lupton's black, which closed most of look round 1's gap. Phase D adds the report's remaining cheap, per-pixel steps: hue groups stretched as one, a Screen combine, an optional luminance layer, NASA's published Roman colour maps as presets with per-group gains, and finishing (contrast, a curve, saturation and vibrance in OKLab). All are render steps: uniforms only, nothing fetched, in the fixed order.

**Seamlessness invariant.** Nothing is computed per tile or per viewport. The only per-tile number stays the measured background offset; every other parameter is a global uniform from the recipe and the area-pooled `MosaicState.stats`/`sigmas`. No framebuffer reduction, no per-cell anchor, no auto-levels from what is on screen.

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
- **Exact sky percentiles, then neutral sky** (*coordinator ruling*, after D6). A CPU-only neutral sky (each filter's pooled p50 moved to one normalised level) was built and reverted (D6, f73f1a1 → 482c765): at Abell 3128 it drew the sky yellow (8-bit 29/28/18 vs 24/27/30 with the `low` anchor; NASA 16/11/19), because the pooled histogram's bins are ~0.015 MJy/sr (~7σ) wide at the sky and F062 puts 83 % of its counts in one bin, so p5 and p50 are guesses inside one bin. That makes **every** percentile anchor near the sky a guess (normalise `low`, the defaults, preset tuning), so Phase D fixes the stats first (D7b): the manifest histogram gets bins fine enough that pooled p5 and p50 land within 0.1σ of the exact percentiles (the manifest version bumps, caches rebuild, pooling is unchanged). With exact percentiles the neutral formula drew 18/19/20. D7c re-landed it; the phase review removed it. Under noise softening it tints the sky (D10: each filter's normalised median sits a different number of σ above black, so Abell 3128 drew green, 146°, and Fornax A cyan, 229°, while `low` stayed grey), so a neutral sky returns with Phase E's two-point balance, its anchors computed through the pixel path (Phase E: an anchor pass, not a CPU stretch twin). Every preset uses the `low` anchor. The two-point `balance` stays deferred to Phase E: look round 1 found NASA's casts are chosen per-group gains, which `perFilter.gain` already holds.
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
- **What a global curve cannot do.** Look round 1's largest remaining gap is local contrast (Fornax A's rings, Carina's dust edges), and NGC 2862's diagonal colour patches are sky steps inside the F062/F213 coadds. Both were planned for Phase E; the sky steps stay (E2 stopped under ruling 4).
- **Retouching parity is out of reach** (bloom, ghosts, the worm).
- **Known gap: previews draw NASA Carina's sky bluer than floats** (8-bit 108/92/139 against 118/99/114; NASA 112/100/116). One fixed `softness` cannot match per-filter noise knees, and the public build is previews-only, so visitors see the bluer sky. Phase E, beside the Galactic Centre chroma gap.
- **The background offset leaves ~0.7σ at a change of visit at coarse levels** (NGC 2862 x58y39|x58y40, 0.85σ worst with the ramp fit). It is within the 1σ limit, but it is the line closest to failing.
- **Known: five near-black pixels flip hue** in Carina under Spread hues (half-float precision in the group target). Noted, no change.

**Phase E candidates** (neighbourhood and data-side ops, not now; planned in "Phase E" below, which supersedes these sketches):
- **Multiscale local contrast / HDR** (starlet base compression, star-masked): look round 1's largest remaining gap.
- **Sky-surface background**: an optional per-coadd coarse sky-median grid, built server-side like the σ grid and subtracted bilinearly; off for nebula presets. It removes the exposure-box sky steps inside coadds (NGC 2862: F213 +0.56σ, F062 −0.25σ), which no per-tile offset can. (E2 stopped under ruling 4: see "Sky surface: stopped".)
- **Two-point balance** (sky → neutral grey, a white reference → neutral; Phase E computes the anchors through the pixel path, not a CPU twin of `stretch()`): the presets use the `low` sky plus group gains, and this is where a neutral sky returns.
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
- **A band that takes no hue says why.** Under `colormap` a colour pick would mark the recipe modified and change nothing. The band menu's luminance rule (hues disabled, a note says why) becomes one rule for a filter that takes no hue: the luminance filter, or any filter under a colour map. The six hues are disabled with the reason; Auto and Off stay live (Auto on the luminance filter changes nothing: it is already on, uncoloured).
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

**Owner ruling (2026-12-13, reverses the all-eight call):** the generic presets keep three filters, as before: the same default look and fetch count. *Controller's call* on how: the per-area default (`defaultMix`) becomes a value the recipe holds, `mix: null`, still the recipe's one field; `mixFor` keeps its null branch and is the only reader that resolves it; a band pick materialises it (`mixAfterPick` takes the area's default as the base, and any result that equals that default is null, whatever the start: default entries carry no colour, so coloured mixes never collapse, and Auto back clears Modified). Spread hues and MAST-like carry `null`. *Fix round 1:* Fixed hues carries the natural three (F106, F129, F158) as coloured entries, since its colours have no other home (null would make it Spread hues): three fetches, as before. Where an area lacks the triple it draws the intersection, not a default.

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

## Phase E: local contrast, balance, editor rules

**Owner goals (2026-12-13):** parity with NASA's press images; a seamless mosaic where every step is seamless across skycell boundaries; processing on the GPU, never a CPU path for a pixel operation. Phase E closes look round 1's largest remaining gap (local contrast: Carina's dust edges, Fornax A's rings). It set out to remove the sky steps inside coadds that no per-tile offset can (NGC 2862 F062/F213), but E2 stopped under ruling 4 ("Sky surface: stopped"). It brings a neutral sky back through two-point balance, and lets the editor read the cross-step rules. Manifest v4 also stores the chunks as pre-gzipped f16, on the same cold rebuild. Research: [Press image parity](../../../research/reports/Press%20image%20parity%20for%20Roman%20mosaics.md); measurements: look round 1 and the ledger's D10 tuning log.

**Owner rulings (2026-12-13):**
1. **Balance anchors leave out per-group gains and overrides**, so NASA's casts survive: balance neutralises the data, and a person's gains and overrides stay visible on top.
2. **Balance stays off in Spread hues and Fixed hues.** Decided 2026-12-13 from E3's screenshots: the below-sky cast (Abell's dark sky turns teal) and Carina's star-field sky turning red-brown.
3. **Manifest v4 and its one cold rebuild are accepted.**
4. **The sky surface is guarded:** it is off in the nebula presets. E2 stops if its measurement cannot tell the sky steps from galaxy light. **E2 stopped under it** ("Sky surface: stopped").
5. **Local contrast fades out below 2 screen px when zoomed out.** Accepted.
6. **Manifest v4 stores the chunks as pre-gzipped f16**, on the same cold rebuild (see "Manifest v4"). Gate: at the sky the f16 quantisation error stays under 0.05σ, checked by one test over a real fixture chunk, and seam-check stays 324/324.
7. **Stretch pooling is per area** (2026-12-13): an area with a recipe looks the same whatever was visited before ("Pooling per area").

**Seamlessness invariant, extended to neighbourhood steps.** Nothing is computed per tile or per viewport, as in Phase D. The one exception is local contrast, which works in screen space by design: it is the one per-view operation, and seam-check's `contrast` mode covers it. Three rules carry it to neighbourhood steps:
1. **A neighbourhood step runs on the composited screen image, never per tile.** No tile or cell edge exists in its input, so it cannot draw one.
2. **Its scale is in arcseconds and its data comes from a padded base view.** The step's input beyond the viewport is rendered, never clamped, so no screen edge enters it either.
3. **Its parameters come from the recipe and the area-pooled stats only.** No frame statistic, histogram or readback.

A neighbourhood step can still *amplify* a step already in its input (a detail gain above 1 raises the 0.85σ visit-change line at NGC 2862), so seam-check runs with every Phase E step on.

### Phase E ground preparation

`refactor-ground`, re-checked against `feat/float-tiles` at 64962c7 (D11a–c landed). The one missing joint that matters: the resolve pass ends at the canvas, so nothing can read the composited display colour. Splitting it is the prep that lets local contrast and balance land as growth.

| Touchpoint | Verdict | Prep |
|---|---|---|
| Manifest sky grid | growth, but the σ estimator computes the sky median and throws it away (`robustSigma.ts`) | **E0a** `robustSigma` → `robustSky` (reverted after E2 stopped) |
| gpu-check pages | growth; `tools/gpuCheck/page/` holds 10 entries and Phase E adds 4 | **E0b** split by pipeline stage |
| Local contrast reads the composited colour | **bolt-on**: `resolve.wgsl` runs combine → luminance → gain → finish → sRGB → canvas, so there is no display-linear target to read | **E0c** the resolve writes a `display` target; a new output pass finishes |
| Balance anchors through the pixel path | **bolt-on**: composite and resolve math live inline in fragment entry points, so a second caller would copy them | **E0d** the per-pixel math becomes WGSL functions with two callers |
| `recipeConflicts` | **bolt-on**: two rules inline in `parseRecipe.ts` (lines 119–140 at 64962c7); `utils/recipe/` and `@types/recipe/` hold 12 entries each | **E0e** both split into a format half and an `editor/` half |
| Per-coadd background in `MosaicDisplay` | **bolt-on**: a `surfaces` map beside `offsets`, both keyed by fileSetName and read together per draw | **E0f** `offsets` → `backgrounds: Record<string, CoaddBackground>` (reverted after E2 stopped) |
| f16 chunks | growth, but `packages/data/src/utils/levels/` holds 12 entries and the chunk codec gains a sibling | **E0g** the codec moves to `utils/codec/` (its first commit), then manifest v4 |

Everything else is growth: the step rows, the base view through `encodeFrame` (it already takes its targets as data), `wantedChunks(scene, view)` per view, and idle notes through `StepDef.idle`.

**Prep, in order** (each its own commit, before the feature commits): E0a, E0b, E0c, E0d (after E0c), E0e, E0f, E0g (after E0a and E0b; it carries the whole manifest v4 and the one cold rebuild, and runs before E2).

**Folders at the cap** (counted at 64962c7). refactor-ground allows only the joints the ideal diff needs, so a folder Phase E adds nothing to stays as it is; whoever next adds a file there splits it by the concern they add.

| Folder (entries) | Phase E adds a file? | Verdict |
|---|---|---|
| `explorer/src/utils/recipe` (12) | yes: `recipeConflicts`, `choiceConflicts`, `enableConflict` | split (E0e) |
| `explorer/src/@types/recipe` (12) | yes: `RecipeRule` | split (E0e) |
| `data/src/utils/levels` (12) | yes: the f16 codec | the codec moves to `utils/codec/` (E0g) |
| `tools/gpuCheck/page` (10) | yes: 4 checks | split (E0b) |
| `explorer/src/utils/color`, `explorer/tests/{sagas,color,sky}` (12 each) | no | leave |
| `explorer/src/{utils,@types}`, `explorer/tests` (12 each) | files inside existing folders only | leave |

At 12 after Phase E: `shared/@types/recipe/steps`, `explorer/src/recipes/steps`, `mosaicOverlay/shaders`, `mosaicOverlay/utils`, `explorer/src/@types/overlay`, `explorer/tests/recipe`. Phase F splits whichever it adds to.

**Greenfield cross-check** (a fresh agent, data requirements only) agreed on every point but one. It derived balance anchors on the CPU and mapped sky → black 0. Kept instead: anchors computed on the GPU through the pixel path, and sky → neutral at its own luma. Sky → 0 would fight `normalise.low`, which already sets the sky's level (look round 1). CPU anchors would need a CPU twin of `stretch()`, composite and resolve: a mirror that drifts, and a CPU path for a pixel operation.

**Adjacent findings** (backlog, not Phase E): `parseRecipe` writes registry defaults into the stored recipe, so a later default change does not reach saved recipes; `DrawFacts.sigmaAvailable` now means "this filter's float data is measured" for one reader (fade; balance reads `mixMeasured`), and `measured` would read truer.

### Order and spaces

Fixed; ✚ = new in Phase E.

| # | Kind | Space | Params (defaults) |
|---|---|---|---|
| 1 | `background` | linear, per filter (accumulate) | as Phase D |
| 2–6 | `normalise`, `fade`, `stretch`, `colour`, `combine` | as Phase D | as Phase D |
| 7 | `luminance` | display-referred linear (resolve) | as Phase D |
| 8 | ✚`balance` (opt.) | display-referred linear, per channel (resolve) | none |
| 9 | ✚`localContrast` (opt.) | display-referred luma, log2 (output pass) | `radius` 20″, `compress` 0.5, `knee` 0.25, `detail` 1 |
| 10–11 | `tone`, `saturation` | OKLab (output pass) | as Phase D |
| 12 | `display` | gain in the resolve, after balance; opacity in the output pass | as Phase D |

Registry orders renumber (balance 8, localContrast 9, tone 10, saturation 11, display 12); orders are not persisted.

### The frame

After prep E0c and E0d:
1. **Anchor pass** (2×1, only with `balance`; once per view, so twice with local contrast): the pooled anchor values run through the shared WGSL functions, giving the sky and white anchors' display-linear colour.
2. **Main view**: accumulate and composite per group, then luminance, as in Phase D. The resolve does combine → luminance → balance → gain and writes display-linear colour into the `display` target (rgba16float, alpha = coverage 0/1).
3. **Base view** (only with `localContrast`): the same pass sequence for the padded, coarser base view into its own `display` target, then a luma pass (coverage-weighted log2 luma) and a separable Gaussian.
4. **Output pass**: local contrast (reads the main `display` texel and the blurred base, sampled bilinearly), then finish (tone, saturation), sRGB, opacity → the canvas.

*Controller's call:* the `display` target is rgba16float. The composite pair upstream is already rgba16float, so the split loses no precision the frame has not already lost, and the base target stays filterable on every adapter.

### Local contrast

Base/detail in log luma:
- Y is the Rec.709 luma of the display-linear colour; ℓ = log2(max(Y, LOCAL_CONTRAST_FLOOR)).
- The base b is the coverage-weighted Gaussian of ℓ with σ = `radius` arcsec (normalised convolution Σw·ℓ / Σw, w = coverage), so footprint edges and unloaded neighbours fade out instead of pulling in black.
- Above the knee the base is compressed: b′ = b > log2(knee) ? log2(knee) + (1 − compress)·(b − log2(knee)) : b. Below the knee the sky is untouched, so sky steps stay as they are.
- ℓ′ = b′ + detail·(ℓ − b); the colour scales by 2^(ℓ′ − ℓ), keeping chromaticity (as luminance and Lupton do).
- Absent step → compress 0, detail 1 → ℓ′ = ℓ exactly; no base view is drawn.
- A blur of log luma keeps stars from darkening their surroundings: a 2″ star in a 20″ base moves b by about 1 % of its log excess. *Controller's call:* no star mask in Phase E; E1's 📸 checks a bright star for dark rings first.

**The base view** (`contrastFrame(view, radius)`, pure, shared by the overlay and the streaming saga):
- Its pixel is max(σ / LOCAL_CONTRAST_TAPS, LOCAL_CONTRAST_MIN_PX × the screen pixel) arcsec, with LOCAL_CONTRAST_TAPS = 4 and LOCAL_CONTRAST_MIN_PX = 2. The base never costs more than a quarter of the screen's pixels.
- It extends past the viewport by LOCAL_CONTRAST_PAD_SIGMAS = 3 σ on every side, so edge pixels see real sky, not a clamp.
- Same centre and rotation; fov scaled by the padded width. The AIT plane scales linearly with fov, so a screen pixel maps to base UV by one scale and offset (`uvScale`, `uvOffset`).
- `planDraws` and `targetLevel` pick its levels from its own pixel size, so the base reads coarse, mean-built levels. Those are stable across the main view's level swaps.
- At deep zoom a 20″ base reads level 4–5 chunks (one per coadd) of every cell within 3σ. `streamLevelsSaga` wants them through `wantedChunks(scene, base view)`.
- **Owner ruling 5:** at zoom-out, where σ is under 2 screen px, the effect fades toward identity. That is what a downsampled zoomed-in view would show.

### Manifest v4: f16 chunks

E0g carries one format change and one cold rebuild.

**Chunks are f16, gzipped at build** (owner ruling 6):
- A level chunk is the `RXH1` layout: the `RXL1` header with magic `RXH1`, then width × height f16 LE, row-major as before.
- **Saturated and missing values survive the round trip.** NaN stays NaN (no data); +Inf stays +Inf (saturated, Task 21b's white). A finite value above 65504, f16's largest, counts as saturated and is written +Inf; below −65504 it is written −Inf (no sky reaches it: the histogram floor is −74 MJy/sr).
- The build gzips each binary file once and the disk holds those bytes: chunks at `L<k>/<cx>_<cy>.f16.gz`, the edges file at `edges.f32.gz`. A rebuild replaces the coadd's directory, so no v3 file outlives it.
- **The levels plugin serves a binary file as stored**, with `Content-Encoding: gzip` and no per-request gzip; the browser decompresses natively. Only the manifest JSON and error bodies keep today's per-request gzip.
- **The client uploads the raw u16 bits** to an `r16float` texture (`writeTexture`, bytesPerRow = width · 2), with no JS decode. r16float is filterable in WebGPU, but the sampling path stays the explicit `unfilterable-float` layout, `textureLoad` and the NaN-skipping manual bilinear (approach 7), because hardware filtering would still bleed NaN. Previews stay r32float.
- **What stays f32:** the edges file (still `RXL1`, gzipped like the chunks), the histogram and the σ grids are computed at build from the f32 pyramid, so seam offsets and pooled stats do not see the quantisation.
- **Measured** (owner, one coadd's L0, 92.8 MB as f32): zlib alone 42 MB, f16 46 MB, f16 + zlib 19 MB. The whole cache goes from about 38 GB to about 8 GB.
- **Gate:** at the sky (pixels within 3σ of the chunk's median) the f16 quantisation error stays under 0.05σ, checked by one test over a real fixture chunk; seam-check stays 324/324. The gate divides by the level-0 σ, with a per-level guard of 0.25σ of the level's own σ (Open questions, resolved). Measured while landing these docs, over every sky pixel of one coadd per program and filter in the v3 cache: against the level-0 σ the worst error is 0.035σ (Abell 3128 F213, sky 1.09 MJy/sr). Against each level's own σ, level 5 reaches 0.09–0.10σ at NGC 2862 and 0.18σ at Abell 3128 F213, whose level 2 also fails at 0.064σ. Binning lowers σ, but not the sky value that sets the f16 step. The fixture is therefore that worst case: Abell 3128 F213's level-5 chunk (`r01061_p_v01001001003001_054m53x61y63_f213`, 152 × 152 px, 92 KB as f32). **As landed:** the test's σ are the pooled ones, level 0 = 0.014 and level 5 = 0.0027 MJy/sr (Abell 3128 F213); the per-level guard needs the level-5 value, which a σ derived from the one fixture chunk misses (it reads 0.0072, loosening the guard 2.6×).

**One cold rebuild** (owner ruling 3): `levelStore` treats a v3 manifest as absent, so every cached coadd rebuilds once, downloading its block 0 again. E0g logs the duration, the cache size before and after, and **peak RSS per build**: the dev server's RSS reached 2730 MB while building levels at D11d. E0g writes the measured bound into Risks below.

**The sky grid** that E0g also wrote (level 2's sky medians, for the surface) was deleted when E2 stopped, with no version bump: early v4 manifests still carry an unread `sky`, and they parse.

### Sky surface: stopped (E2, owner ruling 4)

E2 measured the node rejection first and stopped: under |node − pooled p50| / pooled level-2 σ the sky and galaxy nodes overlap in both test fields. At NGC 2862 sky nodes span 0.34–7.52σ while 47 of 48 galaxy nodes sit below that maximum (the galaxy core reads 0.02σ, seen through its coadd's lower offset); at Fornax A 556 of 764 halo nodes sit below the sky maximum of 4.79σ, because a large galaxy's halo is a continuum. So no `SKY_NODE_REJECT` exists, the sky steps inside coadds (NGC 2862 F062/F213) stay, and `background` keeps its one model, the per-coadd offset. The measurement: `.superpowers/sdd/2026-12-12-float-tiles/task-E2-report.md`.

### Balance

Two-point, per channel, param-free.
- Anchors, per mixed filter, from the area-pooled stats only: sky = the pooled p50; white = the pooled `normalise.high` percentile (n = 1 by definition). Measured ranges, gain 1, tile offset 0, no fade.
- **Owner ruling 1:** per-group gains and overrides stay out of the anchors, so balance neutralises the data while a person's gains and overrides (NASA's warmth is a chosen gain, look round 1) stay visible on top. The tile offset and the level-dependent fade stay out because anchors must be the same for every tile and level, which any seam-safe implementation requires.
- **The anchor pass** evaluates both anchors through the shared WGSL functions: normalise, group mean, composite per combine mode, resolve, luminance. One implementation, no CPU twin to drift. (This replaces Phase D's "through the CPU stretch twin".)
- The resolve then maps per channel, s and w being the anchors' colours: c′ = Y(s) + (c − s) · (Y(w) − Y(s)) / (w − s). The sky lands on neutral grey at its own luma, the white on neutral at its own.
- A channel with |w − s| < BALANCE_MIN_SPAN has no signal to balance (green in a blue + red mix) and stays identity.
- The anchor target (2×1, rgba16float like the composite pair) is always bound; with the step absent `balanceOn` 0 leaves it unread, so the resolve has one shader path.
- Absent step → identity. **Balance waits until every mixed filter is measured** (`mixMeasured`): an unmeasured filter's group would be missing from the anchors, so they would tint every other group while stats arrive. Until then its row says "needs every filter's float data" (`StepDef.idle`, reading `DrawFacts.mixMeasured`, the same check the draw makes), as the public build never has them.
- Balance needs a hue mode: with `colormap` there is no colour to balance (a `recipeConflicts` rule).

### recipeConflicts

The editor reads the rules:
- `recipeConflicts(steps): RecipeIssue[]` runs a table of rules (`RECIPE_RULES`); `parseRecipe` calls it in place of its inline checks.
- The rules, with today's messages: "Colour map needs Combine set to Add"; "Luminance needs Colour set to Filter hues"; and the new "Balance needs Colour set to Filter hues", which E3 adds as a row (the table lands first, in E4).
- `choiceConflicts(steps, kind, spec: FieldSpec)` applies each of the field's option values and keeps the issues the change would add: the editor shows such an option disabled, with the issue as the field's note. `enableConflict(steps, kind)` does the same for an optional step's checkbox.
- A conflicting recipe from disk still parses to issues, as today.

**Recipe format.** `version` stays 2: `localContrast` and `balance` are optional kinds, so every saved recipe parses and looks the same (the defaults policy).

### Contracts

`type` aliases; one per file.

```ts
type LocalContrastStep = { kind: 'localContrast'; radius: number; compress: number; knee: number; detail: number };   // radius: σ arcsec 2–120 log; compress 0–1; knee display luma 0.01–1 log; detail 0–3
type BalanceStep = { kind: 'balance' };
type F16Chunk = { key: ChunkKey; width: number; height: number; gutter: number; bits: Uint16Array };   // f16 bit patterns; NaN = no data, +Inf = saturated
type AnchorLayer = { group: number | 'luminance'; p50: number; low: number; spread: number; sigma: number };   // MJy/sr, measured (no overrides); p50 the pooled median, low and spread the layer's range; sigma the pooled level-0 σ, NaN = none (packDisplay puts it over the spread)
type MosaicDisplay = { …;
  localContrast: Omit<LocalContrastStep, 'kind'>;                                // identity (compress 0, detail 1) when absent
  balance: AnchorLayer[] | null };                                          // null = identity
type ContrastFrame = { view: OverlayView; uvScale: Vec2; uvOffset: Vec2; sigmaPx: number };   // sigmaPx: σ in base-view pixels
encodeF16Chunk(chunk: GutteredImage): Uint8Array                            // RXH1; no gzip (the store gzips)
decodeF16Chunk(bytes: ArrayBuffer): Omit<F16Chunk, 'key'>                   // a view of bytes, no copy, no float conversion
encodeF32Chunk / decodeF32Chunk                                             // today's encodeChunk / decodeChunk renamed: RXL1, the edges file
contrastFrame(view: OverlayView, radiusArcsec: number): ContrastFrame
recipeConflicts(steps: Step[]): RecipeIssue[]
choiceConflicts(steps: Step[], kind: StepKind, spec: FieldSpec): Record<string, string>   // option value → issue message
enableConflict(steps: Step[], kind: StepKind): string | null
MosaicOverlay.uploadLevel(chunk: F16Chunk): void                            // r16float, the bits as they are
```

### Uniforms

| Buffer | Change |
|---|---|
| display row | 128 → 144 B: `balanceOn` @116 (0/1), `contrastCompress` @120, `contrastKnee` @124, `contrastDetail` @128 |
| contrast row (new, 32 B; the blur and output passes) | `uvScale` vec2f @0, `uvOffset` vec2f @8, `sigmaPx` @16, from the frame's `contrastFrame` |
| anchor buffer (storage) | one record per mixed filter, ≤ 8 (the imaging filters; the luminance filter is one of them), 32 B each: weight vec3f @0, group i32 @12 (−1 luminance), sky, low, spread, stretchSigma |

The view row is unchanged: each view (main, base) packs its own. Absent steps write identity values (balanceOn 0, compress 0, detail 1): one shader path.

### Presets

- Spread hues, Fixed hues and MAST-like are unchanged. **Owner ruling 2, decided (2026-12-13):** balance stays off in Spread hues and Fixed hues, from E3's screenshots (the below-sky cast; Carina's star-field sky turns red-brown).
- The four NASA presets gain `localContrast` where the side-by-side shows it closes the gap (Carina, Fornax A first), `balance` where it does (Abell 3128, Fornax A), and tone/saturation retuned for Galactic Centre's chroma.
- Numbers are tuned in E5 (📸, side by side with NASA) and logged in the ledger.

**E5 part 1 landed (knee-independent).** Local contrast is not in any preset yet: it waits for the owner's knee ruling (the default knee 0.25 changes 0.6 % of pixels by more than 2/255; 0.05 changes 78 %). Tuned, sky 8-bit medians against NASA:
- Galactic Centre: 157/65/27, C 0.114 / 32° (NASA 152/66/29, 0.121 / 38°); saturation 1.3, vibrance 0, gains F062/F106/F158 0.6, F184/F213 2.6.
- Abell 3128: 16/11/20 with balance on (NASA 16/11/19); display gain 1.15, F062 gain 1.35.
- Fornax A: noise knee 15σ, a lifted tone curve for the halo, balance on; sky 42/40/40 in the 2×2 core (the footprint is halo, so NASA's 17/14/14 is not comparable). The owner signed off the balance look by eye (2026-12-13).
- Carina: not retuned; against NASA on the same footprint it is far dimmer (Lp50 0.532 vs 0.725), a brightness round is next.
- σ-less fallback (previews only): every preset at or under 0.07 % saturated, no single-channel blowout.

**E5 part 2 landed (knee-independent), against NASA crops registered to the same footprint** (sky 8-bit medians; Lp50 = median OKLab lightness). Presets only; local contrast and the knee stay open.
- Fornax A: tone curve [0.2, 0.46, 0.68, 0.8, 0.86], contrast 1.3: 116/111/112, Lp50 0.547, Lp99 0.825 (NASA 115/120/126, 0.570, 0.804). Stopped short of NASA's lifted grey floor: a higher pedestal flattens the halo into a milky veil.
- Carina: a tone step [0.12, 0.42, 0.7, 0.88, 1] and saturation 0.5 / vibrance 0: 170/161/170, Lp50 0.725, C 0.022 / 345° (NASA 165/161/171, 0.722, 0.022 / 352°).
- Galactic Centre: tone top capped, curve [0, 0.32, 0.6, 0.74, 0.76], saturation 1.2, F062/F106/F158 gains 0.55: 156/66/32, saturated 0.36 % (was 3.81 %; NASA 0.27 %), C 0.112 / 31°. The cap flattens star cores (Lp99 0.753 vs NASA 0.842), the price of the saturation.
- σ-less fallback: at or under 0.09 % saturated, no single-channel blowout.

**E5 part 3 landed (Carina chroma, per region against the registered NASA crop).** Owner verdict on part 2 was a bit bland: NASA's cavity sky is blue, its dust warmer orange. Mix gains moved (blue F062/F087 ×1.2, green F106/F129 ×1.25, red F158/F184/F213 ×1.55), saturation 1.1, display gain 0.95; tone, balance and noise sigmas unchanged.
- Cavity C 0.040 / 263° (NASA 0.040 / 254°), dust C 0.030 / 16° (NASA 0.029 / 11°), global C 0.024 / 360° (NASA 0.022 / 352°), Lp50 0.731 (NASA 0.722), saturated 0.27 %.
- The green gain was the lever for the cavity (NASA's G is 20 above R; ours was level). Noise sigmas above 7 darken the frame and cannot be recovered with gain; the denser faint-star grain stays open without local contrast. Our dust is more chromatic than NASA's (mean C 0.049 vs 0.036).

**E5 part 4 landed (Carina reds softened; local contrast per preset, knees tuned against NASA registered).** Owner verdict on part 3: reds overexposed and too saturated. The cause was less the red gain than the dark dust lane at the upper right, where the blue, green and sub-sky pixels stretched to zero and left single-channel red and navy: `normalise.low` 2 → 0.5 fills it. Then gains blue/green ×1.3, red ×1.55, saturation 1.05, tone top [0.86, 0.96], display 0.94.
- Carina: cavity C 0.037 / 262° (NASA 0.040 / 254°), dust C 0.021 / 25° (NASA 0.029 / 11°), dust per-pixel mean C 0.035 (NASA 0.036; was 0.049), Lp50 0.730 (NASA 0.722), saturated 0.27 %.
- **Carina local contrast: radius 8″, compress 0.5, detail 1.3, knee 0.16.** Knee 0.05 and 0.12 dim the cavity (Lp50 0.69, 0.72 at the same gain; cavity L 0.72, 0.75 against NASA 0.79), and 0.25 or higher is a no-op; 0.16 keeps the cavity at L 0.75 and brings out NASA's darker dust lanes. Detail above 1.3 puts star cores into the saturated 1 %.
- **Fornax A local contrast: radius 25″, compress 0.6, detail 1.6, knee 0.07**, display gain 1.08 to compensate. Shell L 0.634 (NASA 0.643); halo Lp50 0.563 (NASA 0.570), sigmaL 0.114 (NASA 0.107). The default knee 0.25 does nothing to a halo this bright; 0.05 flattens the core (Lp99 0.70) and 0.07 with detail 1.6 shows the shells and arcs. Sky corners stay olive (accepted in part 2).
- **Local contrast is not idle in the previews-only fallback:** it works on the composited screen colour whatever the data. Carina's fallback with the step is 2.7 % saturated (red channel 2.5 %), 0.17 % without; the step's detail raises star cores. Within D10's 5 % rule; Fornax's fallback is 0.04 %.
- **Owner sign-off (2026-12-13):** Carina round 3 and Fornax A's local contrast pass by eye. The knee is set per preset, tuned against NASA; the generic presets keep the default 0.25.
- Checks (Carina, Fornax): no dark ring at a bright star at 1:1; a 100 px pan keeps the local-contrast contribution within p99.9 2/255 on smooth pixels (worst 4 on Carina; sub-pixel star resampling alone differs by up to 20); the contrast map is the same in sky coordinates from 0.3° to 0.05° (correlation 1.00 on each octave).

### Pooling per area

**Decided (owner ruling, 2026-12-13): stretch pooling is per area.** `mosaic.stats` and `sigmas` pool the streamed coadds of the selected skycells alone, whichever filters the mix draws now (`measureBatchSaga`, re-pooled when a manifest arrives or the area changes), so the same area under the same recipe looks the same whatever was selected before, and balance's anchors are the area's own (Phase E review I2). Why, measured in E5 (Galactic Centre, NASA preset, same view, fresh browser each): alone, sky 151/76/18, C 0.102/45°, 2.5 % saturated; after visiting Carina first, 229/135/0, C 0.160/59°, 8.7 % saturated (F062 p84 0.61 → 1.67, F184 p50 12.5 → 4.7 MJy/sr). The alone value equals D11d's, so pooling does not explain the D10 → D11d drift (143/70/19 → 151/76/18, likely the v4 histograms).
- **Costs, accepted:** a new area is unmeasured until its manifests arrive (previews on the NGC 2862 constants, no softening σ, no balance), and growing the box recolours the cells already shown as the new coadds pool in. A filter toggled off keeps its pool, so turning it back on draws (and balances) at once; a box over the same skycells keeps every pool.
- **A previews-only plan (17–64 cells) pools nothing:** it streams no manifests, and keeping an earlier box's coadds would make its previews depend on the visit order again.

### Testing

Only what can break:
- f16 chunks: NaN, +Inf and −Inf survive `encodeF16Chunk` → `decodeF16Chunk`, and a finite value above 65504 reads +Inf; the sky-error gate over the fixture chunk; the plugin serves a chunk and the edges file byte for byte as stored, gzip-encoded, never zipped twice; a v3 manifest counts as absent and rebuilds, leaving no v3 file.
- `contrastFrame`: a screen pixel maps to the base UV of the same sky point; pad = 3σ; base pixel ≥ 2 screen px.
- `recipeConflicts`, `choiceConflicts`, `enableConflict` by hand; `parseRecipe` keeps its rule messages.
- `packDisplay` offsets.
- GPU checks: `nan-bilinear` on an r16float texture uploaded from u16 bits; `contrast` (absent = identity; a flat field stays flat to the outermost pixel; an edge's base follows the Gaussian; a coverage hole does not darken its rim); `balance` (a pixel at every filter's sky reads neutral grey at Y(s), and at the white anchor neutral, ± 1e-3: the pixel path and the anchor pass agree; once more with a two-filter group, Lupton and a luminance layer, the anchor pass's other branches); "every Phase E step absent = Phase D output" through the split.
- seam-check with each new step on, and 324/324 after the v4 rebuild.

### Risks

- **f16 precision near the sky.** The f16 step is set by the sky's value, not its noise: about 2⁻¹¹ of the value, so a bright sky with a low σ suffers most, and binning lowers σ level by level while the sky value stays. Measured worst cases are in "Manifest v4"; against each level's own σ, coarse levels exceed 0.05σ. A step under the noise is dithered by it (at 0.18σ the added rms is ~0.1σ, under 1 % more noise), so the visible risk is banding only where a level's σ falls below the step.
- **The gzip header path.** A stored file's `Content-Encoding: gzip` is sent whatever the request's `Accept-Encoding`: every browser accepts gzip, and `curl` needs `--compressed` to read one. A proxy or a fetch path that strips the header would hand the decoder gzip bytes; it fails loudly on the magic, not silently. A chunk file that is not gzip (a hand-copied v3 file) is caught the same way, and the version check keeps v3 directories from being read.
- **Memory per levels build.** The dev server's RSS reached 2730 MB while building levels (D11d, three builds at once, cause not investigated). The v4 build adds an f16 copy and a gzip buffer per chunk. Measured in E0g's window (56 coadds, three builds at once): peak RSS 2.38 GB; per-build arrayBuffers stayed at or below 555 MB and did not climb across builds.
- **Detail gain amplifies existing steps.** NGC 2862's visit-change line sits at 0.85σ; detail 1.2 can take it past 1σ. Presets keep detail ≤ 1.2 unless seam-check passes; the honest fix is that line, not a looser check.
- **Base shimmer while panning.** The base view's grid moves with the screen, so coarse levels resample sub-pixel as the view pans; the blur damps it. E1's 📸 pans 100 px and diffs the overlap. Measured in E5 part 4: p99.9 2/255, max 4/255 on Carina. The owner accepted it (2026-12-13) and the DoD line reads so.
- **Base data arriving.** Until the base view's chunks are resident its edges read previews (levelled to the floats); the base settles once as they arrive.
- **Balance below the sky anchor.** The map is affine per channel, so when the sky anchor is tinted, everything below it moves off neutral, faded or not. Black itself moves: on balanceCheck's anchors c = 0 maps to (0.029, −0.005, −0.038), a dark red of about 48/0/0 after the finish's clamp. So does every pixel below `stretch.black`, and the sky's own noise dips. Dips shift one way and peaks the other, so a uniform cast turns into chroma noise. A fade adds to it (faded sky lies below the sky anchor), and fade is off in every preset. Measured at E3, balance off → on, sky 8-bit medians:
  - NASA presets move toward NASA. Abell 3128: 16/9/17 (C 0.020) → 14/10/16 (C 0.012); NASA 16/11/19 (C 0.017/315°). Fornax A: 14/12/14 → 13/12/12; NASA 13/11/11.
  - Spread hues at Abell: the median goes 39/20/29 → 25/26/26, but the dark sky takes a visible teal cast, the below-sky cast above.
  - Carina: the dust turns olive and brown as the nebula's median is neutralised.
  - These are the input to owner ruling 2. The 📸 also zooms into the sky, balance off and on, so the noise texture is seen too.

**Not addressed, with the reason.**
- **The previews-only build's bluer Carina sky.** The public build has no manifests, so no pooled stats, σ or anchors; a preview has one fixed softness for every filter's knee. The fix is production tile delivery (grill Q6) or per-filter preview softness constants, a separate decision.
- **Galactic Centre chroma** is a preset retune in E5 (saturation, gains, balance off), not a new step.

**Deferred (listed, not planned):**
- σ-guided denoise: starlet threshold K·σ_j on the pooled σ, linear, per group. It needs a padded *group* target, not the display target, so a per-group base view, which costs more than E1's single one.
- Star reduction; saturated-core fill (push-pull over the pyramid).
- OKLab chroma-noise filtering: a guided filter on a/b in the output pass, reusing the base view at half resolution.
- A star mask for local contrast (only if E1's 📸 shows rings); multi-scale detail gains (more radii as rows of the step).

## Open questions

- **Resolved: which σ the f16 gate divides by** (*coordinator's call*, 2026-12-13; the owner set the gate's intent, invisible quantisation, not the reference σ). The gate is measured against the pooled level-0 σ, the σ the stretch and softening read: error < 0.05σ at the sky (measured worst 0.035σ, Abell 3128 F213). One guard is added: at every level the error also stays < 0.25σ of that level's own σ, so the step stays buried in that level's noise and cannot band (measured worst 0.18σ, Abell 3128 F213 level 5). Rejected: each level's own σ at 0.05σ, which would need f32 coarse levels (two formats) or sky-relative chunks (one more manifest number and record float) for an effect under the noise.

Phase D's question (should a NASA preset set the mix?) has the owner's ruling, above. The earlier controller's call (a save bakes the mix's picks into `fixed` colours; loading clears them) is superseded by it: the mix is in the recipe, so nothing is baked or cleared.
