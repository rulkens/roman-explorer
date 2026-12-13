# Float tiles and colour recipes Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: `superpowers:subagent-driven-development`, under [`sdd-execution.md`](../conventions/sdd-execution.md) (decided; no other method). Steps use checkbox syntax. Written per [`plan-style.md`](../conventions/plan-style.md): contract code yes, implementation code no.

**Goal:** One seamless, tunable colour image of a Roman selection: float32 levels served by a Vite dev middleware, coloured on the GPU from one set of uniforms that a recipe (typed render steps) describes, with MAST previews standing in until the floats arrive.

**Architecture:** `packages/data` holds the pure ASDF decoder and pyramid (`utils/asdf/`, `utils/levels/`) and two `apply: 'serve'` plugins (levels, recipes) that do the I/O. The explorer gains `services/gpu` (device), `services/mosaicOverlay` (WebGPU canvas above Aladin, WGSL AIT projection, accumulate + resolve passes), `services/levelSource` (fetch + decode) and `services/recipeFiles`; the `recipe` slice holds intent, the `mosaic` slice holds measured facts (pooled histograms, seam offsets, GPU status), and one global selector `selectMosaicDisplay` turns both into the uniform row `overlay.setDisplay` takes. The Aladin PNG path and the chart's interim CPU compose are deleted.

**Tech stack:** present only (TS 6.0.3, React 19.2.5, RTK 2.12.0, redux-saga 1.5.0, Vite 8.3.5, vitest 4.1.12, Playwright 1.59.1, Node ≥ 24). No new runtime dependency: own lz4 block decoder, targeted YAML extraction, plain WGSL via `?raw`. `packages/data` gains `vite` 8.3.5 as a devDependency for the `Plugin` type (already in the repo through the explorer). WebGPU types come from TS's `lib.dom`.

**Spec:** [`../specs/2026-12-12-float-tiles-design.md`](../specs/2026-12-12-float-tiles-design.md) (approved; its "Ground preparation" section names the prep commits and the phase-2 growth this plan carries out).

**Spike references** (verified code and facts; the scratchpad copies are volatile, these are the kept ones): `.superpowers/sdd/float-tiles/spikes/` in the main checkout: `seams/lib.mjs` (verified lz4 framing, block index read, NaN-aware binning), `seams/seams-report.md`, `overlay/overlay.wgsl` + `overlay/main.js` (algebraic AIT, f64 view basis, sphere roll, placement), `overlay/REPORT.md`, `fixtures/ngc2862-142p27x59y40-f158-head.bin` (first 2 MB of a real coadd: YAML only) and its `_preview.png`. Port from these; do not import them.

## Phases and the rebase point

| Phase | Tasks | Branch state | Depends on `feat/filter-chart` |
|---|---|---|---|
| A | 1–12 | `feat/float-tiles` now (HEAD c4095f0) | no: new files, plus `vite.config.ts`, `package.json`s, `.gitignore`, `tsconfig`s |
| Rebase point | 13 | rebase onto final `feat/filter-chart` | the chart's mix slice, N-layer `PlannedTile`, interim CPU compose, colour dropdown, the three prep commits |
| B | 14–26 | client integration on the mix slice | yes |
| C | 27–31 | noise from the data, checksums on download (after Task 25; Task 26 last) | yes |

Phase A touches **no file the chart branch changes** (colour slice, mosaic sagas, `PlannedTile`, `planMosaic`, `mosaicSignature`, `AreaPanel`, containers, `composeChannels`, `buildTile`). That is why the explorer's `CoaddRef` is not moved until Task 14 (see Global constraints).

### Name map (filled at Task 13)

Phase B tasks name the chart's symbols by these placeholders. Task 13 replaces each `‹…›` in this file with the landed name in one docs commit, so no implementer guesses.

| Placeholder | What it is (per the chart's ledger, owner rulings 3) | Landed name |
|---|---|---|
| `‹mix›` | the mix slice folder under `store/` and its state key | `store/color/`, key `color` |
| `‹MixState›` | its state: filters in the mix + per-filter `Vec3` override (absent = auto) | `ColorState = { mix: MixLayer[] \| null; opacity }`; `MixLayer = { filter: string; color?: Vec3 }` (the override rides on the layer; `null` = nothing picked, the area shows `defaultMix`) |
| `‹selectMix›` | selector(s) for the mixed filters and the overrides | `selectMix` (`store/color/selectors.ts`) → `MixLayer[] \| null`; an area's effective mix is `mixFor(coverageByFilter(skycells), selectMix)` |
| `‹filterToggled›` | action adding/removing a filter from the mix | `mixChanged(MixLayer[])`, built by `mixAfterPick(mix, filter, pick)` |
| `‹colourChosen›` | action setting or clearing one filter's override | the same `mixChanged`: there is no separate pick action |
| `‹layerColour›` | the colour field on a `PlannedTile` layer (`{ coadd, colour }`) | `color` on `MosaicLayer` (`@types/mosaic/MosaicLayer.ts`, `{ coadd; color }`), coloured by `mixColors` |
| `‹interimCompose›` | the CPU weighted compose (file + test) that replaced `composeChannels` | `utils/mosaic/composeLayers.ts` + `tests/mosaic/composeLayers.test.ts`, input type `@types/mosaic/DecodedLayer.ts` |
| `‹ColourDropdown›` | the per-band colour popover component and its container | `components/FilterChart/FilterColourMenu/` (opened from each `FilterBand`) and `components/AreaPanel/MixLegend/`, both fed by `AreaPanelContainer` (no own container) |
| `‹mixWriters›` | the action types in `MOSAIC_WRITERS` that the mix contributes | `mixChanged` |

**Rulings at Task 13 (the chart landed differently from the placeholders' guess):**

- Ruling: one action carries filter toggles and colour picks (`mixChanged`), so "a colour pick never restarts the plan" is carried by the plan signature (filters and coadds, no colour) alone: `MOSAIC_WRITERS` keeps `mixChanged`; `RETRY_WRITERS` drops it (a colour-only pick must fetch nothing, even with failed tiles); `DISPLAY_WRITERS` gains it — cost if wrong: a pick that also toggles reruns a plan whose signature changed anyway.
- Ruling: the spec's `selectMosaicDisplay(state, mix)` keeps its `mix` argument: the area's effective mix needs the skycell cache (a saga-context service), so a pure selector over `RootState` cannot resolve a `null` mix to the area's default. `currentMixSaga()` (extracted from `currentPlanSaga`) resolves it; `currentPlanSaga` and `followDisplaySaga` both call it; `showPlanSaga` pushes the display after each `setScene`, because a selection change can change the default mix without a display writer — cost: one small saga.
- Ruling: the dropdown and legend colours are `layerColours(colourStep, shown)` computed in `AreaPanelContainer` (`useMemo` over `selectColourStep` and the `shown` mix it already resolves), replacing `mixColors`; no `selectLayerColours` — same reason as above — cost: none.
- Ruling: overrides live in `MixLayer.color`, so `layerColours(colour, mix: MixLayer[])`, `mosaicDisplay(recipe, mix: MixLayer[], …)` and `bakeColours(recipe, mix: MixLayer[])` take the mix, not a separate overrides record; `spread` mode is `mixColors(mix)` (auto hues over every mixed filter, picks winning) — cost: none.
- Ruling (folder size): main brought `@types/` and `tests/` to 13 entries each. `@types/aladin/aladin-lite.d.ts` → `@types/sky/` (an ambient module beside the adapter types that use it); `@types/automation/AutomationWindow.ts` → `packages/shared/src/@types/automation/` (it is the page ↔ `tools/shot` contract, two packages); `@types/overlay/{NeighbourPair,PairOffset}` → a new `@types/levels/` (facts measured from float levels; Phase B adds `LevelSource` and `StreamRun` there, so `@types/overlay` keeps room for Phase B's five); `@types/store/FetchState.ts` → `@types/skycells/` (beside `FetchStatus`; room for `RecipeState`); `DiskStatus` goes to `@types/recipe/`. `tests/seams/*` → `tests/levels/`. Result: `@types/` 12 → 12 after Phase B, `tests/` 12 — cost: import churn in one commit.

## Global constraints

- `type` aliases, never `interface`. No barrels. One symbol per file in `utils/` and `@types/` (filename = symbol). No inline types. Vectors and matrices are `Vec2`–`Vec4` / `Mat2`–`Mat4` from `@roman-explorer/shared/@types/math/` (`Mat2`/`Mat3` are flat, **column-major**). Constants in `<thing>.constants.ts`, SCREAMING_SNAKE. Comments follow [`comments.md`](../conventions/comments.md).
- Pure logic in `utils/` (no I/O, clock, randomness, globals); sagas, plugins, services and containers orchestrate. Sagas end in `Saga`, reach services through `contextSaga(key)`, and keep shared step state in an explicit object. Services are folder modules with one entry file. Caches use `createCache`. Store layout per `.claude/rules/store-layout.md`. Files ≤ 250 lines, folders ≤ 12 entries.
- Units: float values are **MJy/sr**; sky positions are degrees `[ra, dec]`; pixel coordinates are **0-based**, row 0 = array row 0 (FITS y = 1, south), column 0 = array column 0.
- Fixed numbers (spec): source array 5000 × 5000 float32 (block 0, `roman.data`); crop border 100 → core 4800; levels 0–5 = 4800, 2400, 1200, 600, 300, 150 px; chunk ≤ 600 px (8×8, 4×4, 2×2, then 1 per level 3–5); gutter 1 px; histogram from level 2; edges binned 8×; ≤ 3 builds at once; manifests + edges ≤ 2 in flight, chunks ≤ 4; float cap `MAX_FLOAT_SKYCELLS = 16`, preview cap `MAX_MOSAIC_SKYCELLS = 64` (kept).
- Source URL: `https://stpubdata.s3.us-east-1.amazonaws.com/roman/public/<program>/L3/<fileSetName>_coadd.asdf` (the bucket `previewUrl` already uses, `_coadd.asdf` instead of `_preview.png`).
- Tests: [`testing.md`](../conventions/testing.md). Hand-computed values, round trips and properties; no mirrors, no restated constants, no type tests. `npx vitest run <path>`; all with `npm test`. Test homes: `packages/data/tests/<area>/`, `packages/explorer/tests/<area>/`, `packages/shared/tests/<area>/`, `tests/tools/`.
- **Known, bounded duplication (Task 4 → Task 14):** `packages/data/src/@types/levels/CoaddRef.ts` is created in Task 4 while `packages/explorer/src/@types/mosaic/CoaddRef.ts` still exists; Task 14 deletes the explorer copy and repoints its importers. Ruling: its importers are the chart's files, so moving it before the rebase only buys conflicts — cost if wrong: one extra conflict-free commit.
- UI: [`ui-ux.md`](../conventions/ui-ux.md) read first; `create-component` loaded before any `components/**` edit; tokens only; props-only components import nothing from the store.
- Screenshots and GPU checks: **headless GPU Chromium only**, never headed. `npm run shot -- '<hash>' --url 'http://[::1]:<port>' --out <file>`, or a throwaway Playwright script in the session scratchpad reusing `tools/shot/launchGpuChromium.ts`, logging the WebGPU adapter (`requestAdapter().info`) and failing on a software adapter. Leave the dev server running. NGC 2862: `ra=141.18&dec=26.75&fov=0.5`; its F158 coadd is `r01020_p_v04003001005001_142p27x59y40_f158` (program 1020).
- **📸 screenshot milestone** tasks end with the capture listed; the controller sends the images to the owner (`show_images`) before the next dispatch.
- Commits: one per task, staged by path, message in the plan's voice, ending `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Never push.

## Rulings made while planning (controller's calls; the spec is silent or measured otherwise)

- Ruling: block offsets come from the tail's `#ASDF BLOCK INDEX` (`parseBlockIndex`), not a head scan for `\xd3BLK` — a real coadd's YAML head is over 2 MB (the NGC 2862 2 MB head holds no block magic), the index costs one 16 KB read and is the spike-verified path — cost if wrong: a file without an index fails its build with a clear reason; a head-scan fallback is one function.
- Ruling: the tree is read by targeted extraction of `roman.data` (`source`, `shape`) and the `fitswcs_imaging` transform (`crpix`, `crval`, `cdelt`, `pc`), no `yaml` package — five values from a multi-MB document; the fixture test pins the extraction — cost if wrong: swap in `yaml` behind the same signature.
- Ruling: shaders are plain `.wgsl` imported with Vite's `?raw`, and a pipeline's source is the `join('\n')` of its parts in `overlayShaders.constants.ts`; no WESL — the parts share two functions, `?raw` gives the same flat string as `?static` with no dependency and no plugin — cost if wrong: port skymap's `weslStaticPlugin` (77 lines + 3 deps).
- Ruling: `LayerParams` gains `measured: boolean` (false until that filter's pooled stats exist; the overlay then draws its preview only) — an explicit flag beats a NaN sentinel in `sky` — cost: one field.
- Ruling: `MosaicOverlay` gains `readonly lost: Promise<void>` (resolves on `device.lost`) so `SkyViewContainer` can dispatch `gpuStatusChanged('lost')` — the spec's API has no other way to report it — cost: one field.
- Ruling: "Restart" after a lost GPU reloads the page — the view lives in the URL hash and the recipe in localStorage, so nothing is lost; recreating the overlay in place is code for a rare event — cost if wrong: an in-place recreate later.
- Ruling: `statsMeasured({ fileSetName, filter, histogram })` merges in the reducer and ignores a coadd already in `pooled` — the "never merged twice" guard then lives in one pure place — cost: none.
- Ruling: saving bakes the mix's overrides in the saga (`bakeColours`), which then dispatches `recipeStored(recipe)`; the mix clears its overrides on `recipeStored` and `recipeChosen` — the recipe reducer cannot see the mix — cost: one action beyond the spec's list.
- Ruling: the recipes plugin validates only `id` (`/^[a-z0-9-]{1,64}$/`, equal to the path segment) and that the body is a JSON object with a numeric `version`; full validation is `parseRecipe` on the client when the library loads — the plugin must never write outside `saved/` and must not import explorer code — cost if wrong: a junk file shows as a parse issue in the panel.
- Ruling (pre-flight radar): one display uniform buffer is bound in both GPU passes; the per-draw record holds only per-layer facts (`combine` left it) — `add` stretches in the accumulate pass, which had no stretch parameters, and two partial copies of the display row would drift — cost: none.
- Ruling (pre-flight radar): `SceneCoadd` carries its `manifest` (not a copied `wcs`) and `wantedChunks(scene, view)` takes no separate manifest map, as the spec signs it; fetch and draw share `visibleChunks` — one fact, one home — cost: none.
- Ruling (pre-flight radar): `filter` is not a parameter of `buildCoaddLevels` / `BuildQueue.ensure`; the build derives it from the file set name, its only source — cost: none. `program` stays beside `fileSetName` in `CoaddRef` (landed shape, the chart uses it); a mismatched program only makes the S3 read fail with a reason.
- Ruling (pre-flight radar): `EDGE_SIDES` and `EdgeSide` live in `packages/data` beside `cutEdges`, and derived pixel constants are expressions over `SOURCE_PX`/`CROP_PX`; the explorer reads them rather than restating `100 / 5000` — cost: none.
- Ruling (pre-flight radar, kept): colormap + lupton stays a validator rejection, not an unrepresentable type — the persisted format is the approved spec's — cost if wrong: one rejected combination users can still assemble by hand.
- Ruling (Phase A, folder size): `packages/explorer/src/@types/` holds 12 folders after Task 9, the ratchet's cap. Task 10 moves `NeighbourPair` and `PairOffset` from `@types/seams/` into the new `@types/overlay/` (seam offsets exist only to become the overlay's per-tile `tileOffset`), and Task 12 puts `GpuContext` there too (the overlay is the device's only user) — cost: one folder that mixes measuring and drawing types. Phase B adds five overlay types (13 files) and `@types/levels/`: Task 13 rules on the split once Task 20's deletions (PNG mosaic types, `MosaicLayer`) are known.
- Ruling: a failed build answers the next manifest request `500` with the reason, then forgets the failure so a retry rebuilds — "Retry" in the panel must mean something — cost: none.

## Review focus

1. **Path traversal through the dev endpoints.** `:fileSetName`, `:program`, `:level`, `:cx_:cy` and recipe `:id` come from the URL and become file paths and an S3 URL. Anything outside the strict patterns answers 400 and touches no disk (Task 6, Task 8 tests).
2. **A selection change shrinks nothing it should keep.** `mosaicCleared`/`mosaicCapped` today return the initial state; after Task 14 they must keep `stats`, `pooled` and `gpu`, or every new box re-pools and the colours jump (Task 14 test).
3. **Two-filter spread has no green.** `chromaticColors` gives blue and red; `balanceWeights` can only balance components with a non-zero total, so "a flat spectrum reads white" holds per lit component, not for every mix. Expected: no NaN, no divide by zero, the image is magenta-white, not black (Task 9 test).
4. **Neighbours across filters or visits.** Only same-filter coadds with equal `crval` and `cd` and a crpix step of exactly ±4800 on one axis pair; anything else (other projection region, other visit with a different `crval`) is not a pair and gets offset 0 (Task 9 test).
5. **Memory in the dev server.** Three concurrent builds hold ~100 MB compressed + 100 MB floats + the pyramid each; buffers must not outlive their build (no module-level retention of decoded arrays), or the Vite process grows per coadd (Task 5 review; Task 6 logs RSS at build end).

---

## Phase A — no dependency on the chart branch

### Task 1: ASDF block access and the lz4 decoder

**review: yes**

**Files:** `packages/data/src/utils/asdf/{parseBlockIndex,parseBlockHeader,decodeLz4Block,decodeLz4Chunks}.ts`, `packages/data/src/@types/asdf/BlockHeader.ts`, `packages/data/src/utils/asdf/asdf.constants.ts`, `packages/data/tests/asdf/{parseBlockIndex,parseBlockHeader,decodeLz4Chunks}.test.ts` (all create).

**Contract:**

```ts
type BlockHeader = { headerSize: number; flags: number; compression: string; allocatedSize: number; usedSize: number; dataSize: number };
parseBlockIndex(tail: Uint8Array): number[]                 // absolute block offsets, from the '#ASDF BLOCK INDEX' YAML list at the file end
parseBlockHeader(bytes: Uint8Array): BlockHeader            // bytes start at the block magic
decodeLz4Block(src: Uint8Array, dst: Uint8Array, dstPos: number): number   // returns the new dstPos
decodeLz4Chunks(data: Uint8Array, rawSize: number): Uint8Array             // data = the block's used bytes after the header
```

**Block header layout** (ASDF 1.6, big-endian):

| Offset | Type | Field |
|---|---|---|
| 0 | 4 bytes | magic `D3 42 4C 4B` (`\xd3BLK`) |
| 4 | u16 BE | `headerSize` (48); data starts at `6 + headerSize` |
| 6 | u32 BE | flags |
| 10 | 4 × ASCII | compression (`lz4\0`) |
| 14 | u64 BE | allocated size |
| 22 | u64 BE | used size (bytes to read after the header) |
| 30 | u64 BE | data size (decoded) |
| 38 | 16 bytes | checksum (ignored) |

**lz4 framing (verified, spike `lib.mjs` `decode`):** the used bytes are a run of chunks `[u32 BE compressed length L][u32 LE raw size][L − 4 bytes of raw lz4 block]`; the u32 BE length counts the raw-size field. Each lz4 block is standard (token: literal length high nibble, match length low nibble + 4, 15 = extended by bytes until one < 255; 2-byte LE offset; the last sequence has literals only). Overlapping matches copy byte by byte. Block 0 decodes to exactly 100 000 000 bytes; `decodeLz4Chunks` throws when the total differs from `rawSize`.

- [ ] Test `parseBlockHeader reads used and data size from a synthetic header`: build 54 bytes by hand (magic, 48, flags 0, `lz4\0`, allocated 1000, used 900, data 4000) → `usedSize 900`, `dataSize 4000`, `headerSize 48`. And `throws without the block magic`.
- [ ] Test `parseBlockIndex lists the offsets after the index marker`: tail text `…\n#ASDF BLOCK INDEX\n%YAML 1.1\n---\n- 2457600\n- 67591234\n...\n` → `[2457600, 67591234]`; a tail without the marker throws.
- [ ] Test `decodeLz4Chunks decodes a two-chunk fixture to known floats`: hand-assemble two chunks. Chunk 1 is literals only, encoding float32 LE `[1.5, NaN, -2]` (token `0xC0`, 12 literal bytes). Chunk 2 is 4 literal bytes of `0.25` then a match of offset 4, length 12 (token `0x48`, offset `04 00`), giving four `0.25`. Expect `Float32Array` `[1.5, NaN, -2, 0.25, 0.25, 0.25, 0.25]` (NaN checked with `Number.isNaN`). Also `throws when the decoded size differs from rawSize`.
- [ ] Implement; the lz4 block body is a port of `lz4Block` in the spike's `lib.mjs` onto `Uint8Array` (no `Buffer`).
- [ ] Commit.

### Task 2: The tree: science block, shape and TAN WCS on the core

**review: yes**

**Files:** `packages/data/src/utils/asdf/parseAsdfTree.ts`, `packages/data/src/@types/asdf/AsdfTree.ts`, `packages/data/src/@types/levels/TanWcs.ts`, `packages/data/src/utils/geometry/tanPixelToSky.ts`, `packages/data/tests/fixtures/asdf/ngc2862-head-excerpt.yaml`, `packages/data/tests/asdf/parseAsdfTree.test.ts`, `packages/data/tests/geometry/tanPixelToSky.test.ts` (all create).

**Contract:**

```ts
type TanWcs = { crval: Vec2; crpix: Vec2; cd: Mat2 };   // degrees; crpix 0-based on the 4800 core; cd column-major, cd = pc scaled by cdelt per row
type AsdfTree = { source: number; shape: Vec2; wcs: TanWcs };   // shape [rows, cols]; wcs already shifted to the core
parseAsdfTree(yaml: string, cropPx: number): AsdfTree           // cropPx = 100
tanPixelToSky(wcs: TanWcs, pixel: Vec2): Vec2                   // gnomonic deprojection, returns [ra, dec] degrees
```

**Extraction:** `source` and `shape` from the `roman:` → `data: !core/ndarray-1.1.0` entry (two-space indent; the fixture's line `  data: !core/ndarray-1.1.0` / `    source: 0` / `    shape: [5000, 5000]`); `crpix`, `crval`, `cdelt`, `pc` from the block after `fitswcs_imaging`. Core crpix = file crpix − `cropPx` on both axes. NGC 2862 F158: crpix `[-40700.5, 50499.5]`, crval `[141.92307692307693, 27.486426250381285]`, cdelt `1.5277777777777777e-05` both, pc `[[-1, 0], [0, 1]]`.

- [ ] Cut the fixture from `spikes/fixtures/ngc2862-142p27x59y40-f158-head.bin`: its first 5 lines, the `fitswcs_imaging` transform block (around line 1663) and the `data:` entry (line 1723) with their parent keys, keeping the original indentation.
- [ ] Test `parseAsdfTree reads source 0, shape and the core WCS of NGC 2862 F158`: `source 0`, `shape [5000, 5000]`, core crpix `[-40800.5, 50399.5]`, crval as above, `cd` column-major `[-1.5277777777777777e-05, 0, 0, 1.5277777777777777e-05]`.
- [ ] Test `tanPixelToSky puts the core corners on the skycell's s_region` (the independent reference; also settles gwcs's crpix origin): take the four `s_region` corners of `r01020_p_v04003001005001_142p27x59y40_f158` from `packages/data/mast/inventory.jsonl` (gitignored; copy the four numbers into the test with a comment naming the source). Full-frame pixel corners `(-0.5, -0.5)`, `(4999.5, 4999.5)` etc. are core pixels `(-100.5, -100.5)` … `(4899.5, 4899.5)`; each lands within 0.2″ of its `s_region` corner. If the error is ~1 px (0.055″ … 0.08″) in a constant direction, the origin is off by one: fix `parseAsdfTree`, not the tolerance. If `python3 -I` with `asdf` + `gwcs` is available, also pin `wcs(100, 100)` from gwcs on the real file as a second literal.
- [ ] Test `tanPixelToSky returns crval at crpix` (fixed point).
- [ ] Commit.

### Task 3: Edges, crop, NaN-aware binning and chunking

**review: yes**

**Files:** `packages/data/src/utils/levels/{cutEdges,cropCore,binLevel,chunkLevel}.ts`, `packages/data/src/@types/levels/{ChunkKey,LevelChunk,LevelImage}.ts`, `packages/data/src/utils/levels/levels.constants.ts`, `packages/data/tests/levels/{cutEdges,cropCore,binLevel,chunkLevel}.test.ts` (all create).

**Contract:**

```ts
type LevelImage = { width: number; height: number; data: Float32Array };   // row-major, NaN = no data
type ChunkKey = { fileSetName: string; level: number; cx: number; cy: number };
type LevelChunk = { key: ChunkKey; width: number; height: number; gutter: number; data: Float32Array };  // width/height include the gutter
cutEdges(full: LevelImage, overlapPx: number, bin: number): LevelImage      // overlapPx 200, bin 8 → 625 × 100, layout below
cropCore(full: LevelImage, border: number): LevelImage                       // 5000 → 4800
binLevel(image: LevelImage): LevelImage                                      // exact halving; throws on an odd side
chunkLevel(image: LevelImage, fileSetName: string, level: number, chunkPx: number, gutter: number): LevelChunk[]
```

`LEVELS_CONSTANTS` in `levels.constants.ts`: `SOURCE_PX = 5000`, `CROP_PX = 100`, `CORE_PX = SOURCE_PX − 2·CROP_PX` (4800), `LEVEL_COUNT = 6`, `CHUNK_PX = 600`, `GUTTER_PX = 1`, `EDGE_BIN = 8`, `OVERLAP_PX = 2·CROP_PX` (200: a neighbour's border covers the edge of this core), `HISTOGRAM_LEVEL = 2`, `EDGE_SIDES = ['xLow', 'xHigh', 'yLow', 'yHigh']` (the edges file's row-block order; `EdgeSide` type in `packages/data/src/@types/levels/EdgeSide.ts`, created here). Derived values are written as expressions, not literals; every later `100`/`4800` in code reads these.

**Binning:** each output pixel is the mean of the finite values among its 2×2 (or `bin`×`bin`) block; NaN only when all are NaN. **Edges layout:** four strips of the full 5000 array, before the crop: x-low = columns 0–199, x-high = columns 4800–4999, y-low = rows 0–199, y-high = rows 4800–4999. Each binned 8× → 25 × 625 (x strips) or 625 × 25 (y strips). The x strips are transposed (strip column → output row, strip row → output column) so all four are 625 wide; output rows 0–24 x-low, 25–49 x-high, 50–74 y-low, 75–99 y-high (row block k = `EDGE_SIDES[k]`; `cutEdges` and Task 9's `pairOffset` both index by it). **Chunks:** chunk `(cx, cy)` covers core columns `cx·600 … cx·600 + w − 1`, rows likewise (`w = min(600, side)`); the gutter ring holds the neighbouring core pixels, NaN past the core edge.

- [ ] Test `binLevel averages finite values and keeps NaN only for an all-NaN block`: 4×4 input rows `[1,3,NaN,NaN]`, `[5,7,NaN,NaN]`, `[2,NaN,8,8]`, `[NaN,NaN,8,NaN]` → 2×2 `[4, NaN, 2, 8]`.
- [ ] Test `cropCore keeps the centre`: 6×6 ramp `v = row·10 + col`, border 1 → 4×4 starting at 11, row 0 `[11,12,13,14]`.
- [ ] Test `cutEdges transposes the x strips`: a 16×16 image `v = row·100 + col`, overlap 4, bin 2 → 8 wide × 8 tall; output row 0 (x-low, binned columns 0–1 down the rows) is `[50.5, 250.5, …]`; output row 6 (y-high, binned rows 12–13) is `[1250.5, 1252.5, …]`.
- [ ] Test `chunk gutters equal the neighbour's edge and NaN past the core`: 8×8 ramp, chunkPx 4, gutter 1 → 4 chunks of 6×6; chunk (0,0)'s right gutter column holds core column 4 for rows 0–4 (its bottom-right gutter is core (4,4)); its top gutter row and left gutter column are all NaN.
- [ ] Commit.

### Task 4: The chunk codec, histograms and the manifest type

**review: yes**

**Files:** `packages/data/src/utils/levels/{encodeChunk,decodeChunk,levelHistogram,mergeHistograms,histogramPercentile}.ts`, `packages/data/src/@types/levels/{Histogram,LevelManifest,CoaddRef}.ts`, `packages/shared/src/@types/filters/FilterId.ts`, `packages/data/src/utils/levels/levels.constants.ts` (modify), `packages/data/package.json` (modify: exports), `packages/data/tests/levels/{chunkCodec,histogram}.test.ts` (create).

**Contract:**

```ts
type FilterId = string;                                            // 'F158'
type CoaddRef = { program: number; fileSetName: string };
type Histogram = { min: number; max: number; counts: number[] };   // equal bins over [min, max] of asinh(v); mergeable by adding counts
type LevelManifest = {
  format: 'rx-levels'; version: 1; coadd: CoaddRef; filter: FilterId;
  corePx: number; chunkPx: number; gutterPx: number; levels: number;
  wcs: TanWcs; histogram: Histogram;                               // histogram of level 2 (1200 px)
  edgeBin: number;
};
encodeChunk(chunk: LevelImage & { gutter: number }): Uint8Array
decodeChunk(bytes: ArrayBuffer, key: ChunkKey): LevelChunk         // throws on a wrong magic or length
levelHistogram(image: LevelImage): Histogram                       // finite values only, clamped into the edge bins
mergeHistograms(a: Histogram, b: Histogram): Histogram             // throws when bins differ
histogramPercentile(h: Histogram, percent: number): number         // percent 0–100, linear inside a bin, returns MJy/sr (sinh back)
```

**Wire format `RXL1`** (also the edges file, gutter 0):

| Offset | Type | Field |
|---|---|---|
| 0 | 4 × ASCII | magic `RXL1` |
| 4 | u32 LE | width, gutter included |
| 8 | u32 LE | height, gutter included |
| 12 | u32 LE | gutter px per side |
| 16 | f32 LE × width × height | MJy/sr, row-major, row 0 = array row 0; NaN = no data |

Histogram constants: `HISTOGRAM_BINS = 16384` (1024 until D7b), `HISTOGRAM_ASINH_MIN = -5`, `HISTOGRAM_ASINH_MAX = 10` (v ≈ −74 … 11 000 MJy/sr). Data exports gain the patterns `"./@types/levels/*"`, `"./@types/asdf/*"`, `"./utils/levels/*"`, and one `"./geometry/*"` pattern over `src/utils/geometry/` replaces the explicit geometry entries (one import path per module).

- [ ] Test `decodeChunk(encodeChunk(x)) round-trips NaN and -0`: a 3×2 chunk with gutter 1 holding `NaN`, `-0`, `1e-30`, `600`; values compared bitwise (`Object.is`).
- [ ] Test `the header is little-endian RXL1` (on-disk contract): bytes 0–3 spell `RXL1`, bytes 4–7 of a width-3 chunk are `03 00 00 00`.
- [ ] Test `decodeChunk throws on a short body and on a wrong magic`.
- [ ] Test `histogramPercentile on a small set`: values `[1, 1, 1, 1, 2, 2, 3, 100]` → the 50th percentile lies within one bin width of 1.5 (in v), the 0th ≈ 1, the 100th ≈ 100 (bin width at v is `Δasinh · √(1+v²)`).
- [ ] Test `merged percentiles equal one histogram over both sets` (property): two random-seeded arrays (fixed seed, in the test), `histogramPercentile(merge(h(a), h(b)), q)` equals `histogramPercentile(h(a ∪ b), q)` exactly for q ∈ {2, 50, 98, 99.5}.
- [ ] Test `levelHistogram ignores NaN` (count total = finite count).
- [ ] Commit.

### Task 5: Building a coadd's levels to disk

**review: yes**

**Files:** `packages/data/src/devServer/levels/buildCoaddLevels.ts`, `packages/data/src/devServer/levels/levelStore.ts`, `packages/data/src/devServer/levels/httpRangeReader.ts`, `packages/data/src/devServer/levels/levels.constants.ts`, `packages/data/src/@types/devServer/{RangeReader,LevelStore}.ts`, `packages/data/tests/devServer/buildCoaddLevels.test.ts` (all create), `.gitignore` (modify: `.data-cache/`).

**Contract:**

```ts
type RangeReader = { size(url: string): Promise<number>; read(url: string, start: number, endInclusive: number): Promise<Uint8Array> };
type LevelStore = {                                     // rooted at <main checkout>/.data-cache/levels
  readManifest(fileSetName: string): Promise<LevelManifest | null>;   // null: missing, or another version
  readChunk(key: ChunkKey): Promise<Uint8Array>;         // the RXL1 bytes as written
  readEdges(fileSetName: string): Promise<Uint8Array>;
  write(manifest: LevelManifest, chunks: LevelChunk[], edges: LevelImage): Promise<void>;   // manifest last
};
createLevelStore(root: string): LevelStore
createHttpRangeReader(): RangeReader                    // global fetch with a Range header; size from Content-Range of bytes=0-0
buildCoaddLevels(coadd: CoaddRef, reader: RangeReader, store: LevelStore): Promise<LevelManifest>   // filter derived from coadd.fileSetName
```

**Build steps:** size → read the last 16 384 bytes → `parseBlockIndex` → read `[0, offsets[0])` → `parseAsdfTree(…, 100)` → read the science block `[offsets[source], offsets[source+1])` (to the tail start when it is the last block) → `parseBlockHeader` → `decodeLz4Chunks(data, rows·cols·4)` → `cutEdges` → `cropCore` → five `binLevel`s → `chunkLevel` each → `levelHistogram(level 2)` → `store.write`. **Disk:** `<root>/<fileSetName>/manifest.json`, `…/edges.f32`, `…/L<k>/<cx>_<cy>.f32`; files are written to a temp name and renamed, the manifest last, so its presence means everything exists. The manifest's `filter` comes from `parseFileSetName(coadd.fileSetName)` (existing, `packages/data/src/utils/`) inside the build: the file set name is its one source, so no caller passes it.

- [ ] Test `a build writes every chunk, the edges and the manifest`: a fake `RangeReader` serving a synthetic ASDF in memory (a YAML head carrying the fixture's `data:` and `fitswcs_imaging` lines with `shape: [5000, 5000]`, one lz4 block whose chunks are a 16-byte literal plus one long match, so the 100 MB array is a repeating 4-float pattern and the fixture stays small, and a block index tail), a temp dir. Assert: 64 + 16 + 4 + 1 + 1 + 1 chunk files; `decodeChunk` of `L5/0_0` is 152 × 152 with gutter NaN; manifest `levels 6`, `chunkPx 600`, core crpix shifted by 100.
- [ ] Test `an interrupted build leaves no manifest`: a store whose chunk write throws on the 10th file → `readManifest` null.
- [ ] Commit.

### Task 6: The levels dev plugin, 202 protocol and cache clearing

**review: yes** · **📸 screenshot milestone**

**Files:** `packages/data/src/devServer/levels/levelsPlugin.ts`, `packages/data/src/devServer/levels/buildQueue.ts`, `packages/data/src/devServer/levels/levelRoutes.ts`, `packages/data/src/devServer/levels/levels.constants.ts` (modify), `packages/data/src/@types/devServer/{BuildQueue,LevelRoute}.ts`, `packages/data/package.json` (modify: `vite` devDependency 8.3.5, `cache:clear` script, export `./devServer/levelsPlugin`), `packages/explorer/vite.config.ts` (modify), `packages/data/tests/devServer/{levelRoutes,buildQueue,levelsPlugin}.test.ts` (create).

**Contract:**

```ts
type LevelRoute =
  | { kind: 'manifest'; coadd: CoaddRef }
  | { kind: 'chunk'; coadd: CoaddRef; key: ChunkKey }
  | { kind: 'edges'; coadd: CoaddRef };
parseLevelRoute(pathname: string): LevelRoute | null     // pure; null → 400
type BuildQueue = { ensure(coadd: CoaddRef): Promise<LevelManifest>; inFlight(): number; waiting(): number };
createBuildQueue(build: (coadd: CoaddRef) => Promise<LevelManifest>, limit: number): BuildQueue   // dedupes per fileSetName
levelsPlugin(options?: { root?: string; reader?: RangeReader }): Plugin   // name 'roman:levels', apply: 'serve'
```

| Request | Answer |
|---|---|
| `GET /levels/:program/:fileSetName/manifest.json` | 200 `LevelManifest` when on disk; else `ensure` (not awaited) and 202 with `Retry-After: 2`; a failed build: 500 + reason once, then forgotten |
| `GET /levels/:program/:fileSetName/:level/:cx_:cy` | 200 `application/octet-stream` RXL1 bytes; 404 until the manifest exists |
| `GET /levels/:program/:fileSetName/edges` | 200 RXL1 625 × 100; 404 until the manifest exists |

Patterns (else 400, no disk access): program `^\d{1,6}$`; fileSetName `^r\d{5}_[a-z]_v\d+_\w+_f\d{3}$` and no `/` or `..`; level `0–5`; `cx_cy` integers inside that level's grid. Gzip the body when `Accept-Encoding` includes `gzip` (`node:zlib`). Limit 3 builds; a client abort never cancels a build. At server start log the cache size (`levels cache: 1.2 GB in <main checkout>/.data-cache/levels`); at each build end log its time and the process RSS (Review focus 5). `npm run cache:clear -w @roman-explorer/data` removes `<main checkout>/.data-cache/levels`.

- [ ] Test (`levelRoutes`) `traversal and malformed segments are rejected`: `/levels/1020/..%2F..%2Fetc/manifest.json`, `/levels/1020/r01020_x/0/0_0`, level `6`, `8_0` at level 1 → `null`; the NGC 2862 manifest, chunk `0/7_7` and edges paths parse.
- [ ] Test (`buildQueue`) `two concurrent requests build once` and `a fourth build waits until one finishes` (deferred fake builds; `inFlight() 3`, `waiting() 1`).
- [ ] Test (`levelsPlugin`, a real `http.Server` on port 0 with the plugin's middleware, a fake reader, a temp dir) `a cold manifest answers 202, then 200 once built`; `a second request is served from disk with no read` (reader call count unchanged); `an aborted request still finishes its build` (destroy the socket, then the manifest appears).
- [ ] Wire `levelsPlugin()` into `packages/explorer/vite.config.ts` beside `react()`.
- [ ] **📸 Capture:** with the dev server up, `curl -sI` the NGC 2862 F158 manifest twice (202 with `Retry-After`, then 200 after ~10 s) and a chunk (`/levels/1020/r01020_p_v04003001005001_142p27x59y40_f158/3/0_0`, 200, second call instant). Then a throwaway Playwright script (GPU Chromium) that loads the app origin, fetches that level-3 chunk in page context, maps it to grey with an asinh stretch between its 50th and 99.5th percentile, draws it to a 2D canvas (NaN transparent over a checkerboard) and screenshots it: the owner's first look at a float level. Log the curl lines in the report.
- [ ] Commit.

### Task 7: The recipe format, registry, parser and presets

**review: yes**

**Files:** `packages/shared/src/@types/recipe/{Recipe,Step,StepKind,BackgroundStep,NormaliseStep,FilterNormalise,StretchStep,StretchCurve,ColourStep,ColourMode,CombineStep,DisplayStep}.ts`, `packages/explorer/src/@types/recipe/{StepDef,FieldSpec,RecipeIssue,PrepRow}.ts`, `packages/explorer/src/recipes/steps/{background,normalise,stretch,colour,combine,display}Step.constants.ts`, `packages/explorer/src/recipes/recipes.constants.ts` (`STEP_REGISTRY`, `PREP_ROWS`, `DEFAULT_RECIPE_ID`), `packages/explorer/src/recipes/presets/{spread-hues,fixed-hues,nasa-carina,mast-like}.json`, `packages/explorer/src/recipes/presets/presets.constants.ts` (`PRESET_RECIPES`), `packages/explorer/src/utils/recipe/parseRecipe.ts`, `packages/explorer/tsconfig.json` (modify: `resolveJsonModule`), `packages/explorer/tests/recipe/parseRecipe.test.ts` (all create unless noted).

**Contract (persisted format; shared):**

```ts
type Recipe = { version: 1; id: string; name: string; updatedAt: string; steps: Step[] };
type Step = BackgroundStep | NormaliseStep | StretchStep | ColourStep | CombineStep | DisplayStep;
type StepKind = Step['kind'];
type BackgroundStep = { kind: 'background' };
type NormaliseStep = { kind: 'normalise'; low: number; high: number; perFilter: Record<FilterId, FilterNormalise> };
type FilterNormalise = { sky?: number; spread?: number; gain?: number };
type StretchStep = { kind: 'stretch'; curve: StretchCurve; black: number; white: number; softness: number };
type StretchCurve = 'asinh' | 'linear' | 'log';
type ColourStep = { kind: 'colour' } & ColourMode;
type ColourMode =
  | { mode: 'spread' }
  | { mode: 'fixed'; colours: Record<FilterId, Vec3> }          // sRGB 0–1
  | { mode: 'colormap'; map: 'afmhot' | 'grey' };
type CombineStep = { kind: 'combine'; mode: 'lupton' | 'add' };
type DisplayStep = { kind: 'display'; gain: number; opacity: number };
```

**Contract (explorer):**

```ts
type StepDef<K extends StepKind> = {
  kind: K; order: number; required: boolean; label: string;
  defaults: Extract<Step, { kind: K }>; fields: FieldSpec[];
  summary: (step: Extract<Step, { kind: K }>) => string;
};
type FieldSpec =
  | { type: 'number'; key: string; label: string; min: number; max: number; step: number; scale: 'linear' | 'log'; unit?: string }
  | { type: 'choice'; key: string; label: string; options: { value: string; label: string }[] }
  | { type: 'filterNumbers'; key: string; label: string; field: keyof FilterNormalise }
  | { type: 'filterColours'; key: string; label: string };
type RecipeIssue = { step: number | null; message: string };   // reader's words: names the step and the fix
type PrepRow = { label: string; summary: string };
STEP_REGISTRY: { [K in StepKind]: StepDef<K> }
parseRecipe(json: unknown): Recipe | RecipeIssue[]
```

**Order and defaults (registry, = preset A):** 1 `background` optional, on; 2 `normalise` required, low 50, high 99.5 (field max 99.5), perFilter `{}`; 3 `stretch` required, asinh, black 0, white 1, softness 0.05; 4 `colour` required, `spread`; 5 `combine` required, `lupton`; 6 `display` required, gain 1, opacity 0.8. `PREP_ROWS`: Source "science array"; Mask "no data is transparent"; Crop "100 px border · 4800 core"; Bin "2×2 mean". Summaries follow the spec's sketch ("p50 → p99.5", "asinh · soft 0.05", "gain 1 · 80 %", "match neighbours").

**`parseRecipe` rules:** unknown `version` → one issue, nothing else read; unknown step kind → issue naming it; a kind twice → issue; `colour: colormap` with `combine: lupton` → issue on the colour step ("Colour map needs Combine set to Add"); a required step missing → its registry default; a missing param → its default; steps come out in registry order. The input is never mutated.

**Presets** (ids = filenames; all share normalise, display, background on; `updatedAt` `2026-12-12T00:00:00.000Z`):

| id | name | stretch | colour | combine |
|---|---|---|---|---|
| `spread-hues` (default) | Spread hues | asinh 0 / 1 / 0.05 | `spread` | lupton |
| `fixed-hues` | Fixed hues | asinh | `fixed`, table below | lupton |
| `nasa-carina` | NASA Carina | asinh | `fixed`: F062, F087 `[0,0,1]`; F106, F129 `[0,1,0]`; F158, F184, F213 `[1,0,0]` | lupton |
| `mast-like` | MAST-like | linear 0 / 1; normalise low 2, high 98 | `colormap` afmhot | add |

`fixed-hues` colours (hue = 240° × (1 − ln(λ/0.62)/ln(2.125/0.62)), λ = band centre from the chart's `IMAGING_FILTERS`, HSV full saturation): F062 `[0,0,1]`, F087 `[0,1,0.9055]`, F106 `[0,1,0.26]`, F129 `[0.3855,1,0]`, F146 `[0.789,1,0]`, F158 `[1,0.9685,0]`, F184 `[1,0.465,0]`, F213 `[1,0,0]`.

- [ ] Test `every preset parses` (persisted format: iterate the four JSON files, each returns a `Recipe`).
- [ ] Test `an unknown version returns one issue and no recipe`; `an unknown step kind is named in the issue`; `colormap with lupton is rejected on the colour step` (`step` = its index).
- [ ] Test `a missing param takes its registry default` (`stretch` without `softness` → 0.05) and `a missing required step is added in order`.
- [ ] Test `registry invariants`: each entry's `kind` equals its key, `defaults.kind` equals the key, `order` values are distinct, labels non-empty.
- [ ] Commit.

### Task 8: The recipes dev plugin

**Files:** `packages/data/src/devServer/recipes/recipesPlugin.ts`, `packages/data/src/devServer/recipes/recipeFileStore.ts`, `packages/data/src/devServer/recipes/recipes.constants.ts`, `packages/data/tests/devServer/recipesPlugin.test.ts` (create), `packages/data/package.json` (modify: export `./devServer/recipesPlugin`), `packages/explorer/vite.config.ts` (modify), `.gitignore` (modify: `packages/data/recipes/saved/`).

**Contract:** `recipesPlugin(options?: { root?: string }): Plugin` (name `roman:recipes`, `apply: 'serve'`, root default `packages/data/recipes/saved`). `GET /recipes` → 200 JSON array of every `<id>.json` (unparseable files skipped and logged); `PUT /recipes/:id` → 204 after writing `<id>.json` (temp + rename), 400 with a plain reason when `id` fails `/^[a-z0-9-]{1,64}$/`, the body is not a JSON object, its `id` differs or `version` is not a number; `DELETE /recipes/:id` → 204 (also when absent).

- [ ] Test `PUT then GET returns the recipe`; `DELETE removes it`; `an id with ../ or uppercase answers 400 and writes nothing` (temp dir stays empty); `a body whose id differs from the path answers 400`.
- [ ] Commit.

### Task 9: Seam offsets and layer weights

**review: yes**

**Files:** `packages/explorer/src/utils/seams/{neighbourPairs,pairOffset,solveOffsets}.ts`, `packages/explorer/src/@types/seams/{NeighbourPair,PairOffset}.ts`, `packages/explorer/src/utils/color/{linearise,balanceWeights}.ts`, `packages/explorer/tests/seams/{neighbourPairs,pairOffset,solveOffsets}.test.ts`, `packages/explorer/tests/color/balanceWeights.test.ts` (all create).

**Contract:**

```ts
type EdgeSide = 'xLow' | 'xHigh' | 'yLow' | 'yHigh';             // packages/data (Task 3), with EDGE_SIDES
type NeighbourPair = { a: string; b: string; side: EdgeSide };        // fileSetNames; side = the side of A that B covers
type PairOffset = { a: string; b: string; offset: number };           // median(A − B) over the overlap, MJy/sr
neighbourPairs(manifests: LevelManifest[]): NeighbourPair[]
pairOffset(edgesA: LevelImage, edgesB: LevelImage, side: EdgeSide): number | null   // null when no finite pair
solveOffsets(pairs: PairOffset[]): Record<string, number>            // o_a − o_b ≈ offset, least squares, zero mean per connected group
linearise(srgb: Vec3): Vec3
balanceWeights(colours: Record<FilterId, Vec3>): Record<FilterId, Vec3>
```

**Rules:** a pair needs the same `filter`, equal `crval` and `cd` (exact), and `crpixB − crpixA` of exactly `(−4800, 0)` → side `xHigh`, `(+4800, 0)` → `xLow`, `(0, −4800)` → `yHigh`, `(0, +4800)` → `yLow` (spike: B = x+1 neighbour has crpix.x 4800 smaller; `pc = diag(−1, 1)`). A's strip on `side` faces B's opposite strip, both located through `EDGE_SIDES` (Task 3), never a hand-written row offset; `pairOffset` is the median of `A − B` over positions finite in both. The shader subtracts `o` from each tile. `linearise` is the sRGB transfer (`c ≤ 0.04045 ? c/12.92 : ((c+0.055)/1.055)^2.4`). `balanceWeights` linearises, then scales each RGB component so it sums to 1 over the filters; a component whose total is 0 stays 0.

- [ ] Test `neighbourPairs finds x and y neighbours and skips other filters and regions`: four manifests (A; B at crpix.x − 4800; C at crpix.y − 4800; D like B but `filter` F087; E like B but another `crval`) → `[{A,B,'xHigh'}, {A,C,'yHigh'}]`.
- [ ] Test `pairOffset recovers a known constant`: edges where B's facing strip = A's strip − 0.03 with some NaN → `0.03` (± 1e-6).
- [ ] Test `solveOffsets on a 3-tile chain`: A–B 0.03, B–C −0.01 → A 0.016667, B −0.013333, C −0.003333 (± 1e-6).
- [ ] Test `solveOffsets: zero mean per group, identical neighbours stay 0` (property: two disconnected groups; a group of offsets 0 → all 0).
- [ ] Test `linearise 0.5 → 0.21404`.
- [ ] Test `balanceWeights sums each lit component to 1`: three chromatic colours (blue, green, red) → unchanged unit vectors; five spread colours → each component total 1 (± 1e-9); two filters blue + red → G components 0, no NaN (Review focus 3).
- [ ] Commit.

### Task 10: Which chunks to fetch and which level to draw

**review: yes**

**Files:** `packages/explorer/src/@types/overlay/{OverlayView,OverlayScene,SceneCell,SceneCoadd}.ts`, `packages/explorer/src/@types/seams/{NeighbourPair,PairOffset}.ts` → `@types/overlay/` (move; folder-size ruling), `packages/explorer/src/store/mosaic/mosaicSaga/utils/wantedChunks.ts`, `packages/explorer/src/utils/levels/{visibleChunks,targetLevel}.ts`, `packages/explorer/src/services/mosaicOverlay/utils/drawableLevel.ts`, `packages/explorer/src/utils/sky/viewRadiusOf.ts`, `packages/explorer/tests/levels/{wantedChunks,drawableLevel}.test.ts` (all create).

**Contract:**

```ts
type OverlayView = { centre: Vec2; fovDeg: number; rotationDeg: number; size: Vec2; dpr: number };   // size in CSS px; fovDeg across the width
type OverlayScene = { cells: SceneCell[] };
type SceneCell = { name: string; corners: Vec2[]; coadds: SceneCoadd[] };   // corners: full 5000 px, from the index
type SceneCoadd = { filter: FilterId; ref: CoaddRef; manifest: LevelManifest | null };  // null until it arrives; wcs and chunk geometry live in it
targetLevel(manifest: LevelManifest, view: OverlayView): number          // the ≤ classifier below, clamped 0 … levels − 1
visibleChunks(manifest: LevelManifest, view: OverlayView, level: number): ChunkKey[]   // centre outwards
wantedChunks(scene: OverlayScene, view: OverlayView): ChunkKey[]
drawableLevel(visibleByLevel: ChunkKey[][], isResident: (key: ChunkKey) => boolean): number | null   // null → draw the preview
```

One home for "what is on screen": the fetch side (`wantedChunks`) and the draw side (the overlay builds `visibleByLevel` for `drawableLevel`, Task 16) both call `visibleChunks`, so they cannot disagree. **`wantedChunks`:** for each coadd with a manifest whose cell is in view: target level (`targetLevel`) = the coarsest `L` whose pixel (`|cd| · 2^L`, degrees) is ≤ the screen's device pixel (`fovDeg / (size.x · dpr)`); clamp to 0–5. Emit every level from 5 down to the target (coarse first); within a level (`visibleChunks`), chunks whose centre is within `viewRadius + chunkRadius` of the view centre, ordered by distance (centre outwards). Nothing out of view. `viewRadiusOf(view)` = half the view diagonal in degrees.
**`drawableLevel`:** the finest level whose visible list is non-empty and fully resident; else null. One answer per cell × filter, so parents never double-count.

- [ ] Test `the level choice is a ≤ classifier`: a view whose device pixel equals level 2's pixel exactly picks 2; a hair coarser still 2; a hair finer picks 1 (boundary distinguishes `<` from `≤`).
- [ ] Test `coarse levels come first and nothing out of view`: a scene with one cell in view and one 5° away → only the first cell's keys, with levels in non-increasing order (5 first).
- [ ] Test `centre outwards within a level`: level 0 at a deep zoom → the chunk under the view centre is first.
- [ ] Test `drawableLevel never yields two levels and falls back to the preview` (property over random residency sets: result is null or one level whose keys are all resident and no finer level qualifies).
- [ ] Commit.

### Task 11: Sky meshes and the view basis

**review: yes**

**Files:** `packages/explorer/src/services/mosaicOverlay/utils/{chunkMesh,previewMesh,viewBasis}.ts`, `packages/explorer/src/@types/overlay/SkyMesh.ts`, `packages/explorer/src/services/mosaicOverlay/mosaicOverlay.constants.ts` (`MESH_GRID = 8`, `PREVIEW_CORE_INSET = CROP_PX / SOURCE_PX` read from `LEVELS_CONSTANTS`), `packages/explorer/tests/overlay/{chunkMesh,previewMesh,viewBasis}.test.ts` (all create).

**Contract:**

```ts
type SkyMesh = { anchor: Vec3; offsets: Float32Array; uv: Float32Array; indices: Uint32Array };   // offsets: f32 (unit vector − anchor), computed in f64
chunkMesh(wcs: TanWcs, key: ChunkKey, chunkPx: number, corePx: number, grid: number): SkyMesh   // uv 0–1 over the chunk's interior (gutter excluded)
previewMesh(corners: Vec2[], inset: number, grid: number): SkyMesh   // spherical bilinear over the full-cell corners, spanning [inset, 1 − inset]; uv per PREVIEW_CORNER_ORDER
viewBasis(centre: Vec2, rotationDeg: number): Mat3                  // f64; maps a sky unit vector to view space: centre → +x, east → +y, north → +z, then Aladin's roll about +x
```

`viewBasis` is the spike's `writeView` rows (`r0`, `m1`, `m2` in `overlay/main.js`), column-major. Mesh pixel → sky goes through `tanPixelToSky` (Task 2) at level `L` pixel centres scaled by `2^L`.

- [ ] Test `viewBasis maps the centre to +x and north to +z` (fixed points: centre `[141.18, 26.75]`, rotation 0 → `[1,0,0]`; the pole direction projects onto +z with no y); `a 90° roll turns north to ±y` (hand sign from the spike's `m1/m2`).
- [ ] Test `chunkMesh offsets plus anchor are unit vectors and the corners match tanPixelToSky` (level 5 single chunk; a level-L chunk's interior corner is core pixel `cx·600·2^L − 0.5`, so the level-5 chunk's first vertex = `toUnitVector(tanPixelToSky(wcs, [-0.5, -0.5]))` within 1e-7).
- [ ] Test `previewMesh spans the core`: its corner vertices sit 2 % in from the given corners along both edges (spherical bilinear at 0.02 / 0.98).
- [ ] Commit.

### Task 12: WebGPU device, the WGSL passes and the GPU check

**📸 screenshot milestone** (Phase A's first GPU-drawn float tile)

**Files:** `packages/explorer/src/services/gpu/initGpu.ts`, `packages/explorer/src/@types/overlay/GpuContext.ts`, `packages/explorer/src/services/mosaicOverlay/shaders/{projection,sampling,accumulate,resolve}.wgsl`, `packages/explorer/src/services/mosaicOverlay/shaders/overlayShaders.constants.ts`, `tools/gpuCheck/{gpuCheck.ts,gpuCheck.constants.ts,README.md}`, `tools/gpuCheck/page/nanBilinearCheck.ts`, `tools/tsconfig.json` (modify: include `gpuCheck`), `package.json` (modify: `"gpu-check": "tsx tools/gpuCheck/gpuCheck.ts"`) (create unless noted).

**Contract:**

```ts
type GpuContext = { device: GPUDevice; context: GPUCanvasContext; format: GPUTextureFormat; canvas: HTMLCanvasElement };
initGpu(canvas: HTMLCanvasElement, options?: { requiredFeatures?: GPUFeatureName[]; requiredLimits?: Record<string, number> }): Promise<GpuContext>
// throws without navigator.gpu or an adapter; drops unsupported features, clamps limits (skymap packages/shared/src/services/gpu/device.ts, minus timestamp-query);
// configures alphaMode 'premultiplied' with getPreferredCanvasFormat()
ACCUMULATE_WGSL = [projection, sampling, accumulate].join('\n');  RESOLVE_WGSL = resolve
```

**Passes** (spec "Drawing"): **accumulate**, one draw per chunk or preview × layer into an `rgba16float` target, blend `one`/`one` on colour and alpha; **resolve**, a fullscreen triangle reading that target, writing the canvas premultiplied.

| Binding | Contents (WGSL, std140-style padding) |
|---|---|
| accumulate `@group(0) @binding(0)` view uniform | `m: mat3x3f` (= `viewBasis`), `p: vec4f` (fov rad, 0, width CSS px, height CSS px) |
| accumulate `@group(0) @binding(1)` = resolve `@group(0) @binding(0)` | the **display** uniform, one buffer bound in both passes: `curve: u32` (0 asinh, 1 linear, 2 log), `combine: u32` (0 lupton, 1 add), `colormap: u32` (0 none, 1 afmhot, 2 grey), `black`, `white`, `softness`, `gain`, `opacity: f32` |
| accumulate `@group(1) @binding(0)` per-draw uniform, dynamic offset, 256-byte stride | `anchor: vec3f` (= m · mesh anchor, from the CPU in f64), `tileOffset: f32`; `weight: vec3f` (linear, balanced), `sky: f32`; `spread: f32`, `filterGain: f32` (normalise step's per-filter gain), `preview: f32` (1 = a preview: no gutter, `tileOffset` 0, `sky`/`spread` in preview units; stretched like the floats) |
| accumulate `@group(1) @binding(1)` | `texture_2d<f32>`, r32float, layout `sampleType: 'unfilterable-float'` |
| resolve `@group(0) @binding(1)` | the accumulate target |

**Semantics:** `projection.wgsl` = the spike's algebraic AIT only (no TAN branch; `SKY_PROJECTION` is AIT), clip = `(-x, y · width / height)` after dividing by the reference at `fov/2`. `sampling.wgsl`: `sampleFinite(tex, uv, gutter) -> vec2f` = manual bilinear over the four `textureLoad` taps at `uv · interior + gutter − 0.5`, NaN taps skipped and the rest renormalised; `.y` = 0 when all four are NaN (fragment discards). Accumulate: `n = (v − tileOffset − sky) / spread · filterGain`; `add` and `lupton` read `combine` and the stretch from the display uniform; `add`: out `(weight · stretch(n), mean(weight))`; `lupton`: out `(weight · n, mean(weight))`. Resolve: `a == 0` → transparent; `c = rgb / a`; lupton: `I = mean(c)`, `c *= stretch(I) / I` (0 when I ≤ 0); colormap (add only): input `mean(c)` → afmhot (`r = 2t, g = 2t − 0.5, b = 2t − 1`, clipped) or grey; then `c · gain` (display gain), clamp 0–1, sRGB encode, out `(c · opacity, opacity)`. Stretch: asinh `asinh((x−black)/softness) / asinh((white−black)/softness)`; linear `(x−black)/(white−black)`; log `log(1 + (x−black)/softness) / log(1 + (white−black)/softness)`; clamped 0–1.

**GPU check** (`npm run gpu-check -- --url http://[::1]:<port>`, needs the dev server; not in CI): launches `launchGpuChromium`, fails on a software adapter, loads the app origin, imports `tools/gpuCheck/page/nanBilinearCheck.ts` in page context through Vite (`/@fs/<abs path>`), which builds the accumulate pipeline from `ACCUMULATE_WGSL` over a 2×2 r32float texture `[1, NaN, 3, 5]` drawn to a 4×4 `rgba32float` target with weight `[1,1,1]`, sky 0, spread 1, lupton (the accumulate pass writes the sample unstretched), linear, and reads it back. Pass: a texel between taps 1, 3, 5 equals their weight-renormalised mean within 1e-4; a texture of four NaN leaves alpha 0. Prints PASS/FAIL per check and exits non-zero on a failure.

- [ ] `initGpu` and the shaders; no unit test (GPU code runs only on a GPU; the check below is the test).
- [ ] `npm run gpu-check` → `nan-bilinear PASS`, adapter logged.
- [ ] **📸 Capture:** a throwaway scratchpad Playwright script (GPU Chromium) that, in page context through Vite, uses `initGpu`, `ACCUMULATE_WGSL`/`RESOLVE_WGSL`, `chunkMesh`, `viewBasis` and the level-2 chunks (2×2) of the NGC 2862 F158 coadd from `/levels/…`, decoded with `decodeChunk`, into a 1000×1000 canvas with view centre = the coadd's centre, fov 0.45°, grey weight `[1,1,1]`, sky/spread from the manifest histogram's 50th/99.5th percentile, asinh preset A display. Screenshot: one seamless grey float tile from the real shaders; two crops at 1:1 near a chunk boundary show no seam.
- [ ] Commit.

---

## Rebase point

### Task 13: Rebase onto the finished chart branch

**review: yes**

**Precondition:** `feat/filter-chart` is final (its Tasks 11–14 landed and reviewed; the owner or its controller says so). Do not start on a moving branch.

**Files:** this plan (Name map), whatever the conflicts touch; `packages/explorer/src/utils/mosaic/{previewValue,noDataMask}.ts` and `packages/explorer/tests/mosaic/{previewValue,noDataMask}.test.ts` (from `feat/v0-task8`).

- [x] `git rebase --onto main 0c48fe3` on `feat/float-tiles` (the chart merged to `main` as `1e52940`, PR #7). The three prep commits (`290d743`, `1272406`, `0c48fe3`) are on `main` as cherry-picks: dropped by the `--onto` range. Phase A should apply cleanly (new files); resolve `vite.config.ts`, `package.json`, `.gitignore` by union.
- [x] Cherry-pick `b96c034` and `3db8927` from `feat/v0-task8`, keeping only `previewValue.ts`, `noDataMask.ts`, their tests and the `NODATA_BYTE` constant they read; drop their `composeChannels` hunks (that file is gone on the chart branch). Review both helpers on the way in (neither was reviewed): afmhot inverse piecewise breakpoints, and the edge flood fill marking only white joined to the image edge.
- [x] Fill the Name map table with the chart's landed names (read its `store/`, `PlannedTile`, `AreaPanelContainer`, the dropdown component) and replace every `‹…›` in Tasks 14–26; one docs commit.
- [x] `npm test`, `npm run typecheck`, `npm run build` green; the app runs on the chart's interim compose.
- [x] No new test.

---

## Phase B — client integration on the mix slice

### Task 14: Measured facts in the mosaic slice; `CoaddRef` moves to `packages/data`

**review: yes**

**Files:** `packages/explorer/src/@types/store/MosaicState.ts`, `packages/explorer/src/@types/overlay/GpuStatus.ts` (create), `packages/explorer/src/store/mosaic/{mosaicSlice,actions,mosaic.constants,selectors}.ts`, `packages/explorer/src/@types/mosaic/CoaddRef.ts` (delete) and every importer (`PlannedTile`, `planMosaic`, `previewUrl`, `mosaicSignature`, `composeLayers` callers, `MosaicLayer`, tests), `packages/explorer/tests/store/mosaicSlice.test.ts` (create).

**Contract:**

```ts
type GpuStatus = 'pending' | 'ready' | 'unsupported' | 'lost';
type MosaicState = MosaicProgress & {
  status: 'idle' | 'capped' | 'previewsOnly' | 'loading' | 'ready'; gpu: GpuStatus;
  stats: Record<FilterId, Histogram>; pooled: string[];      // fileSetNames merged this session; grows only
  offsets: Record<string, number>;
};
statsMeasured(payload: { fileSetName: string; filter: FilterId; histogram: Histogram })   // merges; no-op when fileSetName ∈ pooled
offsetsMeasured(payload: Record<string, number>)                                          // replaces
gpuStatusChanged(payload: GpuStatus)
mosaicPreviewsOnly()                                                                      // status 'previewsOnly'
```

`mosaicCleared`, `mosaicCapped`, `mosaicPreviewsOnly` reset progress, status and offsets but keep `stats`, `pooled`, `gpu`.

- [x] Test `a re-seen coadd is not merged twice` (two `statsMeasured` with the same fileSetName → counts once).
- [x] Test `a smaller selection keeps the stats` (`statsMeasured`, then `mosaicCleared` and `mosaicCapped` → `stats`, `pooled`, `gpu` unchanged; Review focus 2).
- [x] Repoint `CoaddRef` imports to `@roman-explorer/data/@types/levels/CoaddRef`; grep `@types/mosaic/CoaddRef`: no hits.
- [x] Commit.

### Task 15: The recipe slice and the display row

**review: yes**

**Files:** `packages/explorer/src/@types/store/RecipeState.ts`, `packages/explorer/src/@types/recipe/DiskStatus.ts`, `packages/explorer/src/store/recipe/{recipeSlice,actions,recipe.constants,selectors}.ts`, `packages/explorer/src/store/store.ts` (modify), `packages/explorer/src/@types/mosaic/MosaicDisplay.ts` (modify), `packages/explorer/src/@types/overlay/LayerParams.ts` (create), `packages/explorer/src/utils/color/layerColours.ts`, `packages/explorer/src/utils/recipe/{mosaicDisplay,stepsEqual}.ts`, `packages/explorer/src/store/@global/selectors/selectMosaicDisplay.ts` (create), `packages/explorer/src/store/mosaic/mosaicSaga/currentMixSaga.ts` (create, extracted from `currentPlanSaga`), `store/color/selectors.ts` (modify: drop `selectMosaicDisplay`, `selectOpacity`), `store/color/{colorSlice,actions,color.constants}.ts` + `@types/store/ColorState.ts` (modify: drop `opacity`, `opacityChanged`, `DEFAULT_OPACITY`; strip every `MixLayer.color` on `recipeChosen`, `recipeStored`; a `null` mix stays `null`), `packages/explorer/src/store/mosaic/mosaicSaga.constants.ts` (modify: `DISPLAY_WRITERS`), `OpacitySlider`'s container wiring (modify: dispatch `stepPatched` on `display.opacity`), `AreaPanelContainer` (modify: `FilterColourMenu` and `MixLegend` show `layerColours(colourStep, shown)` instead of `mixColors`), `packages/explorer/tests/recipe/{recipeSlice,mosaicDisplay,layerColours}.test.ts` (create).

**Contract:**

```ts
type RecipeState = { current: Recipe; saved: Record<string, Recipe>; disk: DiskStatus; diskReason: string | null; issues: RecipeIssue[] };   // sourceId dropped by ruling: current.id names the source
type DiskStatus = 'unknown' | 'saving' | 'saved' | 'unreachable' | 'failed';
type MosaicDisplay = {
  layers: LayerParams[];
  stretch: Omit<StretchStep, 'kind'>; combine: CombineStep['mode']; colormap: 'afmhot' | 'grey' | null;
  offsets: Record<string, number>; gain: number; opacity: number;    // offsets {} when background is off
};
type LayerParams = { filter: FilterId; weight: Vec3; sky: number; spread: number; gain: number; measured: boolean };
// actions
recipeChosen(id: string); stepPatched(p: { kind: StepKind; patch: Record<string, unknown> }); stepEnabled(p: { kind: StepKind; on: boolean });
stepReset(kind: StepKind); recipeSaved(); recipeSavedAs(name: string); recipeStored(recipe: Recipe); recipeDeleted(id: string);
recipeRestored(recipe: Recipe); libraryLoaded(p: { saved: Record<string, Recipe>; current: Recipe | null; issues: RecipeIssue[] }); diskStatusChanged(s: DiskStatus)
// pure
layerColours(colour: ColourStep, mix: MixLayer[]): Record<FilterId, Vec3>   // sRGB; an override is MixLayer.color
mosaicDisplay(recipe: Recipe, mix: MixLayer[], stats: Record<FilterId, Histogram>, offsets: Record<string, number>): MosaicDisplay   // mix: the area's effective mix
selectMosaicDisplay(state: RootState, mix: MixLayer[]): MosaicDisplay   // sagas only (fresh object); mix from currentMixSaga
selectColourStep(state: RootState): ColourStep                // for the container's layerColours
currentMixSaga(): Generator<…, MixLayer[]>                   // mixFor(coverageByFilter(resolved skycells), selectMix)
selectIsModified(state: RootState): boolean                  // !stepsEqual(current, source) || name differs
```

**Rules:** `layerColours`: an override wins over every mode; `spread` → `mixColors(mix)` (auto hues over every mixed filter, picks winning); `fixed` → `colours[f]`, a filter it doesn't name is absent (draws nothing); `colormap` → `[1,1,1]` for each filter (equal weights, overrides ignored). `mosaicDisplay`: per mixed filter `sky = perFilter.sky ?? p(low)`, `spread = perFilter.spread ?? p(high) − p(low)`, `gain = perFilter.gain ?? 1`, `weight = balanceWeights(layerColours(…))[f]` (absent → not a layer), `measured = f ∈ stats`; `offsets` only when `background` is in `steps`. Initial state: `current` = `spread-hues`, `disk 'unknown'`. `DISPLAY_WRITERS` = every recipe action that changes `current` + `mixChanged` + `statsMeasured` + `offsetsMeasured`; `followDisplaySaga` keeps calling `adapter.setMosaicOpacity(display.opacity)` until Task 19.

- [x] Test `an override beats spread and fixed` (property over random mixes and overrides) and `colormap ignores overrides` (every filter `[1,1,1]`).
- [x] Test `fixed leaves an unnamed mixed filter without a layer`; `spread over one filter is white`.
- [x] Test `mosaicDisplay takes sky and spread from the pooled percentiles and perFilter overrides win`: a histogram of known values → `sky` ≈ its p50, `spread` ≈ p99.5 − p50; with `perFilter.F158 = { sky: 1.2 }` → 1.2.
- [x] Test `background off empties offsets`; `a filter without stats is not measured`.
- [x] Test `stepEnabled off removes an optional step; on restores its default in order`; `stepReset returns the registry default`; `a required step cannot be disabled` (no-op).
- [x] Commit.

### Task 16: The overlay service

**review: yes**

**Files:** `packages/explorer/src/services/mosaicOverlay/createMosaicOverlay.ts`, `packages/explorer/src/services/mosaicOverlay/gpu/{pipelines,textures,sceneMeshes,frameLoop}.ts`, `packages/explorer/src/services/mosaicOverlay/utils/{packDisplay,packView,chunkId}.ts`, `packages/explorer/src/@types/overlay/{OverlayHost,MosaicOverlay,GreyImage}.ts`, `packages/explorer/src/services/mosaicOverlay/mosaicOverlay.constants.ts` (modify), `packages/explorer/tests/overlay/packDisplay.test.ts` (create).

**Contract:**

```ts
type OverlayHost = { insertCanvas(canvas: HTMLCanvasElement): void; readView(): OverlayView };
type GreyImage = { width: number; height: number; data: Float32Array };   // 0–1, NaN = no data
type MosaicOverlay = {
  setScene(scene: OverlayScene): void;            // drops textures outside it
  uploadLevel(chunk: LevelChunk): void;           // r32float, writeTexture
  uploadPreview(cell: string, filter: FilterId, grey: GreyImage): void;
  evict(keys: ChunkKey[]): void;
  setDisplay(display: MosaicDisplay): void;       // uniforms only, never an upload
  clear(): void;
  destroy(): void;
  readonly lost: Promise<void>;
};
createMosaicOverlay(host: OverlayHost): Promise<MosaicOverlay>   // rejects when WebGPU is missing
packDisplay(display: MosaicDisplay, draws: OverlayDraw[]): PackedDisplay   // { display, layers }: the one buffer both passes bind; one record per draw at 256-byte stride
type OverlayDraw = { anchor: Vec3; filter: FilterId; fileSetName: string; histogram: Histogram | null; preview: boolean }   // anchor in view space; histogram: the coadd's, once its manifest is known
```

**Behaviour:** a canvas inserted through `host.insertCanvas`, `pointer-events: none`, sized `view.size × dpr` each frame it changes. A `requestAnimationFrame` loop (started on creation, which happens after `A.aladin()`) reads `host.readView()` and draws only when the view, scene, textures or display changed. Per cell × filter one source draws: `drawableLevel` over `visibleChunks` per level (Task 10) when the layer is `measured`, else the cell's preview for that filter (`preview` 1, stretched like the floats). A preview value is its own coadd's linear p2→0, p98→1 (`x = p2c + v·(p98c − p2c)`), so once that coadd's manifest is known and the layer is measured, `previewLevels` re-expresses the float normalisation, tile offset included, in preview units: `sky' = (sky + tileOffset − p2c)/(p98c − p2c)`, `spread' = spread/(p98c − p2c)`, `tileOffset` 0. The preview then lands exactly on its neighbours and on the floats that replace it. Before that (and in previews-only mode, 17–64 cells) the preview levels itself: its sky is its own median of pixels with data (`GreyImage.sky`, exactly `(p50 − p2)/(p98 − p2)`; a preview clipped at p98 cannot measure p99.5), and `PREVIEW_SPREAD = (p99.5 − p50)/(p98 − p2)` stands in for the spread, measured once from NGC 2862 F158's level-2 histogram (Task 5's cached build) and derived in a comment. (Final fix wave: one field's `PREVIEW_SKY` for every cell drew grey fog.)

**Phase A carry-overs (final review):** `previewMesh`'s doc says the PNG is sampled at v = 1 − t; `packDisplay` clamps a tiny `spread` on the CPU (rgba16float overflows past ~65504) and guards black == white in the stretch. Textures live in a `createCache` keyed by `chunkId(key)` / `cell|filter`. Never subscribes to Aladin events.

- [x] Test `packDisplay lays each layer at a 256-byte stride with weight, sky, spread, filterGain` (offsets in floats: record k starts at `k·64`; values at the WGSL table's positions).
- [x] No other unit test: the device code is checked by the GPU check (Task 17) and the milestone (Task 19).
- [x] Commit.

### Task 17: The overlay over Aladin, in the saga context

**review: yes**

**Files:** `packages/explorer/src/services/skyAdapter/aladin/overlayHost.ts` (create), `packages/explorer/src/services/skyAdapter/createSkyAdapter.ts`, `packages/explorer/src/@types/sky/SkyAdapter.ts`, `packages/explorer/src/@types/store/SagaContext.ts`, `packages/explorer/src/components/containers/SkyViewContainer.tsx` (modify), `tools/gpuCheck/{gpuCheck.ts,page/projectionCheck.ts}` (modify/create).

**Contract:** `SkyAdapter` gains `readonly overlayHost: OverlayHost`: `insertCanvas` puts the canvas before `aladin.view.catalogCanvas` (no z-index); `readView` returns `{ centre: getRaDec(), fovDeg: getFov()[0], rotationDeg: getRotation(), size: [view.width, view.height], dpr: devicePixelRatio }` (Aladin floors its div; use `view.width/height`). `SagaContext` gains `mosaicOverlay: MosaicOverlay | null` (null when unsupported or lost). `SkyViewContainer`: after the adapter resolves, `createMosaicOverlay(adapter.overlayHost)`; on success set the context and dispatch `gpuStatusChanged('ready')`; on rejection set `null` and dispatch `'unsupported'`; on `lost` set `null` and dispatch `'lost'`. Then `skyReady` as today.

- [x] Phase A carry-over: the GPU check reuses the overlay's `packDisplay` / pipeline helpers instead of its own copies where Task 16 made them exportable.
- [x] GPU check gains `projection`: in the running app, overlay a scene of real skycells, compare each projected corner with `aladin.world2pix` across fov 2°, 0.5°, 0.05°, 0.01° and a 30° rotation; pass ≤ 0.5 device px (spike measured ≤ 0.32). `npm run gpu-check` → both checks PASS.
- [x] No unit test (wiring).
- [x] Commit.

### Task 18: Level source and the streaming saga

**review: yes**

**Files:** `packages/explorer/src/services/levelSource/levelSource.ts`, `packages/explorer/src/services/levelSource/levelSource.constants.ts`, `packages/explorer/src/@types/levels/LevelSource.ts`, `packages/explorer/src/store/mosaic/mosaicSaga/streamLevelsSaga.ts`, `packages/explorer/src/store/mosaic/mosaicSaga/utils/{touchResident,nextRequests}.ts`, `packages/explorer/src/@types/levels/StreamRun.ts`, `packages/explorer/src/store/store.ts` (modify: provide `levelSource` when `import.meta.env.DEV`), `packages/explorer/src/@types/store/SagaContext.ts` (modify), `packages/explorer/tests/sagas/streamLevelsSaga.test.ts`, `packages/explorer/tests/levels/{touchResident,levelSource}.test.ts` (create).

**Contract:**

```ts
type LevelSource = {
  manifest(coadd: CoaddRef, signal: AbortSignal): Promise<LevelManifest>;   // polls 202 using Retry-After (s), doubling to 16 s; throws on 4xx/5xx with the body's reason
  chunk(coadd: CoaddRef, key: ChunkKey, signal: AbortSignal): Promise<LevelChunk>;   // decodeChunk (carry-over: a Float32Array view, no copy, when the body is 4-byte aligned)
  edges(coadd: CoaddRef, signal: AbortSignal): Promise<LevelImage>;
};
createLevelSource(fetcher?: typeof fetch): LevelSource
type StreamRun = { manifests: Record<string, LevelManifest>; inFlight: Map<string, AbortController>; finished: Set<string>; failed: number; done: number; total: number };
type ResidentChunks = { ids: string[] };                  // owned by mosaicSaga, outlives a run (final fix wave)
touchResident(resident: string[], id: string, limit: number): { resident: string[]; evicted: string[] }
streamLevelsSaga(scene: OverlayScene, resident: ResidentChunks): Generator   // one run per scene; prunes resident to it
```

**Behaviour:** one prioritised queue per run: manifests and edges for every scene coadd (visible cells first), ≤ 2 in flight; chunks from `wantedChunks`, ≤ 4 in flight, a coadd's chunks only after its manifest. On each view event (`skyEventsSaga`'s view action) and each manifest arrival: recompute wants; abort in-flight requests no longer wanted. Chunk → `overlay.uploadLevel`; `touchResident` with `RESIDENT_CHUNK_LIMIT = 256` (≈ 370 MB of r32float) → `overlay.evict`. Manifest → `SceneCoadd.manifest` filled, `overlay.setScene`; manifests and edges are also handed to `measureSaga` (Task 21) via a `levelManifestArrived` / `levelEdgesArrived` action (mosaic slice, no reducer state). `mosaicProgress` throttled to coarse-level (level ≥ 3) arrivals; a failed manifest or chunk counts in `failed`.

- [x] Test (`levelSource`, fake fetch) `a 202 is polled with Retry-After then resolves`; `an abort stops the polling`.
- [x] Test `touchResident evicts the least recently used past the limit`.
- [x] Test (saga with fakes) `never more than 2 manifests and 4 chunks in flight`; `a coadd's chunks wait for its manifest`; `a chunk scrolled out of view is aborted`.
- [x] Commit.

### Task 19: The mosaic draws on the GPU

**review: yes** · **📸 screenshot milestone** (the first float tile in the app)

**Files:** `packages/explorer/src/store/mosaic/mosaicSaga.ts`, `packages/explorer/src/store/mosaic/mosaicSaga/{currentPlanSaga,showPlanSaga,followDisplaySaga,showPreviewsSaga}.ts`, `packages/explorer/src/store/mosaic/mosaicSaga.constants.ts`, `packages/explorer/src/@types/mosaic/{PlannedTile,MosaicLayer}.ts` (`MosaicLayer` drops `color`, gains `filter`), `currentMixSaga` (Task 15) for the plan's mix, `packages/explorer/src/utils/mosaic/{planMosaic,mosaicSignature,mosaic.constants,toScene,previewGrey,noDataMask}.ts`, `packages/explorer/src/services/previewCache/previewCache.ts` (add `fetchPreviewGrey`), `packages/explorer/src/services/buildTile/utils/previewUrl{,.constants}.ts` → `packages/explorer/src/services/previewCache/utils/`, tests: `packages/explorer/tests/sagas/{mosaicSaga,followDisplaySaga,currentPlanSaga}.test.ts` (modify), `packages/explorer/tests/mosaic/{mosaicSignature,planMosaic,previewGrey}.test.ts` (modify/create).

**Contract:**

```ts
type MosaicLayer = { readonly filter: FilterId; readonly coadd: CoaddRef };   // colour gone: it is a uniform now
type PlannedTile = { name: string; corners: Vec2[]; layers: MosaicLayer[] };
toScene(plan: OkMosaicPlan): OverlayScene
previewGrey(image: ImageData, size: number): GreyImage   // previewValue / 255; NaN where noDataMask; noDataMask now takes ImageData
fetchPreviewGrey(coadd: CoaddRef, signal: AbortSignal): Promise<GreyImage>   // decoded at PREVIEW_GREY_PX = 540
```

**Behaviour:** `mosaicSaga` signature = cells + mixed filters (`mosaicSignature` over `layers`, no colour), so a render edit or colour pick never restarts it; `MOSAIC_WRITERS` keeps `mixChanged` (a colour-only pick yields the same signature, so nothing restarts); `RETRY_WRITERS` drops it. On change: `overlay.setScene(toScene(plan))` then `overlay.setDisplay(selectMosaicDisplay(state, mix))`, `showPreviewsSaga` (every cell × mixed filter: `fetchPreviewGrey` → `uploadPreview`), then `streamLevelsSaga` when ≤ `MAX_FLOAT_SKYCELLS` (16) cells and `levelSource` exists; `mosaicPreviewsOnly()` for 17–64 cells or without `levelSource` (production build); `mosaicCapped()` over 64; `overlay.clear()` on an empty or capped plan. `followDisplaySaga` on `DISPLAY_WRITERS` → `overlay.setDisplay(selectMosaicDisplay(state, yield* currentMixSaga()))` (the only path from a render edit to the GPU); without an overlay it does nothing. The old Aladin path is no longer called (Task 20 deletes it).

- [x] Test `a render edit or colour pick calls setDisplay and fetches nothing` (saga with fake overlay, level source and preview fetcher).
- [x] Test `17 skycells give previews only; 65 cap`; `a mix change restarts the plan, a colour pick does not` (signature).
- [x] Test `previewGrey marks edge-joined white as NaN and keeps an enclosed white core` (4×4 ImageData by hand).
- [x] **📸 Capture:** `npm run shot -- 'ra=141.18&dec=26.75&fov=0.5'` after selecting NGC 2862's skycells (throwaway Playwright: Shift-drag a box, then wait until `mosaic.status === 'ready'` via a store read, or 120 s on a cold cache) at 1728×1000 and 400×800; plus one shot taken ~2 s after selecting (previews in the mix's colours) and one zoomed to fov 0.05° (level 0 chunks). The owner sees: previews first, then one colour float image.
- [x] Commit.

### Task 20: Delete the Aladin PNG path and the CPU compose

**Files (delete):** `packages/explorer/src/services/skyAdapter/layers/mosaicLayer{,.constants}.ts`, `packages/explorer/tests/mosaic/mosaicLayer.test.ts`, `packages/explorer/src/@types/layers/{MosaicLayer,PlacedImage}.ts`, `composeLayers` + its test + `@types/mosaic/DecodedLayer.ts`, `packages/explorer/src/services/buildTile/`, `packages/explorer/src/utils/mosaic/skycellWcs.ts` + `tests/mosaic/skycellWcs.test.ts`, `packages/explorer/src/@types/mosaic/{WcsHeader,MosaicTile,RgbaImage,MosaicRun}.ts`, `packages/explorer/src/store/mosaic/mosaicSaga/{flushBatchSaga,tileWorkerSaga,buildMosaicSaga}.ts` + `utils/createMosaicRun.ts` + `tests/sagas/mosaicSagaBatches.test.ts`, `NODATA_BYTE` only if `noDataMask` no longer reads it, `MOSAIC_TILE_PX`, `MOSAIC_BATCH`, `MOSAIC_CONCURRENCY`. **Modify:** `SkyAdapter` (drop `showMosaic`, `setMosaicOpacity`, `clearMosaic`), `createSkyAdapter.ts`, any remaining `opacityChanged` reference.

**Kept:** `previewCache`, `previewUrl` (moved), `PREVIEW_CORNER_ORDER`, `MAX_MOSAIC_SKYCELLS`.

- [x] Grep afterwards across `packages/` (excluding `dist/`): `mosaicLayer`, `MosaicTile`, `RgbaImage`, `WcsHeader`, `skycellWcs`, `buildTile`, `showMosaic`, `clearMosaic`, `setMosaicOpacity`, `flushBatchSaga`, `tileWorkerSaga`, `buildMosaicSaga`, `opacityChanged`, `MOSAIC_TILE_PX`, `composeLayers`, `DecodedLayer` → no hits.
- [x] No new test (deletion); the suite, typecheck and build stay green.
- [x] Commit.

### Task 21: Pooled stats and matched seams

**review: yes** · **📸 screenshot milestone** (seams matched)

**Files:** `packages/explorer/src/store/mosaic/measureSaga.ts`, `packages/explorer/src/store/mosaic/measureSaga/{poolStatsSaga,solveSeamsSaga}.ts`, `packages/explorer/src/store/@global/sagas/rootSaga.ts` (modify), `packages/explorer/tests/sagas/measureSaga.test.ts` (create).

**Behaviour:** on `levelManifestArrived` whose coadd is not in `pooled` → `statsMeasured` (the reducer merges); on `levelEdgesArrived` → keep the run's edges by fileSetName, then `neighbourPairs` over the plan's manifests, `pairOffset` per pair (skip null), `solveOffsets` → `offsetsMeasured`. Both throttled (500 ms). Floats for a filter draw once `measured` (Task 15), so previews stand in until then.

**Owner requirement (2026-12-12): seamless, press-image parity.** A quantitative seam acceptance check, not only screenshots: across every shared cell boundary of a ≥ 2×2-cell, ≥ 2-filter selection, the median step in displayed intensity across the boundary (a strip of a few px each side) at ≥ 2 zoom levels including a coarse one is within the per-pixel noise at that level (threshold stated in the check and the ledger; measured numbers reported). Also no seam at chunk borders or level switches, and no crack (alpha-0 pixels) along a boundary. Anything in the design that makes a seam unavoidable (per-cell stretch, a level mismatch between neighbours, mesh cracks) is fixed within Tasks 16–21 with a ruling. Previews-only mode (17–64 cells) keeps MAST's per-image stretch and is exempt.

- [x] Test `a re-seen coadd dispatches nothing new` and `edges for a 3-tile chain dispatch the hand-solved offsets` (reuse Task 9's numbers through fake edges). The first was deleted in the final fix wave: the reducer owns the pooled guard, and `mosaicSlice.test` pins it.
- [x] **📸 Capture:** two neighbouring NGC 2862 / program 1020 skycells with a measured offset (spike pair `156p09 x34y62 / x35y62`, F158, offset +0.030): shots with Background on and off (toggle through the store in the throwaway script until Task 24 has the checkbox), cropped 1:1 at the shared edge, stretch black lowered to show the sky. On: no step; off: a visible step.
- [x] Commit.

### Task 21b: Highlights keep their colour; saturated cores are white, not holes (owner report, 2026-12-12)

**review: yes** · **📸 before/after crops**

Owner report: "still overexposed regions with weird colours" in the Task 19 shots — saturated star/galaxy cores, colour fringes, a green-tinted lifted background in the bright-star cell. Test-first; own commit(s).

1. **Colour-preserving highlights.** Never clip channels independently. In the resolve, after combine (every combine mode: add, lupton, and the colormap paths where it applies) and after `gain`, if max(R,G,B) > 1 scale the pixel's RGB by 1/max (Lupton / Siril RGB-blend style), then sRGB-encode. The shader is not vitest-testable: pin it with a GPU-check case (a page check like `nanBilinearCheck`, through the overlay's own pipelines/packers): a hand-built bright pixel (e.g. linear RGB (3, 1.5, 0.75) after gain) must come out with its hue ratio kept (2 : 1 : 0.5 → (1, 0.5, 0.25) linear before sRGB), hand-computed expected bytes. If a TS helper is genuinely needed for the expected value, it lives in the check, not as a mirror in `src/`.

2. **Saturated cores are saturated, not missing.** In a coadd, NaN islands not connected to the no-coverage region (the NaN region joined to the image edge) are saturated pixels. Detect at build time in `packages/data` (flood-fill from the edge-joined NaN region over the cropped source, as `feat/v0-task8`'s `3db8927` did for preview white — `packages/explorer/src/utils/mosaic/noDataMask.ts` is the explorer twin; the data package needs its own pure util over Float32Array) and encode them as `+Infinity`; NaN keeps meaning "no data". Follow it through: binning (`finiteBlockMean` today treats ±Infinity as no data — a block with any +Inf must stay +Inf, i.e. saturated propagates to coarse levels), the histogram (excludes non-finite), edges + `pairOffset` (exclude non-finite), the chunk codec (round-trips +Inf), and the shader's `sampleFinite` (an +Inf sample counts as a valid sample whose value is the layer's white point — the value that normalises and stretches to the stretch's white — substituted BEFORE interpolation so bilinear never mixes Inf). Measure first: report the island sizes found in NGC 2862 F158 (`r01020_p_v04003001005001_142p27x59y40_f158`) and in the bright-star cell from the Task 19 shots; if any interior NaN island is plainly not a saturated core (e.g. a large masked hole), add a size cap as a named constant with a ruling. Cached builds under `<main checkout>/.data-cache/levels/` predate the encoding: bump whatever makes old builds rebuild (a manifest/format version), or clear the cache via the plugin's `cache:clear`; say which.
   Tests (hand-computed): a 6×6 source with an edge-joined NaN border and an enclosed NaN pair → the pair becomes +Inf, the border stays NaN; binning a 2×2 block with one +Inf gives +Inf, an all-NaN block gives NaN; the histogram ignores +Inf; the codec round-trips +Inf and NaN.

3. **White point check.** Confirm `normalise` uses the pooled p99.5 across the selection's coadds (Task 21 pools) and not one cell. Report whether NGC 2862's core still clips hard after 1 and 2; if it does, note it for the look iteration (softening / highlight shoulder) — do not tune presets now.

📸 Before/after crops (headless GPU Chromium only): the bright-star cell and NGC 2862's core, same view, before = HEAD before this task's commits, after = with them. Save as `shots/task21b-{star,core}-{before,after}.png`.

### Task 22: Recipe persistence

**review: yes**

**Files:** `packages/explorer/src/services/recipeFiles/recipeFiles.ts`, `packages/explorer/src/@types/recipe/RecipeFiles.ts`, `packages/explorer/src/store/recipe/recipePersistenceSaga.ts`, `packages/explorer/src/store/recipe/recipePersistenceSaga/{hydrateSaga,saveSaga,deleteSaga}.ts`, `packages/explorer/src/utils/recipe/{bakeColours,newestById}.ts`, `packages/explorer/src/store/recipe/recipe.constants.ts` (modify: storage keys, debounce), `packages/explorer/src/store/store.ts` + `SagaContext.ts` (modify: `recipeFiles`), `packages/explorer/tests/sagas/recipePersistenceSaga.test.ts`, `packages/explorer/tests/recipe/bakeColours.test.ts` (create).

**Contract:**

```ts
type RecipeFiles = { list(): Promise<unknown[]>; put(recipe: Recipe): Promise<void>; remove(id: string): Promise<void> };   // /recipes; rejects when unreachable
bakeColours(recipe: Recipe, mix: MixLayer[]): Recipe   // any MixLayer.color present → colour becomes fixed with layerColours(…) for the mix; else unchanged
newestById(a: Record<string, Recipe>, b: Record<string, Recipe>): Record<string, Recipe>
```

**Behaviour:** start: read `localStorage['roman-explorer:recipes']` (saved map) and `['roman-explorer:recipe-current']`, `recipeFiles.list()`; each entry through `parseRecipe` (issues collected, entry skipped); `newestById` by `updatedAt`; `libraryLoaded`. `current` written to localStorage 500 ms after the last change. `recipeSaved` (only from a user-saved source): same id, new `updatedAt`; `recipeSavedAs(name)`: `crypto.randomUUID()`; both bake → `recipeStored` → localStorage + `put` → `diskStatusChanged('saved' | 'unreachable' | 'failed')`. `recipeDeleted` → both stores; `recipeRestored` → `put` again.

- [x] Test `a corrupt localStorage entry leaves the presets and reports an issue`.
- [x] Test `an unreachable server still saves locally and says so` (`disk 'unreachable'`, localStorage written).
- [x] Test `Save keeps the id, Save as makes a new one`; `saving bakes overrides into fixed colours` (`bakeColours`: spread over F106/F158 with F158 overridden `[1,0,1]` → fixed `{F106: [0,0,1], F158: [1,0,1]}`).
- [x] Commit.

### Task 23: Recipe row, exposure controls and status

Load `create-component` and `ui-ux.md` first. Design brief: person and job from the spec's Intent; surface = the area panel under the filter chart; states per the spec's UI list; widths 1728 and 400.

**Files:** `packages/explorer/src/components/AreaPanel/RecipeRow/{RecipeRow.tsx,RecipeRow.module.css,RecipeRow.constants.ts}`, `packages/explorer/src/components/AreaPanel/ExposureControls/{ExposureControls.tsx,ExposureControls.module.css}`, `packages/explorer/src/components/recipe/StepField/{StepField.tsx,StepField.module.css}` (one field from a `FieldSpec`, reused by the editor), `packages/explorer/src/components/AreaPanel/MosaicStatus/{MosaicStatus.tsx,MosaicStatus.constants.ts}` (modify), `packages/explorer/src/components/AreaPanel/{AreaPanel.tsx,AreaPanel.module.css}` (modify), `packages/explorer/src/components/AreaPanel/OpacitySlider/` (delete: opacity is an exposure control), `packages/explorer/src/components/containers/AreaPanelContainer.tsx` (modify), `packages/explorer/src/recipes/recipes.constants.ts` (modify: `EXPOSURE_FIELDS` = stretch black, white, softness; display opacity).

**Behaviour (spec UI):** native `<select>` with groups "Presets" and "Saved"; "Modified" as text when `selectIsModified`; "Reset" returns to the source; "Save" only for a modified user-saved recipe; "Save as…" opens an inline name field (Enter saves, Escape cancels, typed name kept on a click away); a saved recipe's Delete → status "Deleted · Undo" (`recipeRestored`, the deleted recipe held in the container's state), no dialog. Save status `role="status"`: "Saved" · "Saving…" · "Saved in this browser only, dev server unreachable" · "Not saved: <reason>"; parse issues `role="alert"` naming the step and the fix. Status lines: "Building 5 of 36 tiles · previews shown"; "Select 16 skycells or fewer for full resolution · previews shown"; "2 tiles failed · Build again"; "Colour previews need WebGPU. Open this page in Chrome or Edge." in place of the controls; "Colour previews stopped · Reload page"; production build: "Full resolution needs the dev server · previews shown"; empty mix: "Pick a filter in the chart".

- [x] No unit test (layout; the logic is in Tasks 7, 15, 22).
- [x] Commit.

### Task 24: The step editor

**📸 screenshot milestone** (recipe editor)

**Files:** `packages/explorer/src/components/recipe/StepEditor/{StepEditor.tsx,StepEditor.module.css,StepEditor.constants.ts}`, `packages/explorer/src/components/recipe/StepRow/{StepRow.tsx,StepRow.module.css}`, `packages/explorer/src/components/recipe/FilterNumbers/{FilterNumbers.tsx,FilterNumbers.module.css}`, `packages/explorer/src/components/recipe/FilterColours/{FilterColours.tsx,FilterColours.module.css}`, `packages/explorer/src/components/containers/StepEditorContainer.tsx`, `packages/explorer/src/components/AreaPanel/AreaPanel.tsx` (modify: collapsed "Steps" section via the shared `CollapsibleSection`) (create unless noted).

**Behaviour (spec sketch):** "Prepare · fixed" lists `PREP_ROWS` read-only; "Render · instant" lists registry rows in order with their `summary`. Optional steps carry a checkbox (`stepEnabled`); required ones a tick, no control. One row open at a time, showing its `FieldSpec` fields via `StepField` and "Reset step". `normalise` lists the mixed filters with measured sky/spread (dim, `tabular-nums`) and an override and gain per filter; `colour` switches mode, `fixed` shows a swatch per mixed filter. Escape collapses the open row, then the section. Background row summary: "match neighbours · N offsets".

- [x] No unit test (layout).
- [x] **📸 Capture** (NGC 2862 selected, floats ready): the panel with Steps open and Stretch open, at 1728 and 400; the same after switching to MAST-like and to NASA Carina; a stretch slider dragged (image changes, no refetch in the network log).
- [x] Commit.

**Deferred (review minors):** Softness, and since Phase C "Soften at" and Sigmas, render under the linear curve, where they do nothing; `showWhen` cannot express "curve ≠ linear", and widening it is not worth one case.

### Task 25: Every UI state, both widths, and the self-check

**📸 screenshot milestone** (all states)

**Files:** none committed unless the critique finds a fix (then the touched component files). Scripts and images in the session scratchpad.

| State | How to reach it in the throwaway script |
|---|---|
| Empty mix | toggle every band off |
| One filter (grey to white) | a one-band mix |
| Loading (previews in the mix's colours) | shot right after selecting, cold cache |
| Partial (a cell lacks a mixed filter) | NGC 2862 box with F184 in the mix where a cell's F184 preview 404s (`248p46x38y37`, program 1022) or any partial cell |
| 17–64 skycells | a wider box |
| Capped | a box over 64 |
| Failed tiles | answer `/levels/**/manifest.json` with 500 through Playwright routing → "N tiles failed · Retry" |
| No WebGPU | launch Chromium with `--disable-gpu` and WebGPU off → the notice replaces the controls |
| GPU lost | `device.destroy()` on the overlay's device from page context |
| Production build | `npm run build && npx vite preview` → previews only + the dev-server line |
| Longest content | 8 filters mixed, every step opened in turn |

- [x] Each state at 1728×1000 and 400×800, looked at.
- [x] Keyboard only: Tab through the recipe row, sliders and step rows; Enter/Escape on Save as…; Escape collapses the open row then the section; focus ring visible. At 400 nothing overflows; targets ≥ 24 px.
- [x] One `ui-ux.md` critique pass per section; fix major and blocking; remove one thing.
- [x] Report: person-and-job line, the layouts considered (spec: (a) picked), two screenshots per state, one line per self-check item.

## Phase C — noise from the data, checksums on download

Spec: "Phase C: noise from the data, checksums on download". Tasks 27–31 run after Task 25; Task 26 (close-out) runs last, so its audits and ADRs cover Phase C.

- Ruling: the `PREP_ROWS` Verify row lands with Task 31, not Task 27 — Tasks 27–28 run as a server-side stream beside the recipe-UI stream, which edits `recipes.constants.ts`; the row only shows once Task 31 renders it — cost if wrong: none, one line moves.

### Review focus additions

6. **σ for the wrong level.** The fade's σ must be the drawn chunk's level (since fix wave S1, `fadeSigma` from `OverlayDraw.level`). A level-0 σ on a level-3 chunk makes the softness 2–8× off with no error. Check `planDraws` and the bind-group cache key (Task 30).
7. **The MD5 covers exactly the used bytes.** The hash covers bytes `[6 + headerSize, 6 + headerSize + usedSize)` of the block: not the header, and not `allocatedSize`. A mismatch must leave no manifest (Task 27 test).
8. **null in JSON, NaN on the GPU.** `JSON.stringify(NaN)` writes `null`. The build writes `null` explicitly, and the client drops `null` cells when it pools σ, never reading them as 0: a σ of 0 divides by zero in the fade (Tasks 28, 30).
9. **Byte layouts move in step.** The `overlayShaders.constants.ts` contract comment, `packDisplay`, `display.wgsl` and `accumulate.wgsl` change together. The `packDisplay` test pins the new offsets (Task 30).

### Task 27: Block checksums are verified on download

**review: yes**

**Files:** `packages/data/src/@types/asdf/BlockHeader.ts`, `packages/data/src/utils/asdf/{parseBlockHeader,asdf.constants}.ts`, `packages/data/src/devServer/levels/buildCoaddLevels.ts` (modify), `packages/data/src/devServer/levels/blockMd5.ts` (create), `packages/data/tests/asdf/parseBlockHeader.test.ts`, `packages/data/tests/devServer/buildCoaddLevels.test.ts` (modify).

**Contract:**

```ts
type BlockHeader = { headerSize; flags; compression; allocatedSize; usedSize; dataSize; checksum: Uint8Array | null };   // checksum: bytes 38–53; null when all 16 are 0
blockMd5(used: Uint8Array): string                     // lowercase hex, node:crypto; lives in devServer (I/O layer), not utils
```

`BLOCK_CHECKSUM_OFFSET = 38` and `BLOCK_CHECKSUM_BYTES = 16` go in `asdf.constants.ts`. `decodeSource` in `buildCoaddLevels.ts` hashes `bytes.subarray(from, from + usedSize)` before `decodeLz4Chunks`.
- **Mismatch:** throw `` `${fileSetName}: block ${source} MD5 mismatch (header ${expected}, read ${actual}); the download is corrupt` ``.
- **No checksum:** log ``levels: `${fileSetName}` block `${source}` has no checksum`` and carry on.

Real coadds carry checksums: NGC 2862 F158 block 0 is `17c7cd3d5dbcf5027026ca1a3345aa45`, measured 2026-12-12.

- [ ] Test `parseBlockHeader reads the checksum and null for all zeros`: extend the synthetic 54-byte header with 16 bytes `0x01…0x10` → `checksum` equals them; with all zeros → `null`.
- [ ] Test `a block whose bytes differ from its MD5 fails the build and writes no manifest`: the existing synthetic ASDF gets its header checksum set to the real MD5 of its used bytes (computed in the test with `node:crypto`), and the build passes. Flip one byte of the used data and the build rejects with `/MD5 mismatch/`, and `readManifest` is null.
- [ ] Commit.

### Task 28: Measured σ grids in the manifest

**review: yes**

**Files:** `packages/data/src/utils/noise/{robustSigma,sigmaGrid,noise.constants}.ts`, `packages/data/src/@types/levels/SigmaGrid.ts`, `packages/data/tests/noise/{robustSigma,sigmaGrid}.test.ts` (all create). `packages/data/src/@types/levels/LevelManifest.ts`, `packages/data/src/devServer/levels/{buildCoaddLevels,levelStore}.ts`, `packages/data/src/utils/levels/levels.constants.ts` (`LEVEL_MANIFEST_VERSION = 2`), `packages/data/tests/devServer/{buildCoaddLevels,levelsPlugin}.test.ts` (modify). The `utils/noise/` folder is new because `utils/levels/` is at its 12-entry cap.

**Contract:**

```ts
type SigmaGrid = { cells: number; levels: (number | null)[][] };   // levels[k]: cells×cells, row-major, row 0 = array row 0; MJy/sr
robustSigma(values: Float32Array, minCount: number): number | null
  // iterate ≤ SIGMA_CLIP_ITERATIONS (5): m = median, σ = MAD_TO_SIGMA (1.4826) · MAD, keep |v − m| ≤ SIGMA_CLIP (3) · σ;
  // stop when nothing is dropped; null when fewer than minCount values remain or σ is 0
sigmaGrid(image: LevelImage, cells: number, sampleMax: number, minCount: number): (number | null)[]
  // cell side = image side / cells (throws if not whole); finite pixels on a fixed stride so ≤ sampleMax per cell
type LevelManifest = { …as today; version: 2; sigma: SigmaGrid }
```

`noise.constants.ts` holds `SIGMA_GRID = 6`, `SIGMA_SAMPLE_MAX = 40_000`, `SIGMA_MIN_COUNT = 100`, `SIGMA_CLIP = 3`, `SIGMA_CLIP_ITERATIONS = 5` and `MAD_TO_SIGMA = 1.4826`.
- **In the build:** `pyramidOf` calls `sigmaGrid` on each level as it bins it. Each level stores its own measured σ, never σ_0/2^L: drizzle correlates neighbours, so the √n law gives too small a σ on real data.
- **Speed:** sort each cell's sample once; clipping narrows a window over the sorted sample, and the median and MAD are read off that window. The build log adds `σ grids <ms>`, and the budget is ≤ 300 ms per coadd.
- **The store:** `levelStore.readManifest` answers the manifest only when `version === LEVEL_MANIFEST_VERSION`, null otherwise, so an old cache rebuilds in place. The atomic writes overwrite it.

- [ ] Test `robustSigma clips an outlier by hand`: `[1, 2, 4, 8, 100]` with minCount 3 → 2.2239 (± 1e-6). The first pass gives median 4, MAD 3 (σ 4.4478) and drops 100; the second gives median 3, MAD 1.5 and keeps all, so σ = 1.4826 · 1.5. Without clipping the answer would be 4.4478. Also `fewer than minCount finite values → null`.
- [ ] Test `robustSigma finds the sky σ under sources`: 10 000 seeded Gaussian values, σ 0.1 (a Box–Muller over a fixed LCG in the test), plus 1 000 at +5 … +50 → within 3 % of 0.1.
- [ ] Test `sigmaGrid lays cells row-major from array row 0 and nulls empty cells`: a 60×60 image with cells 6. Cell (r, c) alternates ±s with s = 0.01·(r·6 + c + 1), so median 0 and MAD s. Expect `grid[r·6 + c]` = 1.4826·s; cell (5, 5) is all NaN → `null`.
- [ ] Test `σ halves per 2×2 bin on independent noise` (pins the estimator to the √n law): a 240×240 seeded Gaussian, σ 1 → the mean of `sigmaGrid(binLevel(img))` over the mean of `sigmaGrid(img)` is 0.5 ± 0.03.
- [ ] Extend `a build writes every chunk, the edges and the manifest`: `sigma.levels` holds 6 arrays of 36.
- [ ] Test (levelsPlugin) `a version-1 manifest on disk counts as absent and rebuilds`: seed the temp dir with a v1 manifest → 202, then a v2 manifest.
- [ ] Report, not a test: build NGC 2862 F158 for real and log the median σ per level, plus the ratio between neighbouring levels (the correlated-noise factor; independent noise would give 0.5).
- [ ] Commit.

### Task 29: The fade step and noise-aware softening in the recipe

**review: yes**

**Files:** `packages/shared/src/@types/recipe/FadeStep.ts` (create; D3 moves the step types to `recipe/steps/`), `packages/shared/src/@types/recipe/{Step,StretchStep}.ts` (modify), `packages/shared/src/@types/recipe/StretchCurve.ts` (delete; the folder is at its 12-entry cap, and importers read `StretchStep['curve']` as they already read `CombineStep['mode']`), `packages/explorer/src/services/mosaicOverlay/mosaicOverlay.constants.ts` (modify: `CURVE_CODES` key type), `packages/explorer/src/recipes/steps/fadeStep.constants.ts` (create), `packages/explorer/src/recipes/steps/{background,normalise,stretch,colour,combine,display}Step.constants.ts` (modify: `order`, stretch fields), `packages/explorer/src/recipes/recipes.constants.ts` (modify: registry entry, `EXPOSURE_FIELDS`), `packages/explorer/src/@types/recipe/FieldSpec.ts` (modify), `packages/explorer/src/recipes/presets/*.json` (modify), `packages/explorer/src/@types/mosaic/MosaicDisplay.ts`, `packages/explorer/src/utils/recipe/mosaicDisplay.ts` (modify), `packages/explorer/tests/recipe/{parseRecipe,mosaicDisplay}.test.ts` (modify).

**Contract:**

```ts
type FadeStep = { kind: 'fade'; k: number };                         // σ; pixels below kσ above sky fade to sky
type StretchStep = { kind: 'stretch'; curve: 'asinh' | 'linear' | 'log'; black: number; white: number;
                     softness: number; soften: 'fixed' | 'noise'; noiseSigmas: number };
type Step = BackgroundStep | NormaliseStep | FadeStep | StretchStep | ColourStep | CombineStep | DisplayStep;
type FieldSpec = …number variant gains `showWhen?: { key: string; equals: string }`;  // field hidden unless step[key] === equals
type MosaicDisplay = { …as today; fade: number | null };            // k, null when the recipe has no fade step
```

- **Registry order:** background 1, normalise 2, fade 3 (optional, default `k` 2), stretch 4, colour 5, combine 6, display 7. Orders are not persisted, so renumbering is safe.
- **Fade fields:** number `k`, 0.5–10, step 0.5, linear, unit `σ`. Summary: `` `below ${k}σ → sky` ``.
- **Stretch defaults** gain `soften: 'fixed'` and `noiseSigmas: 20` (fix wave: was 3; measured to match the fixed look at softness 0.15). The registry default stays `'fixed'` so saved recipes keep their look; presets set `'noise'` explicitly.
- **Stretch fields:** a choice `soften` ("Soften at", fixed | noise); `softness` gets `showWhen { key: 'soften', equals: 'fixed' }`; a number `noiseSigmas` ("Sigmas", 0.5–50, log, unit `σ`; fix wave: was 0.5–20) gets `showWhen { key: 'soften', equals: 'noise' }`. Summary: `asinh · soft 0.05` or `asinh · soft 3σ`.
- **`EXPOSURE_FIELDS`** adds `stretch.noiseSigmas` after `softness`; `showWhen` decides which of the two renders.
- **Presets:** `spread-hues`, `fixed-hues` and `nasa-carina` get `"soften": "noise", "noiseSigmas": 20` (the Phase C fix wave's measurement; it supersedes Task 30's retune to 4); `mast-like` gets `"soften": "fixed"`; none has `fade`.
- **`mosaicDisplay`:** `fade = steps has fade ? fade.k : null`.

- [ ] Test `a stretch without soften parses to fixed` (a saved v1 recipe keeps its look) and `a recipe with fade lists it between normalise and stretch`.
- [ ] The existing `every preset parses` and `registry invariants` tests cover the rest. Add no preset-value test.
- [ ] Test `mosaicDisplay carries fade k, null without the step`.
- [ ] Commit.

### Task 30: The GPU draws with σ

**review: yes** · **📸 screenshot milestone** (noise-aware stretch and fade)

**Files:** `packages/explorer/src/services/mosaicOverlay/shaders/{display,accumulate,resolve}.wgsl`, `packages/explorer/src/services/mosaicOverlay/shaders/overlayShaders.constants.ts` (layout comment), `packages/explorer/src/services/mosaicOverlay/gpu/{pipelines,textures}.ts`, `packages/explorer/src/services/mosaicOverlay/createMosaicOverlay.ts`, `packages/explorer/src/services/mosaicOverlay/@types/OverlayDraw.ts`, `packages/explorer/src/services/mosaicOverlay/utils/{packDisplay,planDraws}.ts`, `packages/explorer/src/services/mosaicOverlay/mosaicOverlay.constants.ts` (byte sizes, codes) (modify). `packages/explorer/src/services/mosaicOverlay/utils/sigmaTexels.ts` (create). `packages/explorer/tests/overlay/packDisplay.test.ts` (modify). `tools/gpuCheck/{gpuCheck.ts,page/noiseCheck.ts}` (modify/create).

**Contract:**

```ts
type OverlayDraw = { anchor: Vec3; filter: FilterId; fileSetName: string | null; level: number; coreRect: Vec4 };   // coreRect: chunk interior as (x0, y0, w, h) fractions of the core; preview: (0,0,1,1)
sigmaTexels(grid: SigmaGrid, level: number): Float32Array          // cells×cells, null → NaN (never 0)
```

| Binding | Change |
|---|---|
| display (both passes) | 48 B: as today @0–28, then `soften: u32` @32 (0 fixed, 1 noise), `noiseSigmas: f32` @36, `fade: u32` @40 (0 off, 1 on), `fadeK: f32` @44 |
| accumulate g1 b0 layer | 64 B: as today @0–40, then `coreRect: vec4f` @48 |
| accumulate g1 b2 (new) | σ texture of this draw's coadd × level (the fade's), r32float `unfilterable-float`, 6 × 6; previews bind a shared 1×1 NaN |
| accumulate g1 b3 (new) | the same coadd's level-0 σ texture (the stretch's: a finer level's σ is larger, so the drawn level's would raise the softness at every swap); previews bind the 1×1 NaN |
| accumulate targets | `@location(0)` rgba16float as today; `@location(1)` r16float, blend one/one: Σ softness · mean(weight) |
| resolve g0 b2 (new) | the r16float softness target |

**Semantics:**
- `σ = sampleFinite(sigmaTex, coreRect.xy + uv · coreRect.zw, 0)`; `hasσ = !preview && σ.y > 0`.
- `n` is as today. With `fade` on and `hasσ`: `n *= smoothstep(0, fadeK, (v − tileOffset − sky) / σ.x)`.
- `soft = soften == noise && hasσ ? noiseSigmas · σ.x / spread : softness` (gain left out since D10: it is an exposure, so the knee stays at the filter's own noise).
- `stretch(x, d, soft)` takes the softness as an argument. Add mode stretches each layer with its own `soft`; the second target receives `soft · mean(weight)`.
- Resolve: `soft = softTarget / a`. Lupton stretches the intensity with it. Fixed mode writes `softness` everywhere, so one path serves both.

**Bind groups and textures:**
- The overlay fills the σ textures in `setScene` from each `SceneCoadd.manifest.sigma`, one per level. They are cached in `createCache` under `` `${fileSetName}|σ${level}` `` and dropped with the coadd.
- A chunk's bind group key includes the level, so a chunk can never bind another level's σ (Review focus 6).

**Fix wave S1 (coordinator ruling), supersedes the σ textures above.** A per-cell σ drew a step wherever two cells of unequal depth met, so σ is pooled: one number per filter and level, the median of the finite cells of every coadd seen (`poolSigma`, `sigmaMedians`, `mosaic.sigmas`). The layer record carries `stretchSigma` @44 (level 0) and `fadeSigma` @48 (the drawn level), both over the spread, NaN when not pooled; a preview softens by them and draws no fade. Removed: the σ textures and their upload and cache, g1 b2/b3, `sigmaTexels`, `coreRect`, `PREVIEW_CORE_RECT`, the `noise-placement` gpu-check. `OverlayDraw` carries `level` in place of `coreRect`.

- [ ] Test `packDisplay writes the 48-byte display row and coreRect at layer byte 48`: soften `noise` → u32 1 at float 8, noiseSigmas at 9, fade k at 11 with u32 1 at 10. A chunk draw's `coreRect` lands at record floats 12–15, and a preview's is `(0, 0, 1, 1)`.
- [ ] Test `sigmaTexels maps null to NaN`: a grid with one null → that texel `Number.isNaN`, the rest copied row-major.
- [ ] GPU check `noise` (`tools/gpuCheck/page/noiseCheck.ts`), a 2×2 r32float data texture with every value equal, and a 6×6 σ texture of 0.1:
  - (1) Fade: v 1.0, sky 0.9, spread 1, fade k 2, linear 0→1, add → rgb 0.05 (`0.1 · smoothstep(0,2,1)` = 0.1 · 0.5), alpha 1 (± 1e-4).
  - (2) Noise softness: v 1.9, sky 0.9, asinh, black 0, white 2, soften noise, noiseSigmas 2 → rgb `asinh(5)/asinh(10)` = 0.771267, and the softness target 0.2 (± 1e-3, r16float).
  - `npm run gpu-check` → `nan-bilinear`, `projection`, `noise` PASS.
- [ ] **📸 Capture**, at NGC 2862 with program 1020 selected and floats ready (headless GPU Chromium; toggles go through the store in the throwaway script until Task 31 has the controls):
  - (a) Spread hues with soften fixed vs noise, cropped 1:1 across two neighbouring cells of unequal depth: with noise, their noise looks alike.
  - (b) Fade off vs k 2 on the sky.
  - (c) A zoom across one level swap (fov 0.12° → 0.08°), with noise on, as two frames either side: check for the jump in the spec's Risks.
  - Retune `noiseSigmas` in the three presets from (a); the value goes into the preset JSON in this commit.
- [ ] Commit.

### Task 31: Fade and soften in the editor

**📸 screenshot milestone** (editor)

Load `create-component` and `ui-ux.md` first.

**Files:** `packages/explorer/src/components/recipe/StepField/StepField.tsx`, `packages/explorer/src/components/AreaPanel/ExposureControls/ExposureControls.tsx`, `packages/explorer/src/components/recipe/StepEditor/StepEditor.tsx` (modify; the names are those Tasks 23–24 landed), `packages/explorer/src/recipes/recipes.constants.ts` (modify: `PREP_ROWS` gains `{ label: 'Verify', summary: 'MD5 of every block read' }` right after Source).

**Behaviour:**
- A number field whose `showWhen` fails is not rendered: it is absent, not disabled, in both the editor and the exposure controls. Fix wave (coordinator ruling): without σ, noise mode draws with Softness, so Softness shows and Sigmas shows disabled with "needs float data · using Softness" (`drawnStep`, `fieldState`).
- The Fade row is an optional step with a checkbox between Normalise and Stretch.
- The Prepare section shows the Verify row from `PREP_ROWS`.
- With Soften at "noise", the exposure controls show "Sigmas 3 σ" where "Softness" was.

- [ ] No unit test (layout; `showWhen` is one comparison).
- [ ] **📸 Capture** at 1728 and 400: Steps open with Stretch open in fixed and then noise mode; Fade on; the exposure controls in noise mode.
- [ ] Commit.

### File map additions

```
packages/data/src/@types/levels/SigmaGrid.ts · @types/devServer/{BuildLogger,SourceBlock}.ts · utils/noise/{robustSigma,sigmaGrid,sortFloats,noise.constants}.ts · devServer/levels/blockMd5.ts
packages/shared/src/@types/recipe/FadeStep.ts (recipe/steps/ after D3); StretchCurve.ts deleted
packages/explorer/src/recipes/steps/fadeStep.constants.ts · utils/levels/{poolSigma,sigmaMedians}.ts (fix wave S1; sigmaTexels removed)
tools/gpuCheck/page/noiseCheck.ts
```

### Definition of Done additions

**Deliverables:**
- `parseBlockHeader` reads the checksum, and the build verifies block MD5s.
- `robustSigma`, `sigmaGrid`, `SigmaGrid`; `LevelManifest` v2 carries `sigma`.
- `FadeStep`; `StretchStep.soften`/`noiseSigmas`; `FieldSpec.showWhen`.
- The pooled σ per filter and level in the layer record (fix wave S1), the softness target and the 48/64-B layouts.
- GPU check `noise`.

**Observable behaviours:**
- A corrupt download, simulated by patching one byte in a cached fake, answers 500 "MD5 mismatch" once; the retry rebuilds.
- A v1 cache rebuilds on first look.
- With Spread hues, two neighbouring cells of unequal depth show alike noise. Switching Soften to fixed shows the difference within a frame, with no request in the network log.
- Fade k 2 turns the sky's noise flat while sources keep their edges, with no request.
- Previews draw as before while the floats load.
- MAST-like is unchanged.

**Deferred (do not chase):**
- err, weight, context and var arrays.
- A weight-0 mask (no-coverage pixels are already NaN).
- A depth or context view.
- An MD5 toggle.
- Combining layer σ in quadrature for Lupton.
- A finer σ grid.
- Sky steps between exposures inside one coadd: NGC 2862's F213 has a 45° exposure box +0.56σ above its surroundings (F062 −0.25σ), which reads as a diagonal hue edge once black sits at p5. Every filter is finite on both sides, so it is not a coverage edge, and a per-tile offset cannot remove it. It belongs to a later sky-surface background step (look round 1, finding 8).

## Phase D — press-look steps

Spec: "Phase D: press-look steps". Tasks D1–D11 run after Phase C (Tasks 27–31 and its fix waves, HEAD 5649469). D1–D2 pay two Phase C debts; D3 is the ground preparation and lands before D4. Task 26's close-out already ran; Phase D's scoped review re-runs `comment-audit` and `deletion-audit` over D1–D10, and D4 adds the group passes and the identity-when-absent rule to ADR 0002 (recipe-as-data) as a dated note. D11 runs on the owner's ruling (2026-12-13, "the recipe should also include the filter bands"): D11a is its ground preparation and lands first, then D11b–D11d.

- Ruling: each task appends its own display-row fields (D7 → 64 B, D8 → 128 B) rather than one task laying out the whole row — no field exists before its feature — cost: two `packDisplay` test edits.
- Ruling: `planDraws` returns a `DrawPlan` (`{ groups }` in D4, `luminance` added in D7) rather than a new `drawPasses` helper — `services/mosaicOverlay/utils/` is at 11 entries and `planDraws` already reads the layers — cost: none.
- Ruling: the two-point `balance` step is deferred to Phase E — look round 1 found NASA's casts are chosen gains, already `perFilter.gain` — cost if wrong: a cast gains cannot fix brings it back.
- Coordinator ruling (after D6): the pooled histogram is ~7σ coarse at the sky, so every percentile anchor near the sky is a guess. D7b makes the pooled stats exact at the sky before any preset tuning; D7c re-lands neutral sky if it then reproduces the exact-percentile result (18/19/20 at Abell 3128). D6's code was built (f73f1a1) and reverted (482c765) and is what D7c restores.
- Ruling (phase review, fix wave): neutral sky is removed end to end — under noise softening, which every non-MAST preset uses, a shared normalised median sits a different number of σ above black per filter and tints the sky (D10: Abell green, Fornax cyan), and no preset uses it — cost if wrong: it returns with Phase E's two-point balance, its anchors computed through the pixel path (Phase E ruling: an anchor pass, not a CPU stretch twin).
- Ruling (phase review, fix wave): `gpu/encodeFrame.ts` holds the frame's pass sequence, and both `frameLoop` and gpu-check's `groupOnce` call it, so gpu-check proves the app's pass order, not a copy (this also answers frameLoop's size) — cost: one `FramePasses` bag of bindings.
- Ruling (phase review, fix wave): the cross-step rules (a colour map needs Add, luminance needs a hue mode) stay in `parseRecipe` for Phase D; the editor offers the choice and the parse issue explains it. A pure `recipeConflicts` the editor reads is a Phase E item — cost: one after-the-fact issue.
- Ruling (entanglement-radar over this text): a step that draws nothing says why through one registry row field, `StepDef.idle(step, DrawFacts)`, used by Fade (D2) and Luminance (D7), instead of per-kind branches in `StepEditorContainer` or `drawnStep` returning null; the `--url` message is one constant — cost: one optional registry field.
- Ruling (D11, coordinator constraint: the color slice and the recipe must not mirror each other): **the recipe owns the mix.** `Recipe.mix` is its one home and the `color` slice is deleted, rather than the slice owning it with a copy in the recipe (two homes, a modified flag over two slices, the save-time bake kept). A filter's colour lives on its mix entry, so `spread` and `fixed` fold into one `hues` mode — cost: recipe `version` 2 with one upgrade, seven preset files, the `FilterColours` swatch row deleted. Owner ruling (later the same day): the generic presets keep the per-area default three, held as `mix: null`.
- Ruling: no LMC preset in D10 — program 1008's coadds 404 (the `groupSkycells` mirroring bug, `preview-404-report.md`), so it cannot be checked against NASA's image — cost: one JSON file once the LMC renders.

### Review focus additions

10. **Nothing per tile or per viewport.** No readback, no framebuffer statistic, no per-cell anchor in D4–D8. Grep the diff for `mapAsync`/`copyTextureToBuffer` outside `tools/`.
11. **Missing filters never darken, at both levels.** Within a group: the mean over finite members (count in the group target's `.g`). Across groups: divide by the coverage `a`; Screen divides its log-sum. The `groups` and `screen` checks cover a NaN member (D4, D5).
12. **Absent means identity.** Every Phase D step absent → identity uniforms → output equals Phase C's within 1e-3 (`finish` check, D8). Spread hues and Fixed hues render as before (D4 📸 diff).
13. **Byte layouts move in step** (extends 9). The layer record shrinks to 48 B (`weight` leaves; `stretchSigma` @32, `fadeSigma` @36), a group record is added, and the display row grows in D7 and D8. The `overlayShaders.constants.ts` comment, `packDisplay`, the WGSL structs and the `packDisplay` test change together.

### Task D1: The check tools take the dev server's URL

**Files:** `tools/shot/{shot.constants,parseShotArgs,shot}.ts`, `tools/gpuCheck/{gpuCheck,gpuCheck.constants}.ts`, `tools/seamCheck/{seamCheck,seamCheck.constants}.ts`, `tools/{shot,gpuCheck,seamCheck}/README.md` (modify).

**Behaviour:** `DEFAULT_URL` is deleted. `shot`, `gpu-check` and `seam-check` exit 1 with their usage line when `--url` is missing; the message is one constant, `URL_REQUIRED` in `shot.constants.ts`: "--url is required: the dev server serving this checkout (several worktrees run their own; :5173 may be another's)". Why: the default `:5173` answered from another checkout, whose app code then ran under this checkout's check pages, and the title check cannot tell them apart (same app).

- [ ] No new test (argument plumbing; the first run without `--url` fails loudly).
- [ ] `npm run gpu-check` with no `--url` exits 1 with the message; with `-- --url 'http://[::1]:5183'` → all PASS.
- [ ] Commit.

### Task D2: A step that draws nothing says why — the Fade row without float data

**Files:** `packages/explorer/src/@types/recipe/StepDef.ts`, `packages/explorer/src/@types/mosaic/DrawFacts.ts` (create; `@types/recipe/` is at its cap), `packages/explorer/src/utils/fields/fieldState.ts`, `packages/explorer/src/recipes/steps/fadeStep.constants.ts`, `packages/explorer/src/components/containers/StepEditorContainer.tsx`, `packages/explorer/src/components/recipe/{StepEditor,StepFields,StepRow}/*.tsx` (modify as needed), `packages/explorer/tests/recipe/fieldState.test.ts` (modify). Load `create-component` and `ui-ux.md` first.

**Contract:**

```ts
type DrawFacts = { sigmaAvailable: boolean; mixed: FilterId[] };   // what the GPU has to draw with right now
type StepDef<K> = { …as today; idle?: (step: Extract<Step, { kind: K }>, facts: DrawFacts) => string | null };   // why an enabled step draws nothing now; null = it draws
fieldState(spec, read, readDrawn, idle: boolean): FieldState        // every field of an idle step is 'disabled'; showWhen rule unchanged otherwise
```

**Behaviour:** `FADE_STEP.idle = (_, f) => f.sigmaAvailable ? null : 'needs float data · nothing fades yet'`. An enabled idle step's row summary appends ` · ${note}`, and its open fields are disabled with the note under them, the same look as the Sigmas slider's `disabledNote`. The registry row says when its step is idle; no container branches on kind. D7 adds the luminance step's `idle`. Why: the fade reads the drawn level's pooled σ, and without it `accumulate.wgsl` skips the fade, so a live slider did nothing and said nothing (ui-ux.md: a dead control says why). `drawnStep` keeps its one job (noise softening draws as fixed without σ).

- [ ] Test `every field of an idle step is disabled` (fieldState with idle true → 'disabled' for a field with and without showWhen); the existing cases pass with idle false.
- [ ] **📸** at 1728 and 400, previews-only (no level source) with Fade on and open; then with floats: the note is gone.
- [ ] Commit.

### Task D3: Ground preparation — step types into `recipe/steps/`, display uniforms into `utils/display/`

Two commits, one per move.

**Files:** `packages/shared/src/@types/recipe/{BackgroundStep,NormaliseStep,FadeStep,StretchStep,ColourStep,CombineStep,DisplayStep}.ts` → `packages/shared/src/@types/recipe/steps/` (move); `packages/shared/src/@types/recipe/Step.ts`; `packages/explorer/src/utils/recipe/{mosaicDisplay,measuredRange}.ts` → `packages/explorer/src/utils/display/` (move); `packages/explorer/src/utils/recipe/recipe.constants.ts` → `packages/explorer/src/utils/display/display.constants.ts` (move, same two exports); every importer in `packages/explorer/src/`, `packages/explorer/tests/`, `packages/data/` and `tools/` (repoint).

**Result:** `recipe/` holds `Recipe`, `Step`, `StepKind`, `ColourMode`, `FilterNormalise` and `steps/` (6 entries). `utils/recipe/` keeps the recipe format (8 entries); `utils/display/` holds what turns a recipe into GPU uniforms (3 entries; D4, D6 and D8 add to it). Tests stay in `tests/recipe/` (`tests/` is at its cap).

- [ ] Grep afterwards: no import of `@types/recipe/(Background|Normalise|Fade|Stretch|Colour|Combine|Display)Step` and none of `utils/recipe/(mosaicDisplay|measuredRange|recipe.constants)`.
- [ ] No new test (moves); suite, typecheck and build green.
- [ ] Commit (×2).

### Task D4: Hue groups — one stretch per group, drawn in group passes

**review: yes** · **📸 screenshot milestone** (regression: nothing moved)

**Files:** `packages/explorer/src/utils/display/layerGroups.ts` (create), `packages/explorer/src/@types/mosaic/LayerGroups.ts` (create), `packages/explorer/src/utils/color/balanceWeights.ts`, `packages/explorer/src/utils/display/mosaicDisplay.ts`, `packages/explorer/src/@types/overlay/LayerParams.ts`, `packages/explorer/src/@types/mosaic/MosaicDisplay.ts`, `packages/explorer/src/services/mosaicOverlay/shaders/{accumulate,composite,resolve}.wgsl` (`composite.wgsl` create), `packages/explorer/src/services/mosaicOverlay/shaders/overlayShaders.constants.ts` (`COMPOSITE_WGSL`, layout comment), `packages/explorer/src/services/mosaicOverlay/gpu/{pipelines,frameLoop,textures}.ts`, `packages/explorer/src/services/mosaicOverlay/utils/{packDisplay,planDraws}.ts`, `packages/explorer/src/services/mosaicOverlay/@types/{PackedDisplay,DrawPlan}.ts` (`DrawPlan` create), `packages/explorer/src/services/mosaicOverlay/mosaicOverlay.constants.ts` (`GROUP_RECORD_BYTES = 16`, `LAYER_RECORD_BYTES = 48`), `packages/docs/adrs/0002-recipe-as-data.md` (dated Phase D note), tests: `packages/explorer/tests/recipe/{layerGroups,mosaicDisplay}.test.ts`, `packages/explorer/tests/color/balanceWeights.test.ts`, `packages/explorer/tests/overlay/packDisplay.test.ts`, `packages/explorer/tests/overlay/planDraws.test.ts` (create), `tools/gpuCheck/{gpuCheck.constants.ts,page/groupsCheck.ts}` (modify/create), every caller of `planDraws`/`balanceWeights` (`tools/gpuCheck/page/*`, `tools/seamCheck/page/*`).

**Contract:**

```ts
type LayerGroups = { groupOf: Record<FilterId, number>; colours: Vec3[] };    // colours[g]: the group's sRGB colour
layerGroups(colours: Record<FilterId, Vec3>, mix: MixLayer[]): LayerGroups    // equal sRGB (exact) → one group, numbered in mix order
balanceWeights(colours: Vec3[]): Vec3[]                                       // was keyed by filter; now one entry per group, same rule
type LayerParams = { filter; group: number; sky; spread; gain; measured; sigmas };   // `weight` leaves
type MosaicDisplay = { …as Phase C; groupWeights: Vec3[] };                   // linear, balanced over groups; index = LayerParams.group
type DrawPlan = { groups: DrawSource[][] };                                   // index = group; D7 adds `luminance`
planDraws(scene: OverlayScene, view: OverlayView, layers: LayerParams[], isResident: (id: string) => boolean): DrawPlan
packDisplay(display: MosaicDisplay, draws: OverlayDraw[]): PackedDisplay      // PackedDisplay gains `groups: Float32Array` (one record per group, 256 B stride)
```

| Binding | Contents |
|---|---|
| accumulate g1 b0 layer | 48 B: anchor vec3f @0, tileOffset @12, sky @16, spread @20, filterGain @24, preview @28, stretchSigma @32, fadeSigma @36 |
| accumulate target = **group target** | rgba16float, cleared per group, blend one/one: r Σn, g Σ1 (finite members), b Σsoft, a 0 |
| composite g0 b0 / g0 b1 | the display row (the same buffer) / the group target (`textureLoad` at the fragment position) |
| composite g1 b0 group record | 16 B at a 256 B stride, dynamic offset: weight vec3f @0 |
| composite targets | the Phase C pair (rgba16float rgb + a; r16float softness), cleared once per frame, blend one/one |
| resolve | bindings unchanged |

**Semantics:**
- **Accumulate:** `n` and `soft` as Phase C (offset, sky, spread, gain, fade, pooled-σ softening); out `(n, 1, soft, 0)`. No stretch runs here any more.
- **Composite:** `s = load`; `s.g ≤ 0` → discard; `N = s.r / s.g`, `soft = s.b / s.g`. Add: rgb `W · stretch(N, soft)`. Lupton: rgb `W · N`. Either: alpha `mean(W)`, softness target `soft · mean(W)`.
- **Resolve:** unchanged.
- **Frame:** clear the pair; for each group with draws, a render pass that clears the group target and draws that group's sources, then a composite pass that loads the pair; then resolve. A group with no draws is skipped.
- **`mosaicDisplay`:** `layerGroups(layerColours(…), mix)` → `groupWeights = balanceWeights(groups.colours)`; each layer's `group = groupOf[filter]`. Per-group gains stay `perFilter.gain` on each member.

- [ ] Test `layerGroups groups equal colours in mix order`: NASA Carina's fixed colours over F062…F213 (7 filters) → 3 groups, `groupOf` F062 = F087 = 0, F106 = F129 = 1, F158 = F184 = F213 = 2; spread over 5 filters → 5 groups. Property: every mixed filter is in exactly one group.
- [ ] Update the `balanceWeights` tests to arrays; same assertions (three primaries unchanged, five spread colours sum per component to 1, blue + red leaves G at 0 with no NaN).
- [ ] Test `mosaicDisplay weights groups, not filters`: Carina → `groupWeights` `[[0,0,1],[0,1,0],[1,0,0]]`; spread over 3 filters → the weights the per-filter rule gave.
- [ ] Test `every drawn source lands in its layer's group pass` (planDraws: 2 cells × 3 filters in 2 groups → passes of sizes 4 and 2, ids unchanged).
- [ ] Test `packDisplay lays the 48 B layer record and a weight-only group record`: `stretchSigma`/`fadeSigma` at record floats 8–9; group k's weight at floats `k·64 … k·64+2`.
- [ ] GPU check `groups` (`tools/gpuCheck/page/groupsCheck.ts`), reading back the composite target. Two filters in one group, sky 0, spread 1, asinh, black 0, white 1, softness 0.1, add, W `[1,1,1]`:
  - Values 0.2 and 0.6 → rgb `asinh(4)/asinh(10)` = 0.69865, not the mean of the two stretches (0.65630), ± 1e-3.
  - Where the 0.2 member is NaN → `asinh(6)/asinh(10)` = 0.83109.
  - `npm run gpu-check -- --url …` → all checks PASS.
- [ ] **📸 Capture** (NGC 2862, floats ready). Spread hues, then Fixed hues with combine switched to add through the store, each before (D3 HEAD) and after; pixel diff ≤ 1/255 everywhere. MAST-like before/after: log the share of pixels that moved (expected only where a member clips). NASA Carina over Carina's 7 filters with combine add, before/after at 1:1 (the reds stretch as one). Rerun `seam-check` (three modes, 56/56 each) and log the frame GPU time at 4K with 7 groups in the ledger.
- [ ] Commit.

### Task D5: Screen combine

**review: yes**

**Files:** `packages/shared/src/@types/recipe/steps/CombineStep.ts`, `packages/explorer/src/recipes/steps/combineStep.constants.ts` (option "Screen"), `packages/explorer/src/services/mosaicOverlay/mosaicOverlay.constants.ts` (`COMBINE_CODES.screen = 2`, `SCREEN_MAX = 0.999`), `packages/explorer/src/services/mosaicOverlay/shaders/{display,composite,resolve}.wgsl`, `packages/explorer/src/services/mosaicOverlay/shaders/overlayShaders.constants.ts` (prepends `SCREEN_MAX`, layout comment), `packages/explorer/src/utils/recipe/parseRecipe.ts`, `packages/explorer/tests/recipe/parseRecipe.test.ts`, `tools/gpuCheck/page/groupsCheck.ts` (modify all).

**Contract:** `type CombineStep = { kind: 'combine'; mode: 'lupton' | 'add' | 'screen' }`. Composite, screen: rgb `−log(1 − min(W · stretch(N, soft), SCREEN_MAX))`, alpha `mean(W)`. Resolve, screen: `c = 1 − exp(−rgb / a)`. The colormap rule becomes "colormap needs add" (rejects lupton and screen; message unchanged: "Colour map needs Combine set to Add").

- [ ] Test `screen parses` and `colormap with screen is rejected on the colour step`.
- [ ] GPU check `screen` (in `groupsCheck.ts`; resolve into an rgba32float target, gain 1, opacity 1). Two groups of one filter each, W `[0.5,0.5,0.5]` each, linear 0→1, values 0.6 and 0.4 → linear `1 − 0.7·0.8` = 0.44, sRGB 0.6944 ± 1e-3. With the 0.4 member NaN: `1 − exp(−(−ln 0.7)/0.5)` = 0.51, sRGB 0.7419 ± 1e-3 (coverage renormalised).
- [ ] Commit.

### Task D6: Neutral sky on the normalise step — reverted

Built (f73f1a1, `normalise.skyFrom: 'neutral'`, `measuredRanges`) and reverted (482c765): the pooled histogram's bins are ~0.015 MJy/sr (~7σ) at the sky, so the neutral skies were guesses inside one bin and drew Abell 3128's sky yellow. It returns in D7c, on D7b's exact stats. No work here.

### Task D7: The luminance layer

**review: yes** · **📸 screenshot milestone** (Fornax A, luminance on/off)

**Files:** `packages/shared/src/@types/recipe/steps/LuminanceStep.ts` (create), `packages/shared/src/@types/recipe/Step.ts`, `packages/explorer/src/recipes/steps/luminanceStep.constants.ts` (create), `packages/explorer/src/recipes/steps/displayStep.constants.ts` (order 10; D8 slots in at 8–9 with no renumbering), `packages/explorer/src/recipes/recipes.constants.ts` (registry), `packages/explorer/src/utils/color/layerColours.ts`, `packages/explorer/src/utils/display/{layerGroups,mosaicDisplay}.ts`, `packages/explorer/src/utils/recipe/parseRecipe.ts`, `packages/explorer/src/@types/mosaic/MosaicDisplay.ts`, `packages/explorer/src/services/mosaicOverlay/@types/DrawPlan.ts`, `packages/explorer/src/services/mosaicOverlay/utils/{planDraws,packDisplay}.ts`, `packages/explorer/src/services/mosaicOverlay/gpu/{pipelines,frameLoop,textures}.ts` (luminance target), `packages/explorer/src/services/mosaicOverlay/shaders/{display,resolve}.wgsl`, `overlayShaders.constants.ts`, `mosaicOverlay.constants.ts` (`DISPLAY_BYTES = 64`, `LUMA = [0.2126, 0.7152, 0.0722]`, `LUMA_MIN = 1e-5`), `packages/explorer/src/components/containers/{AreaPanelContainer,StepEditorContainer}.tsx`, `packages/explorer/src/components/AreaPanel/MixLegend/MixLegend.tsx` (load `create-component` first), tests: `packages/explorer/tests/recipe/{layerColours,layerGroups,mosaicDisplay,parseRecipe}.test.ts`, `packages/explorer/tests/overlay/{planDraws,packDisplay}.test.ts`, `tools/gpuCheck/page/groupsCheck.ts`.

**Contract:**

```ts
type LuminanceStep = { kind: 'luminance'; filter: FilterId; amount: number };   // amount 0–1: 0 = the colour's own luminance, 1 = the layer's
layerColours(colour: ColourStep, mix: MixLayer[], luminance: FilterId | null): Record<FilterId, Vec3>   // the luminance filter takes no hue
type LayerParams = { …; group: number | 'luminance' };
type MosaicDisplay = { …; luminance: number };                                  // amount; 0 when the step is absent or its filter is not mixed
type DrawPlan = { groups: DrawSource[][]; luminance: DrawSource[] };
```

Fields: `filter` (choice, options = the ids of `IMAGING_FILTERS`), `amount` (0–1, step 0.05). Summary: `` `${filter} · ${Math.round(amount * 100)} %` ``. ``LUMINANCE_STEP.idle = (s, f) => f.mixed.includes(s.filter) ? null : `${s.filter} is not in the mix` `` (D2's mechanism: the row says so and its fields disable). Registry default `{ filter: 'F146', amount: 1 }`. `parseRecipe` rejects luminance under `colormap` on the luminance step: "Luminance needs Colour set to Spread or Fixed".

**Behaviour:**
- **The luminance filter takes no hue.** `spread` spreads over the mix without it; `fixed` and overrides ignore it; `mosaicDisplay` adds it as a layer with group `'luminance'` even when `fixed` does not name it.
- **Its draws** render after the colour groups into a luminance target (rgba16float, the group target's layout) with the accumulate pipeline and no composite. The resolve binds it at g0 b3.
- **Resolve, after the combine:** `l = load(lum)`. When `amount > 0` and `l.g > 0`: `Y_L = stretch(l.r/l.g, l.b/l.g)`; `Y = dot(c, LUMA)`; `Yt = mix(Y, Y_L, amount)`; `c = Y > LUMA_MIN ? c · Yt / Y : vec3(Yt)`. Colour coverage `a = 0` stays transparent. Display row: `lumAmount @48` (64 B).
- **Panel:** the chart's legend shows the luminance filter as "Luminance", with a white swatch and no colour choices (`AreaPanelContainer` passes the step's filter to `layerColours`).

- [ ] Test `the luminance filter takes no hue`: spread over F062, F146, F213 with luminance F146 → F062 blue, F213 red (the two-filter spread), F146 absent; under `fixed` naming F146, F146 is still absent.
- [ ] Test `the luminance layer gets its own group; amount 0 when its filter is not mixed` (mosaicDisplay).
- [ ] Test `luminance sources land in the luminance pass` (planDraws), `packDisplay writes lumAmount at byte 48`, and `luminance with a colour map is rejected`.
- [ ] GPU check `luminance` (in `groupsCheck.ts`). One colour group of W `[1,1,1]` at N 0.25 (linear 0→1) plus a luminance layer at N 0.5:
  - amount 1 → grey 0.5 linear, sRGB 0.7354 ± 1e-3.
  - amount 0.5 → 0.375, sRGB 0.6461.
  - A luminance texel with no data → the colour alone (0.25 → sRGB 0.5371).
- [ ] **📸 Capture.** Fornax A: program 1060 around NGC 1316 (RA 50.674°, Dec −37.208°), a 4×4 block, mix F062, F158, F213 and F146; NASA's Fornax map (F062 blue, F158 green, F213 red), Screen, low 5, set through the store (its preset lands in D10). Luminance off and on at 1728, plus 1:1 crops of the galaxy's outskirts: with luminance on, faint structure keeps its colour with less chroma noise.
- [ ] Commit.

### Task D7b: Pooled stats exact at the sky

**review: yes**

**Files:** `packages/data/src/utils/levels/levels.constants.ts` (`HISTOGRAM_BINS`, `LEVEL_MANIFEST_VERSION = 3`), `packages/data/src/@types/levels/LevelManifest.ts` (`version: 3`), `packages/data/src/utils/levels/levelHistogram.ts` and `histogramPercentile.ts` (only if the chosen bins need it), `packages/explorer/src/services/mosaicOverlay/mosaicOverlay.constants.ts` (any comment or derived constant that names the bin count), tests: `packages/data/tests/levels/histogram.test.ts`, `packages/data/tests/devServer/levelsPlugin.test.ts` (a v2 manifest rebuilds), every fixture that builds a manifest by hand.

**Behaviour:** pooled p5 and p50 of each filter land within 0.1σ of the exact percentiles of the same pixels (σ = that filter's pooled level-2 σ). The smallest change that meets it wins, chosen by measurement:
1. More equal bins of asinh(v) over the same range (one constant; merging is unchanged). The bin width at v is `(MAX − MIN)/N · √(1 + v²)` MJy/sr: 1024 bins give 0.0147 at the sky (~7σ). Take the smallest power of two that passes.
2. Only if (1) needs a manifest histogram over ~200 KB of JSON: keep 1024 coarse bins and add a fixed fine linear window (absolute MJy/sr bounds that hold every filter's sky; counts below and above it kept so the cumulative stays exact), read by `histogramPercentile` when the percentile falls inside it.

The manifest version bumps to 3, so `levelStore` rebuilds every cached coadd on its next request (chunks rebuild with it); pooling (`mergeHistograms`) is unchanged.

- [ ] **Measurement, logged in the report and the ledger** (a scratchpad script over cached level-2 chunks): for NGC 2862 (program 1020, the seam-check block) and Abell 3128 (1061, D6's block), per filter: exact pooled p5 and p50, the histogram's p5 and p50 at 1024 bins and at the chosen bins, the pooled level-2 σ, and the errors in σ. The chosen bins pass: every |error| ≤ 0.1σ. Also the manifest size before and after.
- [ ] Test `percentiles of a narrow sky land within a tenth of its σ` (histogram.test): 200 000 seeded Gaussian values, mean 0.1, σ 0.002 (a level-2 extragalactic sky) → `histogramPercentile(levelHistogram(…), 5 | 50)` within 0.0002 of the sorted sample's. Fails at 1024 bins.
- [ ] Test `a version-2 manifest on disk counts as absent and rebuilds` (replaces the v1 case).
- [ ] gpu-check and seam-check (cold rebuild) pass; seam numbers in the ledger.
- [ ] Commit.

### Task D7c: Neutral sky re-lands on exact stats

*Landed, then removed by the phase review's fix wave (see the rulings above).*

**review: yes** · **📸 screenshot milestone** (Abell 3128's sky)

Runs only after D7b. Restore D6 with `git revert 482c765` (it re-applies f73f1a1: `NormaliseStep.skyFrom: 'low' | 'neutral'`, `utils/display/measuredRanges.ts`, its test, the registry field, `mosaicDisplay` and `StepEditorContainer` both calling `measuredRanges`), then fix D6's two concerns in the same commit:
- A filter whose spread is ≤ 0 is left out of t and keeps its `low` sky (else t is NaN for every filter). Test `a flat filter does not poison the neutral sky`.
- The normalise row shows two controls labelled "Sky": the choice is labelled "Sky from".

Contract and the hand test as D6's (the reverted commit). Files: those of f73f1a1 plus `packages/explorer/tests/recipe/measuredRanges.test.ts`.

- [ ] **📸 Re-run D6's evaluation** at the same Abell 3128 block, mix and recipe (D6's report, `task-D6-report.md`): `skyFrom` low vs neutral next to NASA's crop; per-channel sky medians (8-bit) and sky OKLab hue/chroma. Pass: neutral's three medians within 2/255 of each other (D6 measured 18/19/20 with exact percentiles).
- [ ] If it fails: do not commit the revert-of-revert; log the numbers and the ruling in the ledger, and D10 keeps `low`.
- [ ] Rerun `seam-check` with neutral on (162/162).
- [ ] Commit.

### Task D8: Tone and saturation in OKLab

**review: yes**

**Files:** `packages/shared/src/@types/recipe/steps/{ToneStep,SaturationStep}.ts` (create), `packages/shared/src/@types/recipe/Step.ts`, `packages/explorer/src/recipes/steps/{toneStep,saturationStep}.constants.ts` (create; `CURVE_KNOTS = 5` in `toneStep.constants.ts`), `packages/explorer/src/recipes/recipes.constants.ts`, `packages/explorer/src/@types/recipe/FieldSpec.ts` (`curve` variant), `packages/explorer/src/@types/mosaic/{ToneParams,MosaicDisplay}.ts`, `packages/explorer/src/utils/display/{monotoneTangents,mosaicDisplay}.ts`, `packages/explorer/src/utils/recipe/parseRecipe.ts`, `packages/explorer/src/services/mosaicOverlay/shaders/{finish.wgsl (create),display.wgsl,resolve.wgsl,overlayShaders.constants.ts}`, `packages/explorer/src/services/mosaicOverlay/utils/packDisplay.ts`, `mosaicOverlay.constants.ts` (`DISPLAY_BYTES = 128`, `CONTRAST_PIVOT = 0.5`, `CHROMA_MAX = 0.33`), tests: `packages/explorer/tests/recipe/{monotoneTangents,parseRecipe,mosaicDisplay}.test.ts`, `packages/explorer/tests/overlay/packDisplay.test.ts`, `tools/gpuCheck/{gpuCheck.constants.ts,page/finishCheck.ts}`.

**Contract:**

```ts
type ToneStep = { kind: 'tone'; contrast: number; curve: number[] };     // curve: CURVE_KNOTS output levels at OKLab L = 0, ¼, ½, ¾, 1; non-decreasing, each 0–1
type SaturationStep = { kind: 'saturation'; saturation: number; vibrance: number };
type ToneParams = { contrast: number; curve: number[]; tangents: number[] };   // identity: 1, [0, .25, .5, .75, 1], [1, 1, 1, 1, 1]
type MosaicDisplay = { …; tone: ToneParams; saturation: { saturation: number; vibrance: number } };   // identity / (1, 0) when absent
monotoneTangents(ys: number[], h: number): number[]                       // Fritsch–Carlson; h = 1 / (CURVE_KNOTS − 1)
type FieldSpec = … | { type: 'curve'; key: string; label: string };
```

Registry orders: tone 8, saturation 9. Fields: tone `contrast` (Contrast, 0.5–2, log, step 0.01), `curve` (Curve); saturation `saturation` (0–2, step 0.01), `vibrance` (0–1, step 0.01). Summaries: `` `contrast ${contrast}` `` + `' · curve'` when the curve is not identity; `` `saturation ${saturation} · vibrance ${vibrance}` ``.

**Resolve, after luminance and the colormap:**
1. Clip hue-preservingly: negatives → 0, then `c /= max(1, max(c))`.
2. Convert to OKLab (Ottosson's M1/M2 and inverses in `finish.wgsl`).
3. Contrast: `L < p ? p·(L/p)^k : 1 − (1−p)·((1−L)/(1−p))^k`, with p = `CONTRAST_PIVOT`.
4. Curve: Hermite on segment `floor(L·4)` with the knots and tangents. `(a, b) *= L′/L` when L > 0.
5. Saturation: `C′ = C · saturation · (1 + vibrance · (1 − min(C/CHROMA_MAX, 1)))`.
6. Back to linear sRGB; gamut: negatives → 0, `÷ max` when it exceeds 1.
7. Clamp, sRGB, opacity. (Ruling, D8 review: display gain multiplies the linear colour before step 1, not here — after the clip a gain < 1 cannot recover clipped cores, and "absent = Phase C" fails at gain ≠ 1.)

Display row: `curveY vec4f @64`, `curveM vec4f @80`, `curveY4 @96`, `curveM4 @100`, `contrast @104`, `saturation @108`, `vibrance @112` (128 B). `parseRecipe`: a `curve` field must be `CURVE_KNOTS` numbers, each 0–1 and non-decreasing, else the issue "Tone: Curve points must rise from left to right, each from 0 to 1".

- [ ] Test `identity knots give unit tangents` and `tangents keep any rising curve monotone` (property, random non-decreasing knots): every tangent ≥ 0; each segment with secant d > 0 has `(m_k/d)² + (m_{k+1}/d)² ≤ 9`; a flat segment has zero tangents at both ends.
- [ ] Test `a falling curve is rejected on the tone step` and `a curve of four points is rejected`.
- [ ] Test `tone and saturation are identity without their steps` (mosaicDisplay) and `packDisplay writes the curve at bytes 64 and 80, contrast at 104`.
- [ ] GPU check `finish` (`page/finishCheck.ts`, resolve into rgba32float):
  - (1) **Identity.** Every Phase D step absent: six colours (including over-range and one-channel ones) equal the Phase C resolve within 1e-3, where the Phase C value is `clamp` + sRGB of the composite (Review focus 12).
  - (2) **Saturation 0.** Linear (0.5, 0.2, 0.1), OKLab L 0.6433 → grey L³ ≈ 0.2663 linear, ± 2e-3.
  - (3) **Curve.** Knots `[0, .35, .6, .8, 1]` on grey 0.125 (L 0.5) → 0.216 linear (L 0.6).
  - (4) **Contrast 2** on grey 0.015625 (L 0.25) → 0.001953 linear.
- [ ] Commit.

### Task D9: The press steps in the editor

**📸 screenshot milestone** (editor)

Load `create-component` and `ui-ux.md` first. Design brief: as a visitor tuning a press look, I need to set luminance, contrast, a curve and saturation where the other steps are, so that I can match a NASA image without leaving the panel. The surface is the Steps section of the area panel. Its states: each new step off and on, the curve at identity and bent, the luminance filter not mixed, widths 1728 and 400.

**Files:** `packages/explorer/src/components/recipe/CurveField/{CurveField.tsx,CurveField.module.css,CurveField.constants.ts}` (create), `packages/explorer/src/components/recipe/StepField/StepField.tsx` (modify: the `curve` branch), `packages/explorer/src/components/recipe/StepFields/StepFields.tsx` and `StepEditor/StepEditor.tsx` (modify only if the new rows need it; they are registry-driven).

**Behaviour:**
- **The `CurveField` graph.** An SVG square, 160 px, the panel's width when narrower, with a diagonal guide.
- **Its handles.** Five handles at fixed x, dragged vertically, each clamped between its neighbours' values so the curve cannot fall.
- **Its keyboard.** Each handle is `role="slider"` with `aria-valuetext` `"input 25 %: output 0.31"`. Arrow keys move it by ±0.01, Shift by ±0.1.
- **Its target.** The visible handle is ≥ 24 px. "Reset step" restores the identity.
- **The Luminance row** shows a native `<select>` of filters and an Amount slider; when its filter is not mixed, the summary says so (D7).

- [ ] No unit test (layout; the rules live in `parseRecipe` and `monotoneTangents`).
- [ ] **📸 Capture** at 1728 and 400, NASA Carina recipe (store) with floats ready: Steps open with Tone open with the curve bent, Luminance open (Fornax A recipe, and with F146 unmixed), Saturation open. Then keyboard only: Tab to a curve handle, arrow it, and check that the image changes with no request.
- [ ] Commit.

### Task D10: NASA's Roman colour maps as presets, side by side with NASA

**📸 screenshot milestone** (the parity check)

**Files:** `packages/explorer/src/recipes/presets/{nasa-galactic-centre,nasa-abell-3128,nasa-fornax-a}.json` (create), `packages/explorer/src/recipes/presets/nasa-carina.json` (modify), `packages/explorer/src/recipes/presets/presets.constants.ts` (modify: order, and a comment naming each map's source).

**Presets** (ids = filenames; `version` 1; `updatedAt` `2026-12-13T00:00:00.000Z`). Every one has background on, normalise high 99.5, stretch asinh with black 0, white 20, `soften: 'noise'`, combine `screen` and display opacity 1. Colours are sRGB: blue `[0,0,1]`, green `[0,1,0]`, red `[1,0,0]`. Per-group gains are `normalise.perFilter[f].gain` on every member of the group. Starting numbers (look round 1, tuned in (c); the tuned numbers are in the preset JSON and the ledger's D10 tuning log):

| id | name | `fixed` colours | luminance | normalise low | gains · display gain | noiseSigmas (start) | source |
|---|---|---|---|---|---|---|---|
| `nasa-carina` | NASA Carina | F062, F087 blue; F106, F129 green; F158, F184, F213 red | — | 2 | blue ×0.85, red ×1.3 · 1.15 | 7 (≈ fixed 0.05) | STScI Carina page, direct |
| `nasa-galactic-centre` | NASA Galactic Centre | F062, F106 blue; F158 green; F184, F213 red | — | 2 | 1 · 1 | 7 | NASA asset page, direct |
| `nasa-abell-3128` | NASA Abell 3128 | F062 blue; F106 green; F158, F213 red | F146, amount 1 | 5 | 1 · 1 | 40 (≈ fixed 0.3) | search extract |
| `nasa-fornax-a` | NASA Fornax A | F062 blue; F158 green; F213 red | F146, amount 1 | 5 | 1 · 1 | 40 | search extract |

`PRESET_RECIPES` order: spread-hues, fixed-hues, the four NASA presets in table order, mast-like. Every preset keeps the `low` sky: D10 measured neutral drawing Abell 3128 green and Fornax A cyan under noise softening, and the phase review then removed neutral sky.

- [ ] The existing `every preset parses` test covers the files; add no preset-value test.
- [ ] **📸 Capture** (headless GPU Chromium, scratchpad script; every pick through the UI or the store, all of each preset's filters mixed, opacity 1, 1728 × 1000):
  - **(a) Carina.** A 4×4 block in program 1059 (inside RA 158.5–160.6°, Dec −59.3…−57.8°; log its centre). NASA's STScI 25 % JPEG (0.44″/px) does not register onto our block (look round 1), so compare tone and colour on a cavity-rim crop at the same scale: our render next to `S/look1/nasa-carina-region.jpg`, plus two 1:1 crop pairs (nebulosity, star field).
  - **(b) Abell 3128 and Fornax A** (programs 1061, 1060) next to NASA's JPEGs (`S/look1/nasa-abell-crop.jpg`; Fornax A from `science.nasa.gov` as in look round 1). Galactic Centre (1054) beside NASA's asset image if a quick download finds it.
  - **(c) Tune.** (As briefed; D7c had landed, and D10 kept `low`, see above.) Without neutral sky, Abell 3128's sky reads slightly cool at `low` (24/27/30 at D6's view; NASA 16/11/19): close it with the group gains, not a new step. Adjust normalise low, noiseSigmas, the gains and display gain; add `tone` and/or `saturation` only if it closes a visible gap (look round 1: vibrance for the faint orange galaxies, a curve for Carina's midtones). Measure each round with look round 1's metrics (sky L, blk%, sat%, Lp99, Lp99.9, sky OKLab hue) against NASA's numbers; write the numbers into the JSON in this commit and log each round's change, reason and metrics in the ledger.
  - **(d) Seams.** Rerun `seam-check` (three modes); its `carina` field (the fix wave made it part of the default run) covers the tuned preset. Numbers go in the ledger.
- [ ] Commit.

### Task D11a: Ground preparation — `MixLayer` into shared, one list of `current`'s writers, `sameValue`

**review: yes**

Three commits, one per move; no behaviour changes. Spec: "Phase D addendum: the recipe owns the mix", Ground preparation.

**Gates:** `npm run typecheck`, `npm test`, `npm run build`, `npm run format:check`, `npm run gpu-check -- --url 'http://[::1]:5183'`, `npm run seam-check -- --url 'http://[::1]:5183'`.

**Files:**
1. `packages/explorer/src/@types/color/MixLayer.ts` → `packages/shared/src/@types/recipe/MixLayer.ts` (move); every importer (grep `/MixLayer'`: 22 files in `packages/explorer/src/` and `packages/explorer/tests/`, `ColorState.ts` among them) (repoint).
2. `packages/explorer/src/store/recipe/recipeWriters.constants.ts` (create), `packages/explorer/src/store/recipe/recipePersistenceSaga.ts`, `packages/explorer/src/store/mosaic/mosaicSaga.constants.ts` (modify).
3. `packages/explorer/src/utils/recipe/stepsEqual.ts` → `sameValue.ts` (rename), `packages/explorer/src/store/recipe/selectors/selectIsModified.ts` (modify).

**Contract:**

```ts
type MixLayer = { readonly filter: FilterId; readonly color?: Vec3 };   // packages/shared/src/@types/recipe/MixLayer.ts; `filter` was string
/** Every action that changes `current`: the `current` debounce and DISPLAY_WRITERS both read it. */
export const CURRENT_WRITERS: string[];   // recipeChosen, stepPatched, stepEnabled, stepReset, recipeStored, libraryLoaded (types)
DISPLAY_WRITERS = [...CURRENT_WRITERS, mixChanged.type, statsMeasured.type, offsetsMeasured.type];   // mixChanged is still the color slice's here
sameValue(a: unknown, b: unknown): boolean   // stepsEqual's body, untyped: deep, key-order-free
```

**Behaviour:** the file is named for what it holds, the recipe slice's writer lists, not for one saga as `store-layout.md`'s example names such files: three sagas read it (persistence, followDisplay, and the mosaic from D11b), and like a saga-named file it keeps the slice's import of `recipe.constants.ts` free of a cycle. `libraryLoaded` is in the list because it changes `current`; the debounce writing a loaded `current` back stores the same recipe. `selectIsModified` compares `name` and `steps` through `sameValue`, as before.

- [ ] Grep afterwards: no `@types/color/MixLayer`, no `stepsEqual`, and no recipe action listed by hand in `recipePersistenceSaga.ts` or `DISPLAY_WRITERS`.
- [ ] No new test (moves); the suite, typecheck and build are green.
- [ ] Commit (×3).

### Task D11b: The recipe owns the mix

**review: yes**

Spec: "Phase D addendum: the recipe owns the mix". The owner's ruling: every recipe holds its mix (the filters on, each filter's colour); choosing a recipe sets the chart's mix; a band change marks the recipe modified; Save and Save as persist it.

**Gates:** `npm run typecheck`, `npm test`, `npm run build`, `npm run format:check`, `npm run gpu-check -- --url 'http://[::1]:5183'`, `npm run seam-check -- --url 'http://[::1]:5183'`.

**Files:**
- Format: `packages/shared/src/@types/recipe/{Recipe,ColourMode}.ts`, `packages/explorer/src/recipes/steps/colourStep.constants.ts`, `packages/explorer/src/recipes/presets/*.json` (all seven), `packages/explorer/src/recipes/presets/presets.constants.ts` (comment), `packages/explorer/src/utils/recipe/parseRecipe.ts`, `packages/explorer/src/utils/recipe/upgradeV1.ts` (create), `packages/explorer/src/utils/recipe/sameValue.ts`, `packages/explorer/src/utils/recipe/bakeColours.ts` (delete).
- Colour: `packages/explorer/src/utils/color/{layerColours,mixFor}.ts` (`defaultMix` and `DEFAULT_MIX_FILTERS` stay: a null mix).
- Store: `packages/explorer/src/store/color/` (delete: `actions`, `color.constants`, `colorSlice`, `selectors`), `packages/explorer/src/@types/store/ColorState.ts` (delete), `packages/explorer/src/@types/store/RootState.ts`, `packages/explorer/src/store/store.ts`, `packages/explorer/src/store/recipe/{recipeSlice,actions,recipeWriters.constants}.ts`, `packages/explorer/src/store/recipe/selectors/{selectMix,selectIsModified}.ts` (`selectMix` create), `packages/explorer/src/store/recipe/recipePersistenceSaga/saveSaga.ts`, `packages/explorer/src/store/mosaic/{mosaicSaga,mosaicSaga.constants}.ts`, `packages/explorer/src/store/mosaic/mosaicSaga/{currentMixSaga,showPlanSaga}.ts`, `packages/explorer/src/store/@global/selectors/selectMosaicDisplay.ts` (comment).
- Editor: `packages/explorer/src/@types/recipe/FieldSpec.ts`, `packages/explorer/src/components/recipe/StepEditor/StepEditor.tsx`, `packages/explorer/src/components/recipe/StepFields/StepFields.tsx`, `packages/explorer/src/components/recipe/FilterColours/` (delete).
- Containers: `packages/explorer/src/components/containers/{AreaPanelContainer,HoverCardContainer,StepEditorContainer}.tsx`.
- Tools: `tools/seamCheck/page/seamPage.ts`.
- Tests: `packages/explorer/tests/recipe/{parseRecipe,recipeSlice,layerColours,loadedLibrary,recipePersistenceSaga}.test.ts`, `packages/explorer/tests/recipe/sameValue.test.ts` (create), `packages/explorer/tests/recipe/bakeColours.test.ts` (delete), `packages/explorer/tests/display/{mosaicDisplay,layerGroups}.test.ts`, `packages/explorer/tests/sagas/{mosaicSaga,followDisplaySaga,currentPlanSaga,measureSaga}.test.ts` (fixtures lose `color`).

Load `create-component` before touching the components.

**Contract:**

```ts
// packages/shared/src/@types/recipe/
type Recipe = { version: 2; id: string; name: string; updatedAt: string; mix: MixLayer[] | null; steps: Step[] };   // null: the area's default three
type ColourMode = { mode: 'hues' } | { mode: 'colormap'; map: 'afmhot' | 'grey' };   // `spread` and `fixed` leave

// store/recipe
mixChanged(mix: MixLayer[])                   // recipe slice reducer: current.mix = mix; callers pass filter-id order; a pick on null starts from the area's default
selectMix(state: RootState): MixLayer[] | null   // current.mix (replaces the color slice's selectMix)
selectIsModified(state: RootState): boolean   // name, mix or steps differ from the source (sameValue), or the source is gone
CURRENT_WRITERS                               // gains mixChanged
MIX_WRITERS: string[]                         // recipeWriters.constants.ts: mixChanged, recipeChosen, libraryLoaded (the actions that change current.mix)
MOSAIC_WRITERS                                // selection, cache, mosaicRetried as now, plus ...MIX_WRITERS
sameValue(a: unknown, b: unknown): boolean    // now: a key holding undefined counts as absent (JSON's view, the persisted form)

// utils
upgradeV1(json: Record<string, unknown>): Record<string, unknown>   // a version 1 file as version 2, tolerant of a malformed file
layerColours(colour: ColourStep, mix: MixLayer[], luminance: FilterId | null): Record<FilterId, Vec3>
mixFor(coverage: FilterCoverage[], mix: MixLayer[] | null): MixLayer[]   // unchanged: null → defaultMix(coverage)
COLOUR_MODES: { hues: ColourStep; colormap: ColourStep }            // COLOUR_STEP.defaults = hues; options 'Filter hues', 'Colour map'
```

**Behaviour:**
- **The recipe slice is the mix's one home.** `recipeChosen`, `recipeStored`, `libraryLoaded` and `recipeRestored` carry the mix inside the recipe with no new code. The color slice's `extraReducers` (clearing picks on choose and store) go with the slice.
- **Containers.** `AreaPanelContainer`'s `onPick` dispatches `mixChanged(mixAfterPick(selectMix, filter, pick))` (the `mix ?? shown` fallback goes), and `HoverCardContainer` reads the recipe's `selectMix`. `currentMixSaga` returns `mixFor(coverage, selectMix)`. Picks run over the recipe's whole mix, so entries this area lacks survive.
- **`saveSaga`** stores `current` (with `updatedAt`, and the new id and name for Save as) and writes it; `bakeColours` and its `currentMixSaga` call go.
- **`layerColours`.** `hues`: `mixColors` over the hued mix (the entry's colour, else the spread hue); `colormap`: white. The `fixed` branch goes.
- **The editor.** `StepEditorContainer.onField`'s colour-mode switch keeps reset-then-patch (`COLOUR_MODES[mode]`); its `fixed` seeding, `onFilterColour`, `picked` and `hued` go, with `hued`/`onFilterColour` on `StepEditor` and `StepFields`, the `filterColours` field spec, `COLOUR_STEP`'s colours field and `FilterColours/`. A colour is picked on its band; *controller's call* (spec): no swatch row rewired to the mix.
- **`upgradeV1`.** A `fixed` colour step becomes `{ kind: 'colour', mode: 'hues' }` with one entry per named filter carrying its colour, plus the luminance step's filter, uncoloured, when that step is present. A `spread` step becomes `hues`; a `spread` or `colormap` recipe gets `mix: null`. `version` becomes 2.
- **`parseRecipe`.** Version 1 goes through `upgradeV1`, then both parse as version 2; any other version is the issue `Recipe version N is not supported; this app reads versions 1 and 2`. `mix` must be null or an array whose entries each name an `IMAGING_FILTERS` id once, with an optional `color` of three numbers from 0 to 1; each failure is one issue with `step: null` naming the entry. The result sorts by filter id and leaves no `color` key on an uncoloured entry. A v2 `spread` or `fixed` mode fails the existing choice check. The luminance-with-colormap message becomes `Luminance needs Colour set to Filter hues`.
- **Presets**, all `version: 2`, steps as now except the colour step, entries in filter order (blue `[0,0,1]`, green `[0,1,0]`, red `[1,0,0]`):

  | File | Colour step | `mix` |
  |---|---|---|
  | `spread-hues` | `hues` | null (the area's default three) |
  | `fixed-hues` | `hues` | the eight imaging filters, each with its current `fixed` colour |
  | `nasa-carina` | `hues` | F062, F087 blue · F106, F129 green · F158, F184, F213 red |
  | `nasa-galactic-centre` | `hues` | F062, F106 blue · F158 green · F184, F213 red |
  | `nasa-abell-3128` | `hues` | F062 blue · F106 green · F146 uncoloured · F158, F213 red |
  | `nasa-fornax-a` | `hues` | F062 blue · F146 uncoloured · F158 green · F213 red |
  | `mast-like` | `colormap` afmhot | null |

  Owner ruling (reverses the all-eight call): Spread hues and MAST-like carry `mix: null`, the area's default three (`defaultMix` stays). Fixed hues keeps its eight coloured entries (implementer's call: its colours have no other home).
- **`seamPage`** sets the field's mix from the preset's own: `mixChanged(selectMix(state).filter((l) => filters.includes(l.filter)))`, so NASA Carina keeps its colours and NGC 2862 under Spread hues keeps F106, F129, F158.

- [ ] `parseRecipe` tests:
  - `a version 1 fixed recipe becomes a mix of its colours and its luminance filter`: a v1 file with `fixed` `{ F062: [0,0,1], F158: [1,0,0] }` and a luminance step on F146 → `version` 2, `mix` equal to `[{ filter: 'F062', color: [0,0,1] }, { filter: 'F146' }, { filter: 'F158', color: [1,0,0] }]`, colour step `{ kind: 'colour', mode: 'hues' }`.
  - `a version 1 spread or colour-map recipe leaves the mix to the area`: both → `mix` null; the colormap step keeps its `map`.
  - `a mix entry naming no imaging filter, repeating one, or with a colour outside 0–1 is an issue`: each of the three files → exactly one issue, `step: null`.
  - `the mix comes out in filter order`: `[F213, F062]` → `[F062, F213]`.
  - `every preset parses` also asserts `out.mix` equals the file's `mix`.
  - The unknown-version case moves to version 3; the luminance message case takes the new text.
- [ ] `recipeSlice` test `a band pick marks the recipe modified; Auto back to the source's state does not`: from the initial state, `mixChanged(mixAfterPick(mix, 'F158', [1, 0, 0]))` → `selectIsModified` true; then `mixChanged(mixAfterPick(that, 'F158', 'auto'))` → false. The color slice's `the mix on a new recipe` test is deleted.
- [ ] `sameValue` test `a key holding undefined counts as absent`: `{ filter: 'F158', color: undefined }` equals `{ filter: 'F158' }`; `{ filter: 'F158', color: [1, 0, 0] }` does not.
- [ ] `mosaicSaga` test `choosing a recipe with other filters re-plans the mosaic`: cells holding every filter under Spread hues, then `recipeChosen('nasa-galactic-centre')` → a new `setScene` whose layers carry exactly F062, F106, F158, F184, F213.
- [ ] `layerColours` tests move from `fixed` to `hues` with entry colours (an entry's colour wins; an uncoloured entry takes the spread hue; colormap is white); `bakeColours.test.ts` is deleted.
- [ ] Grep afterwards: no `store/color`, `ColorState`, `bakeColours`, `FilterColours`, `'filterColours'`, `mode: 'spread'` or `mode: 'fixed'` (recipe sense) left in `packages/` or `tools/`.
- [ ] seam-check: both fields green, numbers as before (the mix each field draws is unchanged).
- [ ] Commit.

### Task D11c: A band that takes no hue says why — the colour map joins luminance

Load `create-component` and `ui-ux.md` first. Spec: "A band that takes no hue says why".

**Gates:** `npm run typecheck`, `npm test`, `npm run build`, `npm run format:check`, `npm run gpu-check -- --url 'http://[::1]:5183'`, `npm run seam-check -- --url 'http://[::1]:5183'`.

**Files:** `packages/explorer/src/components/FilterChart/FilterColourMenu/{FilterColourMenu.tsx,FilterColourMenu.constants.ts}`, `packages/explorer/src/components/FilterChart/FilterBand/FilterBand.tsx`, `packages/explorer/src/components/FilterChart/FilterChart.tsx`, `packages/explorer/src/components/AreaPanel/AreaPanel.tsx`, `packages/explorer/src/components/containers/AreaPanelContainer.tsx` (modify).

**Contract:**

```ts
// FilterBand and FilterColourMenu: `luminance: boolean` becomes
readonly noHue: string | null;   // why this filter takes no colour; the six hues are disabled and the note shows; Auto and Off stay live
// FilterChart and AreaPanel: `luminance` stays; they gain
readonly colormap?: boolean;     // the colour step is a map: every band takes no hue
FILTER_COLOUR_MAP_NOTE = 'A colour map colours by brightness';   // beside FILTER_COLOUR_LUMINANCE_NOTE
```

**Behaviour:** `FilterChart` gives each band `noHue`: the luminance note for the luminance filter, else the map note under a colour map, else null. The menu disables the six hues with the note under `aria-describedby`, as the luminance rule did; Auto, now live on the luminance band too, changes nothing there (the filter is already on, uncoloured). Why: under a colour map a hue pick marked the recipe modified and changed nothing (ui-ux.md: a dead control says why).

- [ ] No new test (props plumbing; the disabled rule is one comparison). D11d's 📸 shows the menu under MAST-like.
- [ ] Commit.

### Task D11d: From a cold start, each NASA preset sets its mix

**📸 screenshot milestone**

**Gates:** `npm run typecheck`, `npm test`, `npm run build`, `npm run format:check`, `npm run gpu-check -- --url 'http://[::1]:5183'`, `npm run seam-check -- --url 'http://[::1]:5183'`.

**Files:** none in the repo (scratchpad script; numbers and paths in the ledger).

Headless Chromium with the GPU flags (Metal; log the WebGL/WebGPU adapter, never the fallback), 1728 × 1000, against `http://[::1]:5183`. Each shot starts from a fresh browser context (empty localStorage). The script selects cells through the store (`selectionChanged`, as D10) and chooses the preset through the recipe row's select; it dispatches no `mixChanged`. It waits for floats ready, then captures the page.

| Field | Program | Cells | View |
|---|---|---|---|
| NASA Carina | 1059 | 4×4 `160m57x54–57y29–32` | RA 159.2263, Dec −58.5924, fov 0.45 |
| NASA Galactic Centre | 1054 | 2×2 `267m27x51–52y29–30` | near Sgr A*, fov 0.3 |
| NASA Abell 3128 | 1061 | 2×2 `054m53x61–62y61–62` | D6's view |
| NASA Fornax A | 1060 | 4×4 x62–65 y59–62 (D7's block) | fov 0.5 |

- [ ] **📸** one shot per preset. Check each:
  - the chart's lit bands are exactly the preset's mix within the area, in the map's colours (Carina: seven bands, two blue, two green, three red; Galactic Centre: five; Abell 3128 and Fornax A: their colours plus F146 marked as luminance);
  - the recipe row shows the preset, not modified;
  - the sky reads as D10's (8-bit medians within ~5 levels of Carina 118/99/114, Galactic Centre 143/70/19, Abell 16/9/17, Fornax 15/12/13).
- [ ] **📸** MAST-like at the Carina block with a band menu open: hues disabled, the map note shown.
- [ ] Behaviour checks, no shot: a band pick shows Modified, and Auto back clears it; a reload keeps the picked mix; Save as, then another recipe, then the saved one brings its mix back; choosing NASA Carina on the Fornax A block lights F062 blue and F158, F213 red (the intersection).
- [ ] Ledger: shot paths, adapter, the sky numbers, the Spread hues preview count and time.
- [ ] No commit: nothing in the repo changes.

### File map additions

```
packages/shared/src/@types/recipe/steps/{Background,Normalise,Fade,Stretch,Colour,Combine,Display,Luminance,Tone,Saturation}Step.ts   (D3 move + D7–D8)
packages/explorer/src/recipes/steps/{luminance,tone,saturation}Step.constants.ts · recipes/presets/nasa-{galactic-centre,abell-3128,fornax-a}.json
packages/explorer/src/utils/display/{mosaicDisplay,measuredRanges,display.constants,layerGroups,monotoneTangents,curveSamples}.ts   (D3 move; utils/recipe/recipe.constants.ts gone)
packages/explorer/src/services/mosaicOverlay/gpu/encodeFrame.ts · @types/{FramePasses,SizedTargets}.ts   (fix wave: the frame's passes, shared with gpu-check)
packages/explorer/src/@types/mosaic/{LayerGroups,ToneParams}.ts
packages/explorer/src/services/mosaicOverlay/{shaders/{composite,finish}.wgsl, @types/DrawPlan.ts}
packages/explorer/src/components/recipe/CurveField/
tools/gpuCheck/page/{groupsCheck,finishCheck}.ts
packages/shared/src/@types/recipe/MixLayer.ts   (D11a move from explorer @types/color/)
packages/explorer/src/store/recipe/recipeWriters.constants.ts · selectors/selectMix.ts · utils/recipe/{sameValue,upgradeV1}.ts   (D11a–b)
gone in D11: store/color/, @types/store/ColorState.ts, utils/recipe/bakeColours.ts, components/recipe/FilterColours/
```

### Definition of Done additions

**Deliverables:**
- `shot`, `gpu-check` and `seam-check` require `--url`.
- `StepDef.idle` + `DrawFacts`; the Fade row's "needs float data" note.
- Group passes (group target, composite pass, group records); the 48 B layer record without `weight`.
- Manifest v3 with sky-exact histograms (D7b); `measuredRanges` (D7c's neutral sky re-landed, then the phase review removed it).
- `CombineStep` `screen`; `LuminanceStep`, `ToneStep`, `SaturationStep` in the registry, in order 7–9; `FieldSpec` `curve`.
- `layerGroups`, `monotoneTangents`; `MosaicDisplay` carries `groupWeights`, `luminance`, `tone`, `saturation`.
- `CurveField`.
- Presets NASA Galactic Centre, Abell 3128 and Fornax A; NASA Carina on Screen with per-group gains, the map sources named in `presets.constants.ts`.
- GPU checks `groups`, `screen`, `luminance`, `finish`.
- Recipe `version` 2 with `mix: MixLayer[] | null` and `upgradeV1`; `ColourMode` `hues` | `colormap`; `mixChanged` and `selectMix` in the recipe slice; `CURRENT_WRITERS`; the `color` slice, `bakeColours` and `FilterColours` deleted; seven presets carrying their mix; the band menu's `noHue` note (D11).

**Observable behaviours:**
- Spread hues and Fixed hues look as before over the same filters (D4 diff ≤ 1/255).
- **NASA Carina over all seven filters reads as the press image's tone and colour:** Screen-blended hues, NASA's warm cast from the group gains, and no seam across cells (seam-check's `carina` field, green in every mode).
- **seam-check fits out the sky's gradient before it measures a step** (fix wave, *coordinator ruling*), over the fields NGC 2862 and Carina: 324/324 at 1σ, with every line reported and no line explained away.
- **The new steps answer within a frame with no request:** switching combine to Screen, toggling luminance, tone or saturation, dragging a curve handle.
- Fornax A with F146 mixed: luminance on vs off visibly changes faint-structure noise; with F146 not mixed the row says so and the image is unchanged.
- Fade without float data says why it does nothing.
- A saved Phase C recipe loads and looks the same.
- **Choosing a recipe sets the chart's mix** (D11): from a cold start each NASA preset lights exactly its map's bands within the area, in its colours; a band pick shows Modified and Auto back clears it; the mix survives a reload, and Save as keeps it.
- Under a colour map the band menu disables the hues and says why.

**Deferred (do not chase):**
- Phase E: multiscale local contrast / HDR; a sky-surface background step (intra-coadd exposure sky steps, NGC 2862 F062/F213); two-point balance (where a neutral sky returns); `recipeConflicts` for the editor; σ-guided denoise, star reduction, core fill, chroma-noise filtering.
- **Phase E ground prep, first** (planned: Phase E's E0b, E0e and E0g split the capped folders it adds to; the spec's "Folders at the cap" leaves the rest): five folders sit at the 12-entry cap, so the next file in any of them fails `tests/conventions`: `packages/explorer/src/utils/recipe`, `packages/explorer/src/@types/recipe`, `packages/explorer/src/utils/color`, `packages/data/src/utils/levels`, `packages/explorer/tests/sagas` (and `packages/explorer/tests/color`, at 12 after the fix wave). Plan their subfolders before Phase E lands its first helper.
- Known gaps: previews draw NASA Carina's sky bluer than floats (one fixed softness for per-filter knees; the public build shows previews); Galactic Centre chroma; Carina's five near-black hue-flip px (half floats, noted only).
- An LMC preset (until program 1008 renders); an Orion preset (no published map).
- SCNR; per-target filter drops; artefact repair (bloom, ghosts, the worm).
- Colours that outlive Off (an entry is a filter and its colour together); a swatch row for colours outside the palette (D11 deleted `FilterColours`).
- Making the default preset press-like (the look-iteration loop decides).
- An editable curve x (knots stay at fixed x).

### Task 26: Close-out

**Files:** `packages/docs/adrs/<n>-webgpu-overlay-above-aladin.md`, `packages/docs/adrs/<n+1>-recipe-as-data.md` (via the `adr` skill), whatever the audits touch.

- [x] ADR overlay: WebGPU canvas above Aladin, WGSL AIT with f64 anchors and sphere roll, rAF after `A.aladin()`, placement and private fields read, the spike's numbers (≤ 0.32 px, 0 stale frames, Metal f32 trig drift 0.87 px).
- [x] ADR recipe-as-data: fixed-order typed steps, registry, presets as JSON, version + defaults policy, why no shader generator.
- [x] `comment-audit`, `deletion-audit`, `/feature-done`; Q6 note: production delivery stays open (grill Q6 stands for production).

## Phase E — local contrast, sky surfaces, balance, editor rules

Spec: "Phase E: local contrast, sky surfaces, balance, editor rules". Phase E runs after D11 (HEAD 64962c7; D11d's captures are paused with the dev server). Prep first: E0a–E0g, each its own commit. E0d follows E0c; E0g follows E0a and E0b, carries the whole manifest v4 and its one cold rebuild, and lands before E2. Then the feature tasks in the order E1, E2, E4, E3 (E4's rule table lands first, so E3 adds its rule as a row, never inline in `parseRecipe`), the tuning task E5 and the close-out E6. Gates for every task: `npm run typecheck`, `npm test`, `npm run build`, `npm run format:check`. The overlay gates are `npm run gpu-check -- --url 'http://[::1]:5183'` and `npm run seam-check -- --url 'http://[::1]:5183'`.

**Server-dependent gates wait for the owner's go.** gpu-check, seam-check, every 📸 shot, E0g's cold rebuild and E2's measurement need a dev server, and the owner has stopped them (the cold-cache downloads). No agent starts a dev server or runs a check that needs one until the owner says so. Until then a task lands its code with the server-free gates green, and the ledger records it as "implemented, server gates pending", not complete.

**Models:** opus for shader and pipeline work (E0c, E0d, E0g, E1, E2, E3), sonnet for the rest (E0a, E0b, E0e, E0f, E4, E5, E6).

- Owner rulings (2026-12-13), recorded in the spec's Phase E: (1) balance anchors leave out per-group gains and overrides, so NASA's casts survive; (2) balance stays off in Spread hues and Fixed hues, decided later from E3's screenshots; (3) manifest v4 and its one cold rebuild are accepted; (4) the sky surface is off in nebula presets, and E2 stops if sky steps cannot be told from galaxy light; (5) local contrast fades out below 2 screen px when zoomed out; (6) manifest v4 stores the chunks as pre-gzipped f16, gated at 0.05σ at the sky and seam-check 324/324.
- Ruling: balance anchors run through the pixel path on the GPU (an anchor pass), not a CPU twin of `stretch()` — the owner's rule says no CPU path for a pixel operation, and a twin is a mirror that drifts; this replaces the Phase D text "through the CPU stretch twin" — cost: one 2×1 pass and E0d's function split.
- Ruling: local contrast reads a separately rendered, padded, coarser base view rather than clamping σ in screen pixels — a clamp changes the look with zoom, and an arcsec radius at deep zoom outgrows any screen pad — cost: a second render at ≤ ¼ of the screen's pixels, only while the step is on.
- Ruling: the sky grid lives in `packages/data/src/utils/noise/` beside the σ grid, from one estimator (`robustSky`) — `utils/levels/` is at 12 and the two grids share their estimator — cost: none.
- Ruling: manifest v4 is one task, E0g: f16 chunks, the plugin's `Content-Encoding`, the r16float upload and E2's sky grid measured at build, in one cold rebuild — two version bumps would cost two cold rebuilds of every cached coadd — cost: if E2 stops under ruling 4, E2 deletes the unread `sky` field, `skyGrid` and `SKY_NODES` with no version bump.
- Ruling: the local-contrast UV map rides in its own contrast row, bound to the blur and output passes, not in the view row — the base view packs a view row of its own, which would carry a map it never reads — cost: one 32 B buffer and `packContrast`.
- Ruling: the capped-folder split is narrowed to the folders Phase E adds files to (spec, "Folders at the cap") — refactor-ground allows only the joints the feature needs — cost: the other capped folders wait for whoever adds to them.

### Review focus additions

14. **Still nothing per tile or per viewport.** No readback, no frame statistic. `contrastFrame` reads the view's geometry only; the anchor pass reads pooled stats only. Grep the diff for `mapAsync`/`copyTextureToBuffer` outside `tools/`.
15. **Shared edges really are shared.** After `skySurfaces`, the edge nodes of every neighbour pair are equal (E2 test). The bilinear surface of two neighbours agrees along the whole edge (GPU `surface` check, an edge texel from both sides).
16. **Absent means identity, through the split.** E0c: every gpu-check passes unchanged, and NGC 2862 and Carina before/after diff ≤ 1/255. E1/E3: step absent = Phase D output within 1e-3.
17. **Byte layouts move in step** (extends 13). Layer record 64 B (`surface` @40, `coreRect` @48), display row 144 B, the contrast row and the anchor buffer added. The layout comment in `overlayShaders.constants.ts`, `packDisplay`/`packContrast`, the WGSL structs and the `packDisplay` test change together.
18. **Memory per levels build** (extends 5), next to the v4 rebuild. The dev server's RSS reached 2730 MB while building levels. E0g measures peak RSS per build over the cold rebuild and writes a bound into the spec's Risks; RSS that grows with the count of builds done means a buffer outlives its build. The f16 copy and the gzip buffer must not outlive their chunk's write.

### Task E0a: One sky estimator returns the median and σ

**Model:** sonnet · **Gates:** standard four · **📸** no

**Files:** `packages/data/src/utils/noise/robustSigma.ts` → `robustSky.ts` (rename), `packages/data/src/utils/noise/sigmaGrid.ts`, `packages/data/tests/noise/robustSigma.test.ts` → `robustSky.test.ts`, `packages/data/tests/noise/sigmaGrid.test.ts`.

**Contract:** `robustSky(values: Float32Array, minCount: number): { sky: number; sigma: number } | null`; `sky` is the median of the last clipped window. `sigmaGrid` reads `.sigma`.

- [ ] Test `the sky is the median of the clipped window`: seeded Gaussian, mean 0.1, σ 0.002, plus 5 % outliers at +1 → sky within 0.0002 of 0.1. Existing σ cases keep their numbers.
- [ ] No manifest change (σ grid unchanged); commit.

### Task E0b: gpu-check pages split by pipeline stage

**Model:** sonnet · **Gates:** standard four + gpu-check · **📸** no

**Files:** `tools/gpuCheck/page/{nanBilinearCheck,noiseCheck,projectionCheck}.ts` + `projectionProbe.wgsl` → `page/checks/accumulate/`; `tools/gpuCheck/page/{resolveCheck,groupsCheck,groupsCheck.constants,finishCheck,finishCheck.constants}.ts` → `page/checks/frame/`; `tools/gpuCheck/gpuCheck.ts` and `page/harness/*` (repoint).

- [ ] No new test (a move); gpu-check 38/38 PASS; commit.

### Task E0c: The resolve ends at a display target; an output pass finishes

**review: yes** · **Model:** opus · **Gates:** standard four + gpu-check + seam-check · **📸** regression diff (not vs NASA)

**Files:** `packages/explorer/src/services/mosaicOverlay/shaders/{resolve.wgsl,output.wgsl (create),overlayShaders.constants.ts}`, `packages/explorer/src/services/mosaicOverlay/gpu/{encodeFrame,frameLoop,pipelines}.ts`, `packages/explorer/src/services/mosaicOverlay/gpu/encodeOutput.ts` (create), `packages/explorer/src/services/mosaicOverlay/@types/{FramePasses,SizedTargets}.ts`, `packages/explorer/src/services/mosaicOverlay/@types/OutputPasses.ts` (create), `packages/explorer/src/services/mosaicOverlay/mosaicOverlay.constants.ts` (`DISPLAY_TARGET`), `tools/gpuCheck/page/harness/*` (resolve helpers read the output pass), `tools/gpuCheck/page/checks/frame/*`.

**Contract:**

```ts
type FramePasses = { …as today, minus `output`; display: GPUTexture };      // rgba16float: display-linear rgb (combine → luminance → gain), alpha coverage 0/1
encodeFrame(device, encoder, frame: FramePasses): void                       // unchanged sequence, ends with the resolve into `display`
type OutputPasses = { output: GPURenderPipeline; group: GPUBindGroup; target: GPUTexture };
encodeOutput(encoder: GPUCommandEncoder, out: OutputPasses): void           // finish (tone, saturation), sRGB, opacity → target
```

**Behaviour:** `resolve.wgsl` keeps the combine, luminance and gain and writes `vec4f(c * gain, 1)` where coverage > 0, else 0. `output.wgsl` loads `display`: alpha 0 → transparent; else `srgbEncode(finish(c))`, premultiplied by opacity. `frameLoop` and gpu-check both call `encodeFrame` then `encodeOutput`, so the check proves the app's pass order.

- [ ] No new unit test (a pass split); every existing GPU check passes unchanged at its tolerance.
- [ ] **📸** NGC 2862 (Spread hues) and Carina (NASA Carina), 1728 × 1000, at the task's base commit and after. Pixel diff ≤ 1/255 everywhere; log the max diff and the 4K frame GPU time (7 groups) in the ledger.
- [ ] seam-check 324/324; commit.

### Task E0d: The per-pixel math becomes WGSL functions with two callers

**review: yes** · **Model:** opus · **Gates:** standard four + gpu-check · **📸** no

**Files:** `packages/explorer/src/services/mosaicOverlay/shaders/{accumulate,composite,resolve}.wgsl`, `shaders/pixel.wgsl` (create: the shared functions), `shaders/display.wgsl` (delete: its `Display` struct and `stretch()` move into `pixel.wgsl`, beside the functions that use them), `shaders/overlayShaders.constants.ts`.

**Contract (WGSL signatures):**

```wgsl
fn normalisedSample(v: f32, sky: f32, spread: f32, gain: f32) -> f32                       // (v − sky)/spread · gain; offset and surface are subtracted by the caller
fn sampleSoftness(stretchSigma: f32, d: Display) -> f32                                       // fixed or noise softness, as accumulate today
fn groupContribution(n: f32, soft: f32, weight: vec3f, d: Display) -> GroupSum              // what composite blends: rgb (add/screen/lupton), alpha mean(W), softness·mean(W)
fn resolveColour(sum: vec4f, softSum: f32, lum: vec4f, d: Display) -> vec3f                 // combine, colormap, luminance; no gain, no balance
```

**Behaviour:** the fragment entry points become texture loads, calls to these functions and the writes. The math does not change. The functions take values, not textures, so E3's anchor pass calls them on uniform inputs. `shaders/` stays at 10 entries (E1 and E3 bring it to 12).

- [ ] No new test (a refactor); gpu-check 38/38 at unchanged tolerances; commit.

### Task E0e: `utils/recipe/` and `@types/recipe/` split by concern

**Model:** sonnet · **Gates:** standard four · **📸** no

**Files** (named as they are at 64962c7):
- `packages/explorer/src/utils/recipe/` keeps the recipe *format*: `parseRecipe`, `upgradeV1`, `stepOf`, `sameValue`, `loadedLibrary`, `luminanceFilter`, `mixedLuminance`.
- The *editor* helpers move to `utils/recipe/editor/`: `stepIdles`, `stepSummaries`, `moveCurveKnot`, `toThreeSignificant`, `withFilterOverride`.
- In `packages/explorer/src/@types/recipe/`, the editor types move to `@types/recipe/editor/`: `FieldSpec`, `FieldState`, `ExposureField`, `StepDef`, `PrepRow`, `RecipeOption`, `MeasuredRange`. `DiskStatus`, `DiskStatusChange`, `RecipeFiles`, `RecipeIssue` and `RecipeLibrary` stay.
- Repoint every importer (the registry rows in `recipes/`, `utils/fields/fieldState.ts`, `utils/display/measuredRanges.ts`, the containers and `components/recipe/**`, `components/AreaPanel/RecipeRow/`, and the tests).

Result: `utils/recipe/` 8 entries, `@types/recipe/` 6.

- [ ] Grep: no import of a moved path's old location. No new test; commit.

### Task E0f: One background record per coadd

**review: yes** · **Model:** sonnet · **Gates:** standard four + gpu-check + seam-check · **📸** no

**Files:** `packages/explorer/src/@types/levels/CoaddBackground.ts` (create), `packages/explorer/src/@types/mosaic/MosaicDisplay.ts`, `packages/explorer/src/utils/display/mosaicDisplay.ts`, `packages/explorer/src/services/mosaicOverlay/utils/packDisplay.ts`, `packages/explorer/tests/display/mosaicDisplay.test.ts`, `packages/explorer/tests/overlay/packDisplay.test.ts`, `tools/gpuCheck/gpuCheck.constants.ts` (its base display's `offsets: {}`).

**Contract:** `type CoaddBackground = { offset: number; surface: number }`; `MosaicDisplay.offsets` → `backgrounds: Record<string, CoaddBackground>` (surface 0 everywhere until E2). `mosaicDisplay`'s `offsets` argument and `MosaicState.offsets` keep their names: they are the solved offsets, one measured fact.

- [ ] Existing offset assertions move to `backgrounds[name].offset`; no new test. Commit.

### Task E0g: Manifest v4 — f16 chunks served pre-gzipped, and the sky grid

**review: yes** (file format, plugin, GPU upload) · **Model:** opus · **Gates:** standard four + gpu-check + seam-check 324/324 + the cold rebuild · **📸** no

Owner rulings 3 and 6. Runs after E0a (`skyGrid` reads `robustSky`) and E0b (the gpu-check path), before E2. Two commits: the codec move, then manifest v4 whole, so no v4 manifest ever lacks a field.

**Gate reference σ (resolved, coordinator's call; spec Open questions):** the 0.05σ gate divides by the pooled level-0 σ. A guard keeps every level's error under 0.25σ of its own σ.

**Files:**
1. Codec move (commit 1): `packages/data/src/utils/levels/{encodeChunk,decodeChunk}.ts` → `packages/data/src/utils/codec/{encodeF32Chunk,decodeF32Chunk}.ts` (move and rename: the incumbent takes its marked name beside its f16 sibling), `CHUNK_MAGIC` and `CHUNK_HEADER_BYTES` from `utils/levels/levels.constants.ts` → `utils/codec/codec.constants.ts` (`CHUNK_MAGIC` becomes `F32_CHUNK_MAGIC`), `packages/data/tests/levels/chunkCodec.test.ts` → `packages/data/tests/codec/f32Chunk.test.ts`; repoint `packages/data/src/devServer/levels/levelStore.ts`, `packages/explorer/src/services/levelSource/levelSource.ts` and the tests. `utils/levels/` 12 → 10.
2. f16 chunks: `packages/data/src/utils/codec/{encodeF16Chunk,decodeF16Chunk}.ts` (create), `codec.constants.ts` (`F16_CHUNK_MAGIC = 'RXH1'`, `F16_MAX = 65504`), `packages/data/src/@types/levels/F16Chunk.ts` (create), `packages/data/src/devServer/levels/{levelStore,levelsPlugin,levels.constants}.ts` (`CHUNK_EXTENSION = '.f16.gz'`, `EDGES_FILE = 'edges.f32.gz'`), `packages/data/src/@types/devServer/LevelStore.ts`; explorer: `@types/levels/{LevelSource,LevelResult}.ts`, `@types/overlay/MosaicOverlay.ts`, `services/levelSource/levelSource.ts`, `services/mosaicOverlay/gpu/textures.ts`, `store/mosaic/mosaicSaga/streamLevelsSaga.ts`; tests: `packages/data/tests/codec/f16Chunk.test.ts` (create), `packages/data/tests/fixtures/levels/abell3128-f213-L5.rxl1` (create: one real chunk, copied from the v3 cache before the rebuild), `packages/data/tests/devServer/{levelsPlugin,levelStore}.test.ts`, `packages/explorer/tests/levels/levelSource.test.ts`, `tools/gpuCheck/page/checks/accumulate/nanBilinearCheck.ts` (an r16float case).
3. Sky grid: `packages/data/src/@types/levels/SkyGrid.ts` (create), `packages/data/src/@types/levels/LevelManifest.ts`, `packages/data/src/utils/noise/{skyGrid (create),noise.constants}.ts` (`SKY_NODES = 7`), `packages/data/src/utils/levels/levels.constants.ts` (`LEVEL_MANIFEST_VERSION = 4`), `packages/data/src/devServer/levels/buildCoaddLevels.ts`, `packages/data/tests/noise/skyGrid.test.ts` (create), `packages/data/tests/devServer/buildCoaddLevels.test.ts`.
4. Docs: the spec's "Manifest v4" Risks line with the measured RSS bound.

**Contract:**

```ts
type F16Chunk = { key: ChunkKey; width: number; height: number; gutter: number; bits: Uint16Array };   // f16 bit patterns, LE
encodeF16Chunk(chunk: GutteredImage): Uint8Array        // RXH1; v > F16_MAX → +Inf, v < −F16_MAX → −Inf, NaN stays NaN; no gzip
decodeF16Chunk(bytes: ArrayBuffer): Omit<F16Chunk, 'key'>   // views bytes (no copy, no float conversion); throws on a wrong magic or size
encodeF32Chunk(chunk: GutteredImage): Uint8Array        // RXL1, was encodeChunk: now the edges file only
decodeF32Chunk(bytes: ArrayBuffer): GutteredImage       // was decodeChunk
type SkyGrid = { nodes: number; level: number; values: (number | null)[] };   // nodes × nodes row-major, MJy/sr, on HISTOGRAM_LEVEL
skyGrid(level: LevelImage): SkyGrid
type LevelManifest = { …; version: 4; sky: SkyGrid };
LevelSource.chunk(coadd, key, signal): Promise<F16Chunk>
MosaicOverlay.uploadLevel(chunk: F16Chunk): void        // r16float, writeTexture of `bits`, bytesPerRow width · 2
```

| Offset | Type | `RXH1` field |
|---|---|---|
| 0 | 4 × ASCII | magic `RXH1` |
| 4 / 8 / 12 | u32 LE | width, height (gutter included), gutter px per side, as `RXL1` |
| 16 | f16 LE × width × height | MJy/sr, row-major, row 0 = array row 0; NaN = no data; +Inf = saturated |

**Behaviour:**
- `levelStore.write` gzips every binary file once (`node:zlib`): each `encodeF16Chunk` result to `L<k>/<cx>_<cy>.f16.gz`, and the `encodeF32Chunk` edges file to `edges.f32.gz`. A write replaces the coadd's directory, so no v3 file survives the rebuild.
- The plugin's chunk and edges routes keep their one shared answer: 200 with the stored bytes, `Content-Type: application/octet-stream`, `Content-Encoding: gzip` and the stored length; it reads no `Accept-Encoding` and zips nothing. Only the manifest JSON and error bodies keep `send`'s per-request gzip.
- `levelSource.chunk` hands the fetched (browser-decompressed) bytes to `decodeF16Chunk`. `textures.put` takes the texture format and bytes per texel as arguments, with no branch inside: `uploadLevel` passes r16float and `bits`, `uploadPreview` r32float as now. The bind group layout (`unfilterable-float`, `textureLoad`) does not change.
- The build computes the histogram, σ grids and the sky grid from the f32 pyramid, as now; f16 exists only on disk and on the wire.
- `skyGrid` measures level 2 (1200 px): 7 × 7 nodes at 200-px spacing, each the `robustSky` median of the 200 × 200 window centred on it, clipped to the core (edge nodes one-sided, corners a quarter); too few pixels → null.

- [ ] Test `an f16 chunk keeps NaN, +Inf and −Inf; a finite value above 65504 reads +Inf`: a chunk holding NaN, ±Inf, 65504, 65505, 1e6, −1e6 and 0.1 → decoded bits read NaN, +Inf, −Inf, 65504, +Inf, +Inf, −Inf and f16(0.1).
- [ ] Test `f16 error at the sky stays under 0.05σ on a real chunk`: the fixture (Abell 3128 F213, level 5, the measured worst case), its sky = the median of its finite pixels, over every pixel within 3σ of the sky, |f16(v) − v| < 0.05 × the filter's pooled level-0 σ and < 0.25 × the chunk's own level σ.
- [ ] Test `a chunk and the edges file are served as stored, gzip-encoded, never zipped twice` (levelsPlugin): each response carries `Content-Encoding: gzip`, its body equals the stored file byte for byte, and gunzipped it decodes to the chunk or the edges.
- [ ] Test `a version-3 manifest counts as absent; the rebuild leaves no v3 file` (levelStore over a temp dir holding a v3 coadd).
- [ ] Test `a node is the clipped median of its window`: a synthetic 1200² level with a +0.01 step at column 600 → nodes left of it read the base, right of it base + 0.01, nodes on column 600 the window median. Test `corner and edge windows are clipped to the core`.
- [ ] Test `a chunk body decodes to its bits without a copy` (levelSource with a fake fetch returning `RXH1` bytes).
- [ ] GPU check `nan-bilinear-f16`: the existing NaN-bilinear case on an r16float texture uploaded through `createTextures` from u16 bits: the NaN tap is skipped and a +Inf tap draws the stretch's white.
- [ ] **Server-gated:** one cold rebuild of every cached coadd at 3 concurrent builds. Log the duration, the cache size before and after (expect ~38 → ~8 GB), and peak RSS per build; write the bound into the spec's Risks. If RSS grows with the count of builds done, find the retained buffer and fix it here.
- [ ] **Server-gated:** gpu-check all PASS; seam-check 324/324.
- [ ] Commit (×2).

### Task E1: Local contrast on the composited screen image

**review: yes** · **Model:** opus · **Gates:** standard four + gpu-check + seam-check (+ `contrast` mode) · **📸** side by side with NASA's images (Fornax A rings, Carina dust edges)

**Files:** `packages/shared/src/@types/recipe/steps/LocalContrastStep.ts` (create), `packages/shared/src/@types/recipe/Step.ts`, `packages/explorer/src/recipes/steps/localContrastStep.constants.ts` (create), `packages/explorer/src/recipes/steps/{toneStep,saturationStep,displayStep}.constants.ts` (orders 10–12), `packages/explorer/src/recipes/recipes.constants.ts`, `packages/explorer/src/@types/overlay/ContrastFrame.ts` (create), `packages/explorer/src/@types/mosaic/MosaicDisplay.ts`, `packages/explorer/src/utils/display/{contrastFrame (create),mosaicDisplay}.ts`, `packages/explorer/src/utils/display/display.constants.ts` (`CONTRAST_TAPS = 4`, `CONTRAST_MIN_PX = 2`, `CONTRAST_PAD_SIGMAS = 3`, `CONTRAST_FLOOR`), `packages/explorer/src/services/mosaicOverlay/shaders/{contrast.wgsl (create: luma + blur),output.wgsl,pixel.wgsl,overlayShaders.constants.ts}`, `packages/explorer/src/services/mosaicOverlay/gpu/{frameLoop,pipelines,encodeOutput}.ts`, `packages/explorer/src/services/mosaicOverlay/@types/OutputPasses.ts`, `packages/explorer/src/services/mosaicOverlay/utils/{packDisplay,packContrast (create)}.ts`, `packages/explorer/src/services/mosaicOverlay/mosaicOverlay.constants.ts` (`DISPLAY_BYTES = 144`, `CONTRAST_BYTES = 32`), `packages/explorer/src/store/mosaic/mosaicSaga/streamLevelsSaga.ts` (wants the base view's chunks), `packages/explorer/src/store/mosaic/mosaicSaga/utils/levelWants.ts`; tests: `packages/explorer/tests/display/{contrastFrame (create),mosaicDisplay}.test.ts`, `packages/explorer/tests/overlay/packDisplay.test.ts`, `packages/explorer/tests/sagas/streamLevelsSaga.test.ts`, `packages/explorer/tests/recipe/parseRecipe.test.ts`, `tools/gpuCheck/page/checks/frame/{contrastCheck,contrastCheck.constants}.ts` (create), `tools/seamCheck/seamCheck.constants.ts` (a `contrast` mode).

**Contract:** `LocalContrastStep`, `ContrastFrame` and `contrastFrame(view, radiusArcsec)` as the spec's Contracts; `packContrast(frame: ContrastFrame): Float32Array` (the 32 B contrast row: `uvScale` vec2f @0, `uvOffset` vec2f @8, `sigmaPx` @16). The frame loop packs `contrastFrame(view, contrast.radius)` every frame, step on or off: with the step absent the output pass's identity values ignore the row, so there is no null case. Display row: `contrastCompress` @120, `contrastKnee` @124, `contrastDetail` @128 (144 B; E3 fills @116). Fields:
- `radius`: Radius, 2–120 arcsec, log, step 0.5, unit "″".
- `compress`: Compress, 0–1, step 0.01.
- `knee`: Knee, 0.01–1, log.
- `detail`: Detail, 0–3, step 0.05.

Summary: `` `${radius}″ · compress ${compress} · detail ${detail}` ``. Registry defaults `{ radius: 20, compress: 0.5, knee: 0.25, detail: 1 }`.

**Behaviour:**
- Y = Rec.709 luma of the display-linear colour; ℓ = log2(max(Y, CONTRAST_FLOOR)). The base b is the coverage-weighted Gaussian of ℓ (Σw·ℓ / Σw, w = coverage) with σ = `radius` arcsec. b′ = b > log2(knee) ? log2(knee) + (1 − compress)·(b − log2(knee)) : b; ℓ′ = b′ + detail·(ℓ − b); the colour scales by 2^(ℓ′ − ℓ).
- The base view: pixel = max(σ / CONTRAST_TAPS, CONTRAST_MIN_PX × the screen pixel) arcsec; padded by CONTRAST_PAD_SIGMAS σ per side; same centre and rotation, fov scaled by the padded width. A screen pixel maps to base UV by `uvScale`, `uvOffset`. Below 2 screen px of σ the effect fades toward identity (owner ruling 5).
- The frame loop draws the base view only when the display's contrast is not identity: `frameViews` = [view] or [view, base]. The base view packs its own view row; the contrast row comes from the main view's `contrastFrame`.
- `streamLevelsSaga` wants `wantedChunks` over both views, its signature gaining the step's radius, so a radius change re-wants and a stretch edit still fetches nothing.

- [ ] Test `contrastFrame maps a screen pixel to the base pixel of the same sky point` (three views: zoomed out, 0.3°, 0.02°; the screen centre and a corner, ± 0.01 base px). Also `the base pixel is never finer than two screen pixels` and `the pad is three σ on every side`.
- [ ] Test `localContrast parses; an old recipe parses unchanged; orders are 9–12` (E3 adds balance at 8).
- [ ] Test `a contrast edit re-wants nothing; a radius change re-wants the base view` (streamLevelsSaga with fakes).
- [ ] Test `packDisplay writes contrast at 120–128` and `packContrast lays the uv map at 0 and 8 and sigmaPx at 16`.
- [ ] GPU check `contrast` (synthetic display texture, base built by the app's passes):
  - (1) step absent → output = E0c output ± 1e-3;
  - (2) a flat field Y 0.5 with compress 0.5, knee 0.25 → every pixel, the outermost row included, equals the hand value ± 1e-3 (no edge effect);
  - (3) a vertical luma edge 0.05 | 0.8 → the base across it follows Φ(x/σ) in log2 within 2e-2;
  - (4) a coverage hole in a flat field → its rim equals the far field ± 1e-3.
- [ ] **📸 side by side with NASA** (headless GPU Chromium, NASA presets through the store with `localContrast` set by hand, 1728 × 1000, D10's views and NASA references):
  - Fornax A 4×4 off/on, next to NASA's Fornax JPEG: the rings and inner dust show. Log Lp50/Lp99/Lp99.9 against NASA's.
  - Carina D10 block off/on next to `look1/nasa-carina-region.jpg`, plus a 1:1 dust-edge crop.
  - A bright-star crop at 1:1: no dark ring.
  - A 100 px pan pair: overlap diff p95 ≤ 2/255.
- [ ] seam-check: existing modes plus `contrast` (NGC 2862 and Carina fields with radius 20, compress 0.5, detail 1.2) → all lines ≤ 1σ; log the worst line. If the visit-change line fails at detail 1.2, log it and keep presets at detail ≤ 1.1 (spec Risk).
- [ ] Commit.

### Task E2: Sky surfaces from the manifest grid

**review: yes** · **Model:** opus · **Gates:** standard four + gpu-check + seam-check (+ `surface` mode) · **📸** NGC 2862 before/after (no NASA image of this field; MAST F062/F213 previews are the reference)

The client half only: E0g already measures the `SkyGrid` and wrote it into manifest v4.

**Measure first** (server-gated: reads v4 manifests; logged in the report and ledger): at NGC 2862 (1020, the seam-check 2×2 block) and Fornax A (1060), per filter, log every node's |node − pooled p50| / pooled level-2 σ. Separate nodes on the exposure-box steps from nodes inside a galaxy, choose `SKY_NODE_REJECT` between the two populations, and log both distributions. **Owner ruling 4:** if the populations overlap, stop and report. E2 then commits only the deletion of the unread `sky` field, `skyGrid`, `SKY_NODES` and `skyGrid.test.ts`, with no version bump.

**Files:** `packages/shared/src/@types/recipe/steps/BackgroundStep.ts`, `packages/explorer/src/recipes/steps/backgroundStep.constants.ts` (choice Model: Offset · Surface; `idle`: "needs float data · offsets only" without manifests), `packages/explorer/src/@types/store/MosaicState.ts` (`surfaces`), `packages/explorer/src/store/mosaic/{actions,mosaicSlice}.ts` (`surfacesMeasured`), `packages/explorer/src/store/mosaic/measureSaga/solveSeamsSaga.ts`, `packages/explorer/src/utils/seams/{skySurfaces (create),seams.constants}.ts` (`SKY_NODE_REJECT`), `packages/explorer/src/@types/mosaic/MosaicDisplay.ts` (`surfaces`), `packages/explorer/src/utils/display/mosaicDisplay.ts`, `packages/explorer/src/services/mosaicOverlay/shaders/{accumulate,pixel}.wgsl`, `shaders/overlayShaders.constants.ts`, `packages/explorer/src/services/mosaicOverlay/gpu/{frameLoop,pipelines}.ts` (the storage buffer), `packages/explorer/src/services/mosaicOverlay/utils/packDisplay.ts` (64 B record), `packages/explorer/src/services/mosaicOverlay/mosaicOverlay.constants.ts` (`LAYER_RECORD_BYTES = 64`); tests: `packages/explorer/tests/levels/skySurfaces.test.ts` (create), `packages/explorer/tests/display/mosaicDisplay.test.ts`, `packages/explorer/tests/overlay/packDisplay.test.ts`, `packages/explorer/tests/sagas/measureSaga.test.ts`, `tools/gpuCheck/page/checks/accumulate/surfaceCheck.ts` (create), `tools/seamCheck/seamCheck.constants.ts` (`surface` mode).

**Contract:** `BackgroundStep.model` and `skySurfaces(manifests, pairs, stats, sigmas)` as the spec's Contracts. `surfacesMeasured({ [fileSetName]: number[] })` from `solveSeamsSaga` on each manifest batch (surfaces need manifests and pooled stats, not edges). `mosaicDisplay` puts the grids in `surfaces` (index 0 all zero) and the index in `backgrounds[name].surface` when the model is `'surface'`, else 0. Layer record: `surface` u32 @40, `coreRect` vec4f @48 (the chunk's rect in core coords, 0–1), 64 B.

**Behaviour:**
- Rejected nodes (|node − pooled p50| > SKY_NODE_REJECT × pooled level-2 σ) and null nodes are filled by the normalised mean of their non-null neighbours.
- Nodes on an edge two neighbours share (`neighbourPairs`; corners through chains of pairs) take one value, the mean of every estimate.
- Surfaces have zero mean per connected group, as `solveOffsets`.
- Accumulate subtracts the bilinear surface beside `tileOffset`; previews subtract it in their own units.

- [ ] Test `neighbours' shared edge nodes are equal after the merge` (3 coadds in an L, one pair sharing a corner chain) and `surfaces have zero mean per connected group`.
- [ ] Test `a rejected node takes its neighbours' mean`; `a coadd without pairs keeps its own nodes, gauge applied`.
- [ ] Test `packDisplay lays surface at byte 40 and coreRect at 48`.
- [ ] GPU check `surface`: a chunk with coreRect (0.25, 0.25, 0.25, 0.25) on a 3×3-node ramp → a texel at known core coords reads the hand-bilinear subtraction ± 1e-6 (synthetic r32float texture, as the other accumulate checks). An edge texel drawn from both neighbours reads the same surface.
- [ ] **📸** NGC 2862 2×2 (Spread hues), model offset vs surface at fov 0.3, next to the F062 and F213 MAST previews (`look1/sbs1-ngc2862.jpg`). Metric: per filter, the spread of sky medians over a 6×6 grid of screen boxes, in pooled σ. Expect F213 0.56σ → ≤ 0.2σ, F062 0.25σ → ≤ 0.15σ. Plus NGC 2862's own disk at 1:1: no dark moat around the galaxy.
- [ ] seam-check existing modes + `surface` → all ≤ 1σ; the visit-change line logged.
- [ ] Commit.

### Task E3: Two-point balance through an anchor pass

**review: yes** · **Model:** opus · **Gates:** standard four + gpu-check + seam-check (+ `balance` mode) · **📸** side by side with NASA's images (Abell 3128, Fornax A skies)

**Files:** `packages/shared/src/@types/recipe/steps/BalanceStep.ts` (create), `packages/shared/src/@types/recipe/Step.ts`, `packages/explorer/src/recipes/steps/balanceStep.constants.ts` (create, order 8, `idle` without measured stats), `packages/explorer/src/recipes/recipes.constants.ts`, `packages/explorer/src/@types/mosaic/{AnchorLayer (create),MosaicDisplay}.ts`, `packages/explorer/src/utils/display/{anchorLayers (create),mosaicDisplay}.ts`, `packages/explorer/src/utils/display/display.constants.ts` (`BALANCE_MIN_SPAN = 1e-4`), `packages/explorer/src/recipes/recipeRules.constants.ts` (the balance row in `RECIPE_RULES`), `packages/explorer/src/services/mosaicOverlay/shaders/{anchor.wgsl (create),resolve.wgsl,pixel.wgsl,overlayShaders.constants.ts}`, `packages/explorer/src/services/mosaicOverlay/gpu/{encodeFrame,frameLoop,pipelines}.ts`, `packages/explorer/src/services/mosaicOverlay/@types/FramePasses.ts` (anchor pipeline, buffer, target), `packages/explorer/src/services/mosaicOverlay/utils/packDisplay.ts` (`balanceOn` @116, the anchor buffer); tests: `packages/explorer/tests/display/{anchorLayers (create),mosaicDisplay}.test.ts`, `packages/explorer/tests/overlay/packDisplay.test.ts`, `packages/explorer/tests/recipe/parseRecipe.test.ts`, `tools/gpuCheck/page/checks/frame/balanceCheck.ts` (create), `tools/seamCheck/seamCheck.constants.ts` (`balance` mode).

**Contract:** `BalanceStep`, `AnchorLayer` and `MosaicDisplay.balance` as the spec's Contracts.

```ts
anchorLayers(layers: LayerParams[], stats: Record<FilterId, Histogram>, normalise: NormaliseStep): AnchorLayer[]   // measured ranges (measuredRanges), pooled p50; overrides and gains left out (owner ruling 1)
```

**Behaviour:**
- Anchors per mixed filter: sky = pooled p50, white = pooled `normalise.high` percentile; measured ranges, gain 1, tile offset 0, surface 0, no fade.
- `encodeFrame` begins with the anchor pass when `balance` is non-null. Its fragment shader loops over the `AnchorLayer` records for the sky (x = 0) and white (x = 1) pixels: `normalisedSample` at gain 1, the group mean, `groupContribution` per group, the luminance layer's own sum, then `resolveColour`.
- The resolve loads both anchor texels and maps per channel before gain, weighted by `balanceOn` (0 = identity): c′ = Y(s) + (c − s) · (Y(w) − Y(s)) / (w − s); a channel with |w − s| < BALANCE_MIN_SPAN stays identity.
- With no anchor buffer bound, a 2×1 identity target is bound, so there is one shader path.
- `RECIPE_RULES` gains the row "Balance needs Colour set to Filter hues" (balance with a colour map), so `parseRecipe` rejects it and the editor disables the Balance checkbox under a colour map, with no new code in either.

- [ ] Test `anchors read measured ranges and ignore overrides and gains` (anchorLayers: a filter with `perFilter.gain` 1.3 and a sky override → its anchor uses the pooled low/high/p50).
- [ ] Test `balance parses; with colormap it is rejected` (via `parseRecipe`) and `enableConflict blocks balance under a colour map` (in `choiceConflicts.test.ts`).
- [ ] Test `packDisplay writes balanceOn at 116 and one 32 B anchor record per layer`.
- [ ] GPU check `balance` (in `balanceCheck.ts`). Three one-filter groups, synthetic values, noise softening on with different σ per filter (D10's tint case):
  - (1) A pixel at every filter's p50 reads neutral grey, |r − g|, |g − b| ≤ 1e-3, at the anchor's luma ± 1e-3.
  - (2) A pixel at every filter's high percentile reads neutral.
  - (3) Blue + red only: green stays identity (no lift, no NaN).
  - (4) Step absent = E1 output ± 1e-3.
- [ ] **📸 side by side with NASA:** Abell 3128 and Fornax A (D10 views, their NASA presets), balance off/on, next to NASA's JPEGs. Log sky 8-bit medians and sky OKLab C/h each way. Also Spread hues at Abell and at Carina with balance on, so the nebula field shows what neutralising a nebula's median does: the input to the owner's ruling 2 decision. Plus the editor at 1728 with Colour set to Colour map: the Balance checkbox disabled with its note.
- [ ] seam-check existing modes + `balance` → all ≤ 1σ; commit.

### Task E4: The editor reads the cross-step rules

**review: yes** (parser = file format) · **Model:** sonnet · **Gates:** standard four · **📸** editor at 1728 and 400

Load `create-component` and `ui-ux.md` first. Runs after E0e and before E3.

**Files:** `packages/explorer/src/@types/recipe/RecipeRule.ts` (create), `packages/explorer/src/utils/recipe/{recipeConflicts (create),parseRecipe}.ts`, `packages/explorer/src/utils/recipe/editor/{choiceConflicts,enableConflict}.ts` (create), `packages/explorer/src/recipes/recipeRules.constants.ts` (create: `RECIPE_RULES`), `packages/explorer/src/@types/recipe/editor/FieldState.ts` (choice: `blocked: Record<string, string>`), `packages/explorer/src/utils/fields/fieldState.ts`, `packages/explorer/src/components/containers/StepEditorContainer.tsx`, `packages/explorer/src/components/recipe/{StepField,StepRow}/*.tsx`; tests: `packages/explorer/tests/recipe/{recipeConflicts (create),choiceConflicts (create),parseRecipe,fieldState}.test.ts` (`tests/recipe/` reaches 12).

**Contract:** as the spec. `type RecipeRule = (steps: Step[]) => RecipeIssue | null`. `RECIPE_RULES` lists today's two rules with their messages: "Colour map needs Combine set to Add", "Luminance needs Colour set to Filter hues"; E3 adds the balance row. `parseRecipe` calls `recipeConflicts` once instead of its inline checks (`parseRecipe.ts:119–140` at 64962c7).

**Behaviour:**
- A choice option whose pick would add an issue renders `disabled`. The field's note names the issue: "Screen: Colour map needs Combine set to Add".
- An optional step whose enabling would add one shows its checkbox disabled with the note.
- No container branches on kind; the container passes `choiceConflicts` / `enableConflict` results through `fieldState`.

- [ ] Test `recipeConflicts finds each rule` (two cases + a clean recipe → []).
- [ ] Test `choiceConflicts blocks only the values that add an issue` (combine under colormap → screen and lupton blocked, add free; already-conflicting recipe → no new blocks reported for the existing issue).
- [ ] Test `enableConflict blocks luminance under a colour map` (in `choiceConflicts.test.ts`).
- [ ] Test `parseRecipe keeps its rule messages` (existing cases pass unchanged).
- [ ] **📸** at 1728 and 400: Colour set to Colour map with Combine open (Screen and Lupton disabled, note shown); the Luminance checkbox disabled with its note (E3 shows Balance's). Keyboard: the disabled options are skipped.
- [ ] Commit.

### Task E5: NASA presets tuned with the Phase E steps, side by side with NASA

**Model:** sonnet · **Gates:** standard four + gpu-check + seam-check (existing fields, tuned presets) · **📸** side by side with NASA's images: the parity check

**Files:** `packages/explorer/src/recipes/presets/{nasa-carina,nasa-galactic-centre,nasa-abell-3128,nasa-fornax-a}.json`, `packages/explorer/src/recipes/presets/presets.constants.ts` (comments only, if a source changes).

D10's method, views, references and metrics (ledger "D10 tuning"), every pick through the store, opacity 1, 1728 × 1000, each round shot next to NASA's image of the field:
- **(a) Carina:** `localContrast` for the dust edges. Start radius 8″, compress 0.3, detail 1.1; `background` stays offset (owner ruling 4), `balance` off.
- **(b) Fornax A:** `localContrast` for the rings (start 25″, 0.6, 1.0); `balance` on if it moves the sky toward 17/14/14 without a cast; `background` surface if E2's rejection holds on the galaxy.
- **(c) Abell 3128:** `balance` on; retune the group gains afterwards (they now sit on a neutral base).
- **(d) Galactic Centre:** chroma. Saturation and vibrance, then the gains, toward C 0.121 / h 38°; `background` stays offset (owner ruling 4); no local contrast unless the side-by-side asks for it.
- **(e) Fallback:** each preset in the σ-less fallback (previews-only): ≤ 5 % saturated, no single-channel blowout (D10's rule). Steps that need float data are idle there and say so.

Spread hues and Fixed hues keep balance off (owner ruling 2).

- [ ] **📸** Log each round's change, reason and metrics (sky RGB, blk%, sat%, Lp50/99/99.9, bg OKLab C/h) against NASA's numbers; write the final numbers into the JSON.
- [ ] seam-check on both fields with the tuned presets → all ≤ 1σ, worst lines logged.
- [ ] Commit.

### Task E6: Close-out

**Model:** sonnet (the scoped Phase E review: opus) · **Gates:** all six

- [ ] `comment-audit` and `deletion-audit` over E0a–E5; `entanglement-radar` over the diff.
- [ ] ADR 0002 (recipe-as-data) dated note: neighbourhood steps run on the composited screen image from a padded base view; balance anchors run through the pixel path. ADR 0001 (overlay) dated note: the display target and output pass; chunks as r16float from manifest v4.
- [ ] Spec "Phase E" brought to the landed values (the f16 gate's σ, the RSS bound, `SKY_NODE_REJECT`, the tuned presets); `/feature-done`.

### File map additions

```
packages/data/src/utils/codec/{encodeF32Chunk,decodeF32Chunk,encodeF16Chunk,decodeF16Chunk,readChunkHeader,writeChunkHeader,codec.constants}.ts   (E0g; F32 pair moved from utils/levels/)
packages/data/src/utils/noise/{robustSky,skyGrid}.ts · @types/levels/{SkyGrid,F16Chunk}.ts · tests/fixtures/levels/abell3128-f213-L5.rxl1
packages/shared/src/@types/recipe/steps/{LocalContrastStep,BalanceStep}.ts
packages/explorer/src/recipes/steps/{localContrast,balance}Step.constants.ts · recipes/recipeRules.constants.ts
packages/explorer/src/@types/{levels/CoaddBackground,mosaic/AnchorLayer,overlay/ContrastFrame,recipe/RecipeRule}.ts · @types/recipe/editor/ (moved)
packages/explorer/src/utils/display/{contrastFrame,anchorLayers}.ts · utils/seams/skySurfaces.ts
packages/explorer/src/utils/recipe/recipeConflicts.ts · utils/recipe/editor/{choiceConflicts,enableConflict, + moved editor helpers}.ts
packages/explorer/src/services/mosaicOverlay/shaders/{output,pixel,contrast,anchor}.wgsl (display.wgsl folded into pixel.wgsl) · gpu/encodeOutput.ts · @types/OutputPasses.ts · utils/packContrast.ts
tools/gpuCheck/page/checks/{accumulate,frame}/ (moved) + {contrastCheck,contrastCheck.constants,surfaceCheck,balanceCheck}.ts
```

### Definition of Done additions

**Deliverables:**
- Manifest v4: `RXH1` f16 chunks and the edges file gzipped at build and served as stored with `Content-Encoding: gzip`; r16float upload of the raw bits; `SkyGrid`; the codec in `utils/codec/`; `robustSky`.
- `skySurfaces`; `BackgroundStep.model`; `LocalContrastStep` and `BalanceStep` in the registry at orders 9 and 8.
- The display target and output pass; the base view (`contrastFrame`, the contrast row); the anchor pass.
- `recipeConflicts`, `choiceConflicts`, `enableConflict`, `RECIPE_RULES`.
- GPU checks `nan-bilinear-f16`, `contrast`, `surface`, `balance`; seam-check modes `contrast`, `surface`, `balance`.
- The four NASA presets retuned.

**Observable behaviours:**
- **The levels cache shrinks about fivefold after the v4 rebuild** (~38 → ~8 GB), and a warm reload shows the same image as before it (seam-check 324/324).
- A chunk response carries `Content-Encoding: gzip` and the browser reads it with no JS decode.
- Fornax A with its preset shows rings and inner dust next to NASA's image.
- Carina's dust edges are crisper at 1:1 with no dark ring around a bright star.
- **Local contrast looks the same panned:** a 100 px pan leaves the overlap within 2/255.
- **Local contrast scales with zoom:** a zoom from fov 0.3° to 0.05° keeps its scale, the effect growing in screen pixels with the sky; zoomed out below 2 screen px it fades away.
- **NGC 2862's F062/F213 sky patches flatten with Background set to Surface:** sky-box spread ≤ 0.2σ, and no moat round the galaxy (unless E2 stopped under ruling 4).
- **Balance gives Abell 3128 and Fornax A a neutral sky:** under noise softening, with the preset gains still showing.
- The editor disables Screen and Lupton under a colour map, and the Luminance and Balance checkboxes, each with its reason.
- seam-check: every field, every mode, Phase E steps on, all lines ≤ 1σ.
- A Phase D recipe loads and looks the same.

**Deferred (do not chase):** the previews-only bluer Carina sky (no stats in the public build; needs production delivery or per-filter preview softness); σ-guided denoise; star reduction; core fill; chroma-noise filtering; a star mask for local contrast; multi-scale detail gains; splits of `utils/color` and the capped test folders (nothing in E lands there); balance in Spread hues and Fixed hues (owner ruling 2, decided from E3's shots).

## File map

```
packages/data/src/
  @types/asdf/{BlockHeader,AsdfTree}.ts                                   (T1, T2)
  @types/levels/{TanWcs,ChunkKey,LevelChunk,LevelImage,Histogram,LevelManifest,CoaddRef}.ts   (T2–T4)
  @types/devServer/{RangeReader,LevelStore,BuildQueue,LevelRoute}.ts      (T5, T6)
  utils/asdf/{parseBlockIndex,parseBlockHeader,decodeLz4Block,decodeLz4Chunks,parseAsdfTree,asdf.constants}.ts
  utils/levels/{cutEdges,binLevel,finiteBlockMean,chunkLevel,levelChunkSides,levelHistogram,mergeHistograms,histogramPercentile,levels.constants}.ts
  utils/codec/{encodeF32Chunk,decodeF32Chunk,encodeF16Chunk,decodeF16Chunk,readChunkHeader,writeChunkHeader,codec.constants}.ts   (T2, E0g)
  utils/source/{cropCore,saturatedPixels,source.constants}.ts           (T3, T21b: the 5000² source before the pyramid)
  utils/geometry/{tanPixelToSky,pixelScaleDeg}.ts
  devServer/levels/{buildCoaddLevels,levelStore,httpRangeReader,buildQueue,levelRoutes,levelsPlugin,levels.constants}.ts
  devServer/recipes/{recipesPlugin,recipeFileStore,recipes.constants}.ts
packages/shared/src/@types/{filters/FilterId,recipe/*}.ts                 (T4, T7)
packages/explorer/src/
  @types/recipe/{StepDef,FieldSpec,RecipeIssue,PrepRow,RecipeFiles,DiskStatus}.ts
  @types/overlay/{OverlayView,OverlayScene,SceneCell,SceneCoadd,SkyMesh,OverlayHost,MosaicOverlay,GreyImage,LayerParams,GpuStatus}.ts
  @types/overlay/GpuContext.ts · @types/levels/{NeighbourPair,PairOffset,LevelSource,StreamRun}.ts (folder split: Task 13 rulings)
  @types/mosaic/{MosaicDisplay (grown),PlannedTile,MosaicLayer (colour dropped)}.ts; {CoaddRef,WcsHeader,MosaicTile,RgbaImage,MosaicRun,DecodedLayer}.ts deleted
  @types/store/{MosaicState (grown),RecipeState,SagaContext (grown)}.ts; FetchState → @types/skycells/
  recipes/{recipes.constants.ts, steps/*Step.constants.ts, presets/*.json, presets/presets.constants.ts}
  utils/recipe/{parseRecipe,mosaicDisplay,stepsEqual,bakeColours,newestById}.ts
  utils/color/{linearise,balanceWeights,layerColours}.ts · utils/seams/{neighbourPairs,pairOffset,solveOffsets}.ts
  utils/mosaic/{toScene,previewGrey,previewValue,noDataMask}.ts; skycellWcs, composeLayers deleted · utils/sky/viewRadiusOf.ts
  services/gpu/initGpu.ts · services/levelSource/ · services/recipeFiles/
  services/mosaicOverlay/{createMosaicOverlay.ts, mosaicOverlay.constants.ts, gpu/, shaders/, utils/{drawableLevel,chunkMesh,previewMesh,viewBasis,packDisplay,packView,chunkId}.ts}
  services/previewCache/{previewCache.ts, utils/previewUrl{,.constants}.ts}; services/buildTile/ deleted
  services/skyAdapter/aladin/overlayHost.ts; layers/mosaicLayer* deleted
  store/recipe/{recipeSlice,actions,recipe.constants,selectors,recipePersistenceSaga}.ts + recipePersistenceSaga/
  store/mosaic/{measureSaga.ts, measureSaga/, mosaicSaga/{streamLevelsSaga,showPreviewsSaga}.ts, mosaicSaga/utils/{wantedChunks,touchResident,nextRequests}.ts}
  store/@global/selectors/{selectMosaicDisplay,selectLayerColours}.ts
  components/AreaPanel/{RecipeRow,ExposureControls}/ · components/recipe/{StepField,StepEditor,StepRow,FilterNumbers,FilterColours}/ · containers/StepEditorContainer.tsx
tools/gpuCheck/{gpuCheck.ts,gpuCheck.constants.ts,README.md,page/{nanBilinearCheck,resolveCheck,projectionCheck}.ts} · tools/seamCheck/ (T21)
.gitignore: .data-cache/, packages/data/recipes/saved/
```

## Definition of Done

**Deliverables:**

- Pure decoder and pyramid in `packages/data/src/utils/asdf/`, `utils/source/`, `utils/levels/` and `utils/codec/` (`encodeF32Chunk`, `decodeF32Chunk`, `encodeF16Chunk`, `decodeF16Chunk`; `parseBlockIndex`, `parseBlockHeader`, `decodeLz4Chunks`, `parseAsdfTree`, `cropCore`, `saturatedPixels`, `cutEdges`, `binLevel`, `chunkLevel`, `levelHistogram`, `mergeHistograms`, `histogramPercentile`).
- Dev plugins `levelsPlugin` (`/levels`, 202 + `Retry-After`, disk cache, `cache:clear`) and `recipesPlugin` (`/recipes`), both `apply: 'serve'`, wired in `vite.config.ts`.
- Recipe format in `packages/shared/src/@types/recipe/`; `STEP_REGISTRY`, `PREP_ROWS`, `parseRecipe`; presets Spread hues (default), Fixed hues, NASA Carina, MAST-like as tracked JSON.
- `services/gpu`, `services/mosaicOverlay`, `services/levelSource`, `services/recipeFiles`; `SagaContext` holds `mosaicOverlay`, `levelSource`, `recipeFiles`.
- `recipe` slice; `mosaic` slice with `stats`, `pooled`, `offsets`, `gpu`; `selectMosaicDisplay` in `store/@global/selectors/`; `streamLevelsSaga`, `measureSaga`, `recipePersistenceSaga`.
- Recipe row, exposure controls and step editor in the area panel.
- `npm run gpu-check` with the NaN-bilinear (an +Infinity tap draws the stretch's white), highlight and projection checks; `npm run seam-check` (56/56).
- Deleted: the Aladin PNG mosaic path, `buildTile`, `skycellWcs`, `composeLayers`, `OpacitySlider`, `opacityChanged` and the types listed in Task 20.
- ADRs for the overlay and recipe-as-data.

**Observable behaviours (manual smoke):**

- Select NGC 2862: MAST previews appear at once in the mix's colours, then one seamless colour float image streams coarse to fine; zooming to fov 0.05° fetches only on-screen level-0 chunks.
- Reload with a warm cache: the image is back in seconds (no S3 reads logged by the dev server).
- Background on vs off across the 156p09 x34/x35 pair: the edge step disappears.
- Dragging Black, White, Softness or Opacity changes the image within a frame and the network log shows no request; a colour pick in the chart's dropdown recolours without a refetch; adding a filter restarts the plan.
- Switching to Fixed hues, NASA Carina and MAST-like recolours instantly; MAST-like shows afmhot without MAST's seams.
- The chart's dropdown shows the effective colour (the recipe's under Fixed hues).
- Save as… creates a saved recipe; reload keeps it; with the dev server stopped, saving says "Saved in this browser only, dev server unreachable"; Delete shows "Deleted · Undo" and Undo brings it back.
- 17–64 skycells: previews only with the 16-skycell line; over 64: capped as today.
- Without WebGPU: the notice replaces the controls; after a device loss: "Colour previews stopped · Reload page".
- A production build shows previews only with the dev-server line.

**Deferred (do not chase):**

- Editable prep (crop, a prep hash, rebuilds); reordering steps; a shader generated from the recipe.
- Production tile delivery, the browser worker + OPFS cache, cache eviction. (Float16 on the wire lands for the dev levels in Phase E, E0g.)
- Seam matching across projection regions or visits beyond neighbour pairs; feathering.
- Recipes in the URL; touch-specific editor gestures; a WebGPU-less fallback.
- Freezing stats once visible cells are in (spec Risk, only if it looks bad).
