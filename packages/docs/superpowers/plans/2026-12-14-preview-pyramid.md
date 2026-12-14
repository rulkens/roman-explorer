# Preview pyramid for curated regions Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: `superpowers:subagent-driven-development`, under [`sdd-execution.md`](../conventions/sdd-execution.md) (decided; no other method). Steps use checkbox syntax. Written per [`plan-style.md`](../conventions/plan-style.md): contract code yes, implementation code no.

**Goal:** a selection of more than 16 skycells inside a hand-curated region draws L3–L5 of our own float pyramid, through the same recipe and GPU path as full resolution. Outside the regions, a skycell with no preview behind it is striped. The MAST quick-look path is gone.

**Architecture:** one level store, now able to hold partial pyramids (a manifest, the edges and L3–L5). `npm run build-previews` fills it for the coadds `regions.json` covers. The seed then records `coadd.has_preview` from what the store holds: a fact, not a plan. Both full resolution and previews read one visit pick per skycell × filter, which `groupSkycells` makes at seed time by the region's rule. On the client, `planMosaic` carries `finestLevel` (0, or 3 above 16 skycells), `targetLevel` clamps to it, and above 16 the plan's tiles keep only the previewed pairs. It lists the other skycells in `striped`, which a new Aladin stripe layer hatches. A request for a level a partial pyramid lacks starts the ordinary full build, so a small selection still reaches full resolution.

**Tech stack:** present only (TS, React, Redux Toolkit, redux-saga, vitest, Aladin Lite 3.9.5, wrangler D1 local). No new dependencies. No DOM test environment: pure helpers, sagas, the dev-server harness and the API helpers get tests; the stripe layer is checked in the browser (Task 13).

**Spec:** [`../specs/2026-12-14-preview-pyramid-design.md`](../specs/2026-12-14-preview-pyramid-design.md). Its "Ground preparation" section lists Tasks 1–4, each its own commit, before the feature.

## Global constraints

- **Starts after `feat/build-progress` lands on `main`** (it is not in `7fa867d`). That branch rewrites `levelsPlugin.ts` (build board, progress route), `buildCoaddLevels.ts` (a `report: BuildReporter` argument), `levelSource.ts` (the settled wait) and `showPlanSaga.ts` (forks `followBuildsSaga`, reads `streamsFloats`). Tasks 1, 2, 9 and 10 are written against its shape. The `file:line` citations below are as of `5b37bde`; after the rebase, find them by symbol.
- **One shared cache.** `.data-cache/levels` under the main checkout serves every worktree. Once Task 4 bumps `LEVEL_MANIFEST_VERSION`, a dev server still on version 4 in another worktree treats every migrated folder as absent and rebuilds it from MAST. Run the Task 4 migration only when no other dev server is up.
- `type` aliases, never `interface`. No barrels. One symbol per file in `utils/` and `@types/`. Constants in `<thing>.constants.ts`. Comments per [`comments.md`](../conventions/comments.md): every new exported type gets its multi-line doc comment. Store layout per `tests/conventions/`. Folder limit is 12 entries: `packages/data/src/devServer/levels/` is full after build-progress, so put nothing new there.
- Tests per [`testing.md`](../conventions/testing.md): hand-computed expectations, no restated constants, no mirrors. Data tests go in `packages/data/tests/<area>/`, explorer tests in `packages/explorer/tests/<area>/`, API tests in `packages/api/tests/api/`. Run one file with `npx vitest run <path>`.
- **Every task's last step:** `npm run typecheck`, the targeted tests and `npx prettier --check .` are clean, then commit.
- Read [`ui-ux.md`](../conventions/ui-ux.md) before Task 12. Browser checks run headless with GPU Chromium (`tools/shot/launchGpuChromium.ts`, `npm run shot`) and log the WebGL renderer. Leave the dev server running.
- **Between Task 2 and Task 11**, a selection of 17–64 skycells asks for every coadd's manifest, so cold coadds build in full. Do not browser-check big selections in that window.

## File map

```
packages/data/
  regions.json                                                          (new)
  package.json                                                          (modify: build-previews script)
  src/buildIndex.ts, buildIndex.constants.ts                            (modify)
  src/buildPreviews.ts, src/readInventory.ts                            (new)
  src/rebinEdgesCache.ts                                                (new in Task 4, deleted in Task 4)
  src/skycells.constants.ts                                             (modify: VISIT_RULES)
  src/@types/skycells/{Region,VisitRule,VisitRuleName}.ts               (new)
  src/@types/skycells/{InventoryRow,SkycellFilter}.ts                   (modify)
  src/@types/devServer/LevelStore.ts, src/@types/levels/LevelManifest.ts (modify)
  src/utils/skycells/{longestExposure,latestVisit,parseRegions,regionOf}.ts (new)
  src/utils/skycells/groupSkycells.ts, src/utils/seedSql/seedSql.ts     (modify)
  src/utils/levels/levels.constants.ts                                  (modify: EDGE_BIN, version, PREVIEW_FINEST_LEVEL)
  src/utils/levels/rebinEdges.ts                                        (new in Task 4, deleted in Task 4)
  src/devServer/levels/{levelStore,levelsPlugin,progressRoute}.ts       (modify)
packages/api/
  migrations/0002_coadd_has_preview.sql                                 (new)
  src/@types/CoaddRow.ts, src/utils/{skycellQueries,rowsToSkycells}.ts  (modify)
packages/explorer/src/
  @types/mosaic/MosaicPlan.ts, @types/sky/{SkyAdapter,aladin-lite.d}.ts (modify)
  @types/layers/StripeLayer.ts                                          (new)
  @types/overlay/{MosaicOverlay,GreyImage}.ts, services/previewCache/** (modify / delete)
  services/mosaicOverlay/**                                             (modify: preview path out)
  services/skyAdapter/createSkyAdapter.ts                               (modify)
  services/skyAdapter/layers/skycell/{stripeLayer,stripeLayer.constants}.ts (new)
  services/levelSource/levelSource.ts                                   (modify)
  store/mosaic/mosaicSaga/{showPlanSaga,streamLevelsSaga}.ts            (modify)
  store/mosaic/mosaicSaga/showPreviewsSaga.ts                           (delete)
  store/mosaic/mosaicSaga/utils/{wantedChunks,wantedFrameChunks}.ts     (modify)
  utils/levels/targetLevel.ts                                           (modify)
  utils/mosaic/{planMosaic,mosaicSignature,areaCoadds,mosaic.constants}.ts (modify)
  utils/mosaic/{streamsFloats,previewGrey,noDataMask,previewValue}.ts   (delete)
```

---

## Ground preparation (own commits, first)

### Task 1: Delete the MAST quick-look path · review: yes

**Files:** delete `services/previewCache/` (with `utils/previewUrl.ts`, `previewUrl.constants.ts`), `store/mosaic/mosaicSaga/showPreviewsSaga.ts`, `utils/mosaic/{previewGrey,noDataMask,previewValue}.ts`, `@types/overlay/GreyImage.ts`, `services/mosaicOverlay/utils/{previewLevels,previewMesh,previewId}.ts`, and the tests `tests/mosaic/{previewGrey,noDataMask,previewValue}.test.ts`, `tests/overlay/{previewLevels,previewMesh}.test.ts`, `tests/services/{previewCache,previewUrl}.test.ts`. Modify `@types/overlay/MosaicOverlay.ts`, `services/mosaicOverlay/{createMosaicOverlay.ts,mosaicOverlay.constants.ts}`, `gpu/{textures,sceneMeshes,frameLoop}.ts`, `@types/{DrawSource,OverlayDraw,OverlayTexture,GpuMesh}.ts`, `utils/{planDraws,drawableLevel,packDisplay}.ts`, `shaders/{accumulate.wgsl,overlayShaders.constants.ts}`, `store/mosaic/mosaicSaga/{showPlanSaga,streamLevelsSaga}.ts`, `store/mosaic/mosaicSaga.constants.ts`, `utils/mosaic/mosaic.constants.ts`, `components/AreaPanel/MosaicStatus/MosaicStatus.constants.ts`, `tests/overlay/planDraws.test.ts`, `tests/sagas/mosaicSaga.test.ts` (all under `packages/explorer/`).

**Find them with** `rg -ln "previewUrl|previewCache|showPreviewsSaga|uploadPreview|previewMesh|isPreview|PREVIEW_|previewId|previewSky|GreyImage|noDataMask|previewValue" packages/explorer/src packages/explorer/tests`. Nothing outside these names may refer to a preview afterwards. `LOST_TEXT` ("Colour previews stopped") means the colour mosaic, so it stays.

**After:**
- `MosaicOverlay` loses `uploadPreview` (`MosaicOverlay.ts:17`).
- `DrawSource.chunk` is non-null.
- `planDraws` drops the preview fallback (`planDraws.ts:43-44`).
- `drawableLevel` returning null draws nothing, and its doc says so (`drawableLevel.ts:3`).
- `showPlanSaga` stops calling `showPreviewsSaga` (`showPlanSaga.ts:47`), and its doc loses the preview sentences.
- `streamLevelsSaga` starts its run at `done 0, failed 0, total 0` and no longer reads the previews' counts (`streamLevelsSaga.ts:143-152`). Before, `showPreviewsSaga`'s first `mosaicProgress` was what reset the counts.
- `loadingText` drops ` · previews shown` (`MosaicStatus.constants.ts:3-4`).
- `mosaic.constants.ts` keeps only `MAX_MOSAIC_SKYCELLS` and `MAX_FLOAT_SKYCELLS`. `mosaicOverlay.constants.ts` loses `PREVIEW_CORE_INSET`, `PREVIEW_LOW_PERCENT`, `PREVIEW_HIGH_PERCENT` and `PREVIEW_SPREAD` (`:16-29`).

**The layer record:** the `preview` word at byte 28 becomes unused padding. Neither `packDisplay` nor the WGSL struct shifts any offset: the layout table in `overlayShaders.constants.ts` names it padding, and the `isPreview` select in `accumulate.wgsl:31-34` becomes the chunk gutter only.

- [ ] In `planDraws.test.ts`, the preview-fallback case becomes `planDraws draws nothing for a layer whose visible chunks are not all resident`.
- [ ] In `mosaicSaga.test.ts`, delete `previews fetch and decode at most PREVIEW_CONCURRENCY at a time…`. The 16/17 case loses its preview assertions; Task 2 rewrites it.
- [ ] No other new test: this task is deletion.
- [ ] In the browser, a selection of 16 or fewer skycells still draws floats; 17–64 draws nothing (expected until Task 11).
- [ ] Verify (typecheck, tests, `npx prettier --check .`). Commit.

### Task 2: The plan carries `finestLevel` · review: yes

**Files:** `packages/explorer/src/@types/mosaic/MosaicPlan.ts`, `utils/mosaic/{planMosaic,mosaicSignature,areaCoadds,mosaic.constants}.ts`, `utils/levels/targetLevel.ts`, `store/mosaic/mosaicSaga/{showPlanSaga,streamLevelsSaga}.ts`, `store/mosaic/mosaicSaga/utils/{wantedChunks,wantedFrameChunks}.ts` (modify). Delete `utils/mosaic/streamsFloats.ts`. Modify `packages/data/src/utils/levels/levels.constants.ts` and the tests `tests/mosaic/planMosaic.test.ts`, `tests/levels/wantedChunks.test.ts` and `tests/sagas/{mosaicSaga,streamLevelsSaga}.test.ts`. Create `tests/levels/targetLevel.test.ts`.

**Contract:**
```ts
// packages/data/src/utils/levels/levels.constants.ts
/** The finest level a selection above MAX_FLOAT_SKYCELLS draws, and the coarsest a preview build drops: L3–L5 are the preview. */
export const PREVIEW_FINEST_LEVEL = 3;

export type MosaicPlan =
    | { status: 'capped'; count: number }
    | { status: 'ok'; finestLevel: number; tiles: PlannedTile[] };
export function targetLevel(manifest: LevelManifest, view: OverlayView, finestLevel: number): number;
export function wantedChunks(scene: OverlayScene, view: OverlayView, finestLevel: number): ChunkKey[];
export function wantedFrameChunks(scene, view, contrast, finestLevel: number): ChunkKey[];
export function* streamLevelsSaga(initial: OverlayScene, resident: ResidentChunks, known: KnownManifests, finestLevel: number);
export function areaCoadds(skycells: Skycell[]): Set<string>; // the plan argument goes
```

**Behaviour:**
- `planMosaic` sets `finestLevel = tiles.length > MAX_FLOAT_SKYCELLS ? PREVIEW_FINEST_LEVEL : 0`. It counts tiles, as `streamsFloats` did, not raw skycells.
- `targetLevel` clamps to `[finestLevel, levels - 1]` (`targetLevel.ts:13`).
- `mosaicSignature` includes `finestLevel`.
- `showPlanSaga` streams every 'ok' plan with tiles: `streamsFloats` goes from it (`showPlanSaga.ts:49`, and build-progress's `floats` local) and from `areaCoadds.ts:11`.
- The `MAX_FLOAT_SKYCELLS` comment says "above this, the plan draws from `PREVIEW_FINEST_LEVEL`".
- `drawableLevel` needs no change: levels finer than `finestLevel` are never resident, so it settles on L3.

- [ ] Test `targetLevel stops at the plan's finest level` (hand case: a view whose screen pixel equals the manifest's pixel → 0 with `finestLevel` 0 and 3 with `finestLevel` 3).
- [ ] Test `targetLevel leaves a coarser level alone` (a view that wants L4 with `finestLevel` 3 → 4).
- [ ] Test `planMosaic draws 16 tiles from level 0 and 17 from level 3`. It is a classifier: `>` against `>=` reclassifies 16.
- [ ] Rewrite the mosaicSaga case as `16 skycells stream from level 0, 17 from level 3; 257 cap` (the cap value lands in Task 11; until then the case uses the constant). It asserts the finest chunk level requested.
- [ ] Verify (typecheck, tests, `npx prettier --check .`). Commit.

### Task 3: The visit pick becomes the `VISIT_RULES` registry · review: yes

**Files:** `packages/data/src/@types/skycells/{VisitRule,VisitRuleName}.ts` (create), `src/@types/skycells/InventoryRow.ts` (modify), `src/utils/skycells/{longestExposure,latestVisit}.ts` (create), `src/skycells.constants.ts` (modify), `src/utils/skycells/groupSkycells.ts` (modify), `tests/skycells/{groupSkycells,visitRules}.test.ts` (modify / create)

**Contract:**
```ts
export type InventoryRow = { /* …as today… */ exposure_start_time: string }; // ISO UTC, no zone; 19 or 27 chars
export type VisitRuleName = 'longestExposure' | 'latest';
/** Whether row `a` should replace `b` as the skycell × filter's coadd. */
export type VisitRule = (a: InventoryRow, b: InventoryRow) => boolean;
export const VISIT_RULES: Record<VisitRuleName, VisitRule> = { longestExposure, latest: latestVisit };
```

**Rules:**
- `longestExposure` is today's `beats` (`groupSkycells.ts:10-16`), moved and typed on rows: longer `exposure_time`, then higher `program`, then higher `fileSetName`.
- `latestVisit`: the later `exposure_start_time` wins, compared as strings. The crawl writes `2026-11-09T11:58:00.5170000` (115,646 rows) or `2026-11-09T11:58:00` (174 rows). Both layouts sort correctly as strings, and `Date.parse` of the 7-digit form is not reliable. Equal strings fall through to `longestExposure`.
- `groupSkycells` keeps the best row per skycell × filter under `VISIT_RULES.longestExposure` and builds each `SkycellFilter` from the winner. Its output is unchanged.

- [ ] Test `latestVisit takes the later start whatever its precision` (`2026-11-10T02:00:00` beats `2026-11-09T11:58:00.5170000`; the reverse is false).
- [ ] Test `latestVisit breaks a tied start by the longest exposure, then program`. None tie in the LMC today; a tie must still pick deterministically.
- [ ] Existing `groupSkycells` tests pass with `exposure_start_time` added to the row fixture.
- [ ] Verify (typecheck, tests, `npx prettier --check .`). Commit.

### Task 4: Coarser edges, re-binned locally · review: yes

**Files:** `packages/data/src/utils/levels/levels.constants.ts` (`EDGE_BIN` 8 → 40 at `:11`, `LEVEL_MANIFEST_VERSION` 4 → 5 at `:8`), `src/@types/levels/LevelManifest.ts` (`version: 5` at `:16`; drop the "early v4" line), `src/utils/levels/rebinEdges.ts` (create), `src/rebinEdgesCache.ts` (create), `tests/levels/rebinEdges.test.ts` (create). The second commit deletes those three new files.

**Contract:** `rebinEdges(edges: LevelImage, factor: number): LevelImage`. It block-means the stacked strips `factor`× with `finiteBlockMean`, so NaN is skipped, an all-NaN block is NaN and any +Infinity gives +Infinity. It throws unless `width` and each side's rows (`height / EDGE_SIDES.length`) divide by `factor`. A 40-block's value is the unweighted mean of its finite 8-block means: exact where no pixel is NaN, and an approximation at data borders, where the 8-bin counts were never stored. The client only takes a median of differences (`pairOffset.ts:11`), so the error stays far under a seam step.

**The edges file:** 5000 / 8 = 625 wide × 4 × 25 rows today; 125 wide × 4 × 5 rows after. 25 rows per side divide by 5, so no block straddles two sides. `pairOffset` reads any size.

**Migration (`rebinEdgesCache.ts`, run once):**
1. For each folder in the cache root (`levelsCacheRoot` of `git rev-parse --git-common-dir`, as `clearLevelsCache.ts` finds it), read `manifest.json` raw. `readManifest` would call it absent.
2. Only when `version === 4 && edgeBin === 8`:
   - gunzip `edges.f32.gz`, `decodeF32Chunk`, `rebinEdges(…, EDGE_BIN / 8)`, `encodeF32Chunk({ …, gutter: 0 })`, gzip;
   - write the edges to a temp file and rename it;
   - then write the manifest with `version: LEVEL_MANIFEST_VERSION, edgeBin: EDGE_BIN` the same way.
   The manifest goes last, so a crash leaves a v4 manifest, which simply rebuilds.
3. Log migrated / skipped / failed counts. Run it again and it finds nothing to do.

- [ ] Test `rebinEdges block-means 5×5, skipping NaN` (hand-filled 10 × 20 strips: a plain block, one with NaNs, an all-NaN block → NaN, one holding +Infinity → +Infinity).
- [ ] Test `rebinEdges of the 8-binned strips equals cutting at 40 when no pixel is NaN`. It is an independent property, not a mirror: `cutEdges(full, 40, 10)` against `rebinEdges(cutEdges(full, 40, 2), 5)` on a 200 × 200 ramp, within 1e-5.
- [ ] Test `rebinEdges throws when a side's rows do not divide`.
- [ ] Verify (typecheck, tests, `npx prettier --check .`). Commit.
- [ ] With no other dev server up, run `npx tsx packages/data/src/rebinEdgesCache.ts`. Note the counts (446 expected). Spot-check: an `edges.f32.gz` is about 10 KB, and a cached area's seams look as before in the browser.
- [ ] Second commit, "retire the edges re-bin migration (run on <date>, N coadds)": delete `rebinEdgesCache.ts`, `rebinEdges.ts` and its test. Verify (typecheck, tests, `npx prettier --check .`).

---

## Feature

### Task 5: The region list · review: yes

**Files:** `packages/data/regions.json` (create), `src/@types/skycells/Region.ts` (create), `src/utils/skycells/{parseRegions,regionOf}.ts` (create), `src/buildIndex.constants.ts` (modify: `REGIONS = new URL('../regions.json', import.meta.url)`), `tests/skycells/{parseRegions,regionOf}.test.ts` (create)

**Contract:**
```ts
/**
 * A hand-curated sky region whose coadds get preview levels.
 * `centre` is [ra, dec] degrees (ICRS); a skycell is inside when its centre is within `radiusDeg`.
 * `visit` picks each skycell × filter's coadd; absent means the longest exposure.
 */
export type Region = { name: string; centre: Vec2; radiusDeg: number; visit?: VisitRuleName };
export function parseRegions(json: unknown): Region[];               // throws naming the bad entry
export function regionOf(corners: Vec2[], regions: Region[]): Region | null; // first in file order
```

**`regions.json`, in this order, every `radiusDeg` 0.6:**

| name | centre | visit |
| --- | --- | --- |
| Carina (NGC 3324) | [159.3, -58.6] | |
| Galactic Centre | [266.4, -29.0] | |
| LMC | [80.9, -69.75] | `latest` |
| Abell 3128 | [52.47, -52.6] | |
| Fornax A | [50.67, -37.2] | |
| Orion | [83.82, -5.39] | |

**Rules:** the skycell centre is `sphericalCap(corners).centre`, and inside means angular distance ≤ `radiusDeg`. Where regions overlap, the first in file order wins. `parseRegions` rejects a missing or non-finite field, a non-positive radius, a duplicate name and an unknown `visit`. A typo such as `"lastest"` would otherwise fall back to the longest exposure without a word.

- [ ] Test `regionOf finds a skycell whose centre is inside and not one whose corner alone is` (hand-built 0.08° square cells beside a 0.6° region).
- [ ] Test `regionOf gives the first of two overlapping regions`.
- [ ] Test `regionOf works across RA 0/360` (a region at RA 359.9, a cell at RA 0.1).
- [ ] Test `parseRegions rejects an unknown visit rule`.
- [ ] Verify (typecheck, tests, `npx prettier --check .`). Commit.

### Task 6: The seed reads regions for visit rules · review: yes

**Files:** `packages/data/src/utils/skycells/groupSkycells.ts`, `src/buildIndex.ts`, `src/readInventory.ts` (create: the reading loop of `buildIndex.ts:13-25`, returning `{ rows, skipped }`), `tests/skycells/groupSkycells.test.ts` (modify)

**Contract:** `groupSkycells(rows: InventoryRow[], regions: Region[]): GroupedSkycells`. Each skycell's rule is `VISIT_RULES[regionOf(corners, regions)?.visit ?? 'longestExposure']`, settled when the cell is first made. `buildIndex.ts` reads `REGIONS` through `parseRegions`.

- [ ] Test `groupSkycells takes the latest visit inside a latest region and the longest exposure outside it` (two cells, each with two rows: an older long visit and a newer short one).
- [ ] Existing tests pass with `regions` `[]`.
- [ ] Verify (typecheck, tests, `npx prettier --check .`). Commit.

### Task 7: The store holds partial pyramids · review: yes

**Files:** `packages/data/src/@types/devServer/LevelStore.ts`, `src/devServer/levels/levelStore.ts` (modify), `tests/devServer/levelStore.test.ts` (modify)

**Contract:**
```ts
export type LevelStore = {
    readManifest(fileSetName: string): Promise<LevelManifest | null>;
    readChunk(key: ChunkKey): Promise<Uint8Array>;
    readEdges(fileSetName: string): Promise<Uint8Array>;
    /** A current manifest, and its `L<level>` folder exists. */
    hasLevel(fileSetName: string, level: number): Promise<boolean>;
    /** Every coadd whose current set holds `level`: folders matching FILE_SET_PATTERN, so temp and retired ones never count. */
    coaddsWithLevel(level: number): Promise<Set<string>>;
    write(manifest: LevelManifest, chunks: LevelChunk[], edges: LevelImage): Promise<void>;
};
```

**Behaviour:** the store doesn't guess wanted levels from a "kind" flag; it only answers whether a level exists. The write guard (`levelStore.ts:88`) keeps the folder already there only when it holds this write's finest chunk level. Without that change, a partial set would block every full build. So a full write replaces a partial set, while a preview write over a full set keeps the full one. The type's doc (`LevelStore.ts:6-14`) drops "a manifest means every chunk exists" and states the new guard.

- [ ] Test `a full write replaces a partial set; a partial write keeps a full one`.
- [ ] Test `coaddsWithLevel lists partial and full sets, not a temp folder nor a stale-version set`. This is what keeps a failed preview build striped (Review Focus 2).
- [ ] Verify (typecheck, tests, `npx prettier --check .`). Commit.

### Task 8: `coadd.has_preview` · review: yes

**Files:** `packages/api/migrations/0002_coadd_has_preview.sql` (create), `packages/data/src/@types/skycells/SkycellFilter.ts`, `src/utils/skycells/groupSkycells.ts`, `src/utils/seedSql/seedSql.ts`, `src/buildIndex.ts`, `packages/api/src/@types/CoaddRow.ts`, `packages/api/src/utils/{skycellQueries,rowsToSkycells}.ts` (modify). Tests: `packages/data/tests/skycells/{seedSql,groupSkycells}.test.ts`, `packages/api/tests/api/rowsToSkycells.test.ts` (modify). Also every `SkycellFilter` literal the compiler flags in explorer tests.

**Contract:**

| Item | Value |
| --- | --- |
| Migration | `ALTER TABLE coadd ADD COLUMN has_preview INTEGER NOT NULL DEFAULT 0;` (beside `0001_skycells.sql:6-7`) |
| `SkycellFilter` | gains `hasPreview: boolean`: its L3 sat in the level store at seed time |
| `groupSkycells` | `groupSkycells(rows, regions, previewed: ReadonlySet<string>)`; `hasPreview = previewed.has(fileSetName)` |
| Seed | `buildIndex.ts` opens the store at the git cache root and passes `await store.coaddsWithLevel(PREVIEW_FINEST_LEVEL)` |
| `seedSql` | coadd columns `skycell, filter, file_set_name, program, exposure_time, has_preview`, values 1 / 0 (`seedSql.ts:33,44`); its header names both migrations |
| Worker | `skycellQueries` coadds select adds `has_preview` (`skycellQueries.ts:28`); `CoaddRow.has_preview: number` |
| `rowsToSkycells` | `hasPreview: c.has_preview === 1` (`rowsToSkycells.ts:22-27`) |

- [ ] Test `seedSql writes has_preview 1 for a previewed coadd and 0 otherwise`. This is the on-disk contract with the migration.
- [ ] Test `groupSkycells marks only the picked coadd previewed`. The previewed set holds the losing visit, so the winner reads `false`: a preview of another visit is not this pair's preview.
- [ ] The `rowsToSkycells` case gains one row with `has_preview` 1 and one with 0.
- [ ] `npm run migrate`, `npm run build-index`, `npm run seed` run clean against local D1.
- [ ] Verify (typecheck, tests, `npx prettier --check .`). Commit.

### Task 9: `build-previews` · review: yes

**Files:** `packages/data/src/buildPreviews.ts` (create), `packages/data/package.json` (modify: `"build-previews": "tsx src/buildPreviews.ts"`)

**Behaviour:**
1. Read the inventory (`readInventory`) and the regions (`parseRegions(REGIONS)`).
2. Open the store at the git cache root, and take `previewed = coaddsWithLevel(PREVIEW_FINEST_LEVEL)`.
3. `groupSkycells(rows, regions, previewed)`. This is the same call the seed makes, so both agree on the visit without reading D1.
4. Build every filter of every skycell with `regionOf` non-null and `!hasPreview`. Positional arguments name regions to build (`-- "Fornax A"`); none means all. An unknown name exits 1 and lists the names.
5. Run each through `buildCoaddLevels`, `BUILD_LIMIT` at a time (`createLimiter`). The reporter logs nothing.
6. The store argument wraps the real one: its `write` passes only chunks with `level >= PREVIEW_FINEST_LEVEL`. L0–L2 stay in memory only: the build holds them anyway, and nothing is written only to be deleted.
7. The histogram is still taken at `HISTOGRAM_LEVEL` 2 inside the build, so a preview-only manifest equals a full one's.
8. A failed coadd is logged with its reason, and the run goes on: it stays striped. At the end, print built / failed / already there.

**Order of operations** (put it in the file header): `build-previews`, then `build-index`, then `npm run seed`. The seed records only what is on disk.

- [ ] No unit test: orchestration over tested parts.
- [ ] Run it for "Fornax A". Each built folder holds `manifest.json`, `edges.f32.gz` and `L3`–`L5` only. A second run builds nothing.
- [ ] Verify (typecheck, tests, `npx prettier --check .`). Commit.

### Task 10: An absent level is a cold build · review: yes

**Files:** `packages/data/src/devServer/levels/levelsPlugin.ts`, `progressRoute.ts` (modify), `packages/explorer/src/services/levelSource/levelSource.ts`, `packages/explorer/src/@types/levels/LevelSource.ts` (modify). Tests: `packages/data/tests/devServer/{levelsPlugin,progressRoute}.test.ts`, `packages/explorer/tests/services/levelSource.test.ts` (modify)

**Behaviour:**
- **Chunk route** (`levelsPlugin.ts:127-132`): with a current manifest and `!hasLevel(fileSetName, key.level)`, answer as a cold manifest does: a failure the board holds is answered 500 once, otherwise `queued`, `queue.ensure`, and 202 with `Retry-After`. One local function serves both routes, so the failure-once rule has one home.
- **`build()`** (`levelsPlugin.ts:99-100`): returns the cached manifest only when `hasLevel(fileSetName, 0)`. A partial set builds in full.
- **Manifest route** (`levelsPlugin.ts:116-127`): unchanged. A partial manifest answers 200, so a big selection never starts a build.
- **Progress snapshot:** a board entry that is `queued` or `running` wins over a manifest on disk. A partial set filling in shows its rings, not "done".
- **Client:** `levelSource.chunk` polls a 202 exactly as `manifest` does (`levelSource.ts:46-63`): one internal `fetchBuilt(path, fileSetName, signal)` with the backoff and the settled wake-up, used by both. Today a 202 is `ok`, so `chunk` would decode an empty body. `LevelSource`'s doc says both wait out a build.

- [ ] Test `a chunk of a level a partial pyramid lacks answers 202, then 200 once the whole pyramid is built`. Seed the temp cache with an L3–L5 write of the synthetic coadd. This is Review Focus 4.
- [ ] Test `a chunk a partial pyramid holds is served at once, with no read`.
- [ ] Test `progress says running for a partial pyramid whose full build is under way`.
- [ ] Test `chunk waits out a 202 and decodes the chunk that follows` (fake fetcher: 202, then 200 with an `encodeF16Chunk` body).
- [ ] Verify (typecheck, tests, `npx prettier --check .`). Commit.

### Task 11: The plan keeps previewed pairs and lists the rest · review: yes

**Files:** `packages/explorer/src/@types/mosaic/MosaicPlan.ts`, `utils/mosaic/{planMosaic,mosaicSignature}.ts` (modify), `tests/mosaic/{planMosaic,mosaicSignature}.test.ts` (modify)

**Contract:**
```ts
export type MosaicPlan =
    | { status: 'capped'; count: number }
    | { status: 'ok'; finestLevel: number; tiles: PlannedTile[]; striped: Skycell[] };
```

**Rules:**
- The candidate tiles are as today: skycells with at least one mix filter.
- At `MAX_FLOAT_SKYCELLS` candidates or fewer, nothing changes (`finestLevel` 0, `striped` empty).
- Above it, `finestLevel` is `PREVIEW_FINEST_LEVEL`, and each tile keeps only layers whose entry has `hasPreview`. A tile left with no layers goes into `striped` as its `Skycell`.
- A skycell with some mix filters previewed draws what it has, as a skycell missing a filter does today.
- A skycell with none of the mix filters gets neither a tile nor a stripe.
- `MAX_MOSAIC_SKYCELLS` rises from 64 to 256 (**owner**, ask Uam8), so a whole press field (116–227 skycells) fits one selection. It still caps first: a capped plan draws and stripes nothing. At that size the drawn level is about L5, roughly 30 MB for 227 skycells × 4 filters.
- `mosaicSignature` adds the striped names. Without them, two all-striped selections both sign `''` and the second never redraws.

- [ ] Test `planMosaic above 16 keeps previewed pairs and stripes skycells with none`: 17 hand-built skycells, where 10 are fully previewed, 1 has F158 only, and 6 have none. Expect 11 tiles, the partial one with only F158, and 6 striped. This is a region border cutting a selection (Review Focus 1).
- [ ] Test `planMosaic at 16 draws every pair, previewed or not`.
- [ ] Test `two all-striped plans over different skycells sign differently`.
- [ ] Verify (typecheck, tests, `npx prettier --check .`). Commit.

### Task 12: Striped skycells · review: yes

**Decision: an Aladin layer, not the WebGPU overlay.** The spec's premise that `graphicOverlay` polygons cannot fill is wrong for the Aladin Lite 3.9.5 we ship:
- `node_modules/aladin-lite/dist/aladin.js` is one minified line, so the evidence is cited by byte offset:
  - The polyline constructor stores the option raw, `this.fill=C.fill||!1,this.fillColor=C.fillColor||void 0` (byte 2547689). Only the MOC passes its colour through `standardizeColor` (byte 2581391).
  - Its draw ends with `if(this.fill&&this.closed){…g.fillStyle=this.fillColor,g.fill()}` (byte 2551809).
  - `A.polygon` sets `A.closed=!0` (byte 2618478).
- We already fill a polygon: `hoverLayer.ts:26-30`.
- Canvas `fillStyle` takes a `CanvasPattern`, so a hatch tile fills the skycell with no WebGPU change.
- The hatch is screen-anchored: panning slides the cell over still lines. That is acceptable for "nothing here".

**Files:** `packages/explorer/src/@types/layers/StripeLayer.ts` (create), `services/skyAdapter/layers/skycell/{stripeLayer.ts,stripeLayer.constants.ts}` (create), `services/skyAdapter/createSkyAdapter.ts`, `@types/sky/SkyAdapter.ts`, `@types/sky/aladin-lite.d.ts` (modify: `ShapeOptions.fillColor?: string | CanvasPattern` at `:142`), `store/mosaic/mosaicSaga/showPlanSaga.ts` (modify), `tests/sagas/mosaicSaga.test.ts` (modify). Fake adapters elsewhere in the tests gain `setStripes`.

**Contract:**
```ts
/**
 * The sky layer hatching skycells that have no preview behind them.
 * It follows the coverage toggle, as the highlight does.
 */
export type StripeLayer = { set(skycells: Skycell[]): void; setVisible(visible: boolean): void };
// SkyAdapter
setStripes(skycells: Skycell[]): void;
```

**Look and wiring:**
- One `graphicOverlay`, added before the highlight layer, so the selection ring stays on top (`createSkyAdapter.ts:73-74`). It hides with the coverage toggle beside `highlight.setVisible`.
- Each polygon is `inertShape(A.polygon(corners, { fill: true, fillColor: pattern, color: STRIPE_STROKE }))`. `STRIPE_STROKE` is `'transparent'`: the outline layer already draws the edge in its filter-count colour (`outlineLayer.ts:29-52`).
- The pattern is a `STRIPE_TILE_PX` (8) square canvas with one thin diagonal line, built once at layer creation. Its colour is read from the `--color-fg-ghost` token through `getComputedStyle(document.documentElement)`, so the token is the one home of the value (`STRIPE_COLOR_TOKEN` in the constants).
- `showPlanSaga` calls `adapter.setStripes(plan.status === 'ok' ? plan.striped : [])` first thing, before the capped / empty branch. An all-striped plan has no tiles and must still stripe.

- [ ] Test (mosaicSaga harness) `a big selection outside every region stripes its skycells and fetches no manifest`.
- [ ] Test `clearing the selection clears the stripes` (`setStripes([])`).
- [ ] In the browser, stripes read as "nothing here" next to a loading tile, and they hide with the coverage toggle.
- [ ] Verify (typecheck, tests, `npx prettier --check .`). Commit.

### Task 13: Browser check

**Files:** none (a scratch Playwright script in the session scratchpad, launched through `tools/shot/launchGpuChromium.ts`; it selects through the app's live store module URL, as the build-progress check did).

**Setup:**
- Task 9 ran for Fornax A.
- `npm run build-index`, `npm run migrate`, `npm run seed` have run.
- The dev server and `npm run dev:api` are up.
- Headless, metal GPU flags, 1728 × 1117. Log the WebGL renderer.

- [ ] **Curated big selection:** the whole Fornax A field (127 skycells). A screenshot shows colour across the area. The network log has only L3–L5 chunk requests and no 202.
- [ ] **Big selection outside the regions:** outlines and stripes, no `/levels/` request. Screenshot.
- [ ] **Selection on Fornax A's border:** tiles inside, stripes outside. Screenshot.
- [ ] **Small curated selection:** 16 skycells or fewer inside Fornax A, zoomed in. The L2 requests answer 202, the full builds run, and the view reaches L0. Screenshot the detail.
- [ ] **LMC pick:** after building one LMC skycell, `wrangler d1 execute roman-index --local --command "SELECT file_set_name FROM coadd WHERE skycell = '<name>'"` names the latest visit in `inventory.jsonl`, not the longest exposure.
- [ ] **No other stray requests:** no request to MAST's preview host anywhere in the session.

## Review Focus

The five failure modes most likely to bite, each pinned to a test in its owning task:

1. **A region border cuts a selection.** `planMosaic above 16 keeps previewed pairs and stripes skycells with none` (Task 11). Also `regionOf finds a skycell whose centre is inside and not one whose corner alone is` (Task 5).
2. **A failed preview build reads as previewed.** `coaddsWithLevel lists partial and full sets, not a temp folder nor a stale-version set` (Task 7). Also `groupSkycells marks only the picked coadd previewed` (Task 8).
3. **The LMC latest visit with tied or mixed-precision timestamps.** `latestVisit breaks a tied start by the longest exposure, then program` and `latestVisit takes the later start whatever its precision` (Task 3).
4. **A small selection in a curated region never reaches full resolution.** `a chunk of a level a partial pyramid lacks answers 202, then 200 once the whole pyramid is built` (Task 10). It rests on `a full write replaces a partial set; a partial write keeps a full one` (Task 7) and `chunk waits out a 202 and decodes the chunk that follows` (Task 10).
5. **The edges re-bin is wrong.** `rebinEdges block-means 5×5, skipping NaN` and `rebinEdges of the 8-binned strips equals cutting at 40 when no pixel is NaN` (Task 4).

## Definition of Done

- **Deliverables:**
  - The data side: `regions.json` with the six press fields; `Region`, `parseRegions`, `regionOf`; `VISIT_RULES` with `longestExposure` and `latestVisit`; `InventoryRow.exposure_start_time`; `PREVIEW_FINEST_LEVEL`; `EDGE_BIN` 40 and manifest version 5, with the cache migrated and the one-off script retired.
  - The store: `LevelStore.hasLevel` and `coaddsWithLevel`; migration `0002_coadd_has_preview.sql`; `SkycellFilter.hasPreview` end to end (seed, worker, `rowsToSkycells`); the `build-previews` script.
  - The server and client: the chunk route's cold build; `MosaicPlan.finestLevel` and `striped`; `targetLevel`'s clamp; `SkyAdapter.setStripes` with the stripe layer; no quick-look code or test left.
- **Observable behaviours:**
  - A curated big selection draws in colour from L3–L5, with seams matched and the same recipe as full resolution.
  - A big selection outside the regions shows outlines and stripes and fetches nothing.
  - A selection on a region's border mixes tiles and stripes.
  - A small curated selection zooms to full resolution after a build.
  - LMC pairs show their latest visit.
  - Stripes hide with the coverage toggle.
- **Gates:** `npx prettier --check .` clean.
- **Deferred:**
  - Previews for the whole sky.
  - Production hosting (grill Q6).
  - Stacking visits.
  - A cap or eviction on the level cache.
  - Recreating NASA's retouching.
