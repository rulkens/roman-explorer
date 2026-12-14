# Visit gap fill and stacking Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: `superpowers:subagent-driven-development`, under [`sdd-execution.md`](../../conventions/sdd-execution.md) (decided; no other method). Steps use checkbox syntax. Written per [`plan-style.md`](../../conventions/plan-style.md): contract code yes, implementation code no.

**Goal:** a curated skycell × filter pair is built from every visit its region's rule names. The visits are stacked by inverse-variance weight after a sky match per input combination (one input alone, or several drizzled together), with each visit's weight feathered over 32 px towards its own gaps. Only pairs whose visit list changed rebuild, with no manifest version bump.

**Architecture:** `VISIT_RULES` rank a pair's visits; the first stays the pair's D1 row and folder. `buildCoaddLevels` takes the visit list and builds in two passes:
1. Read every visit's science, `context` and `weight` blocks, and sample every made pixel with its input combination.
2. Solve one offset per input combination (`skyOffsets`), then decode each visit, feather its weight (`featherWeights`) and add it to the stack (`addVisit`).

The hole pass, crop, edges and bin run on the stacked image, unchanged. A one-visit build reads only its science block, as today. The manifest records `visits`. The store's write guard and `build-previews`' skip compare them, and the dev server builds a coadd from the visits its manifest names.

**Tech stack:** present only (TS, vitest, tsx). No new dependencies. All of it is in `packages/data/`, apart from one stage label in the explorer.

**Spec:** [`../specs/2026-12-14-visit-gap-fill-design.md`](../../specs/completed/2026-12-14-visit-gap-fill-design.md). Its "Ground preparation" lists Tasks 1–3, each its own commit, before the feature. The spec's Decisions record the calls made: this plan implements them: stack, ivm weights, LMC alone, and bytes kept in memory.

## Global constraints

- **Starts after the preview pyramid PR lands on `main`** (Task 17 rewrites `levelsPlugin.ts`, `buildQueue.ts` and `buildFinestLevel.ts`). The `file:line` citations are as of `c98c992`; after the rebase, find them by symbol.
- **One shared cache.** `.data-cache/levels` under the main checkout serves every worktree. No task bumps `LEVEL_MANIFEST_VERSION`. A manifest without `visits` stays current and reads as one visit.
- **Conventions:**
  - `type` aliases, never `interface`. No barrels. One symbol per file in `utils/` and `@types/`. Constants in `<thing>.constants.ts`.
  - Comments per [`comments.md`](../../conventions/comments.md): every new exported type gets a doc comment.
  - Folder limit is 12 entries. `src/devServer/levels/` and `src/@types/devServer/` are full; `src/utils/` holds 11 and takes one more folder, `stack/`. New folders: `src/devServer/visits/`, `src/utils/stack/`, `src/@types/stack/`, `tests/stack/`.
- **Memory:** `buildCoaddLevels`' header explains why each big buffer must be born and die inside one helper frame (V8 keeps dead locals alive until the frame returns). Every new pass keeps that shape. The compressed blocks kept between passes are the one stated exception.
- Tests per [`testing.md`](../../conventions/testing.md): hand-computed expectations, no restated constants. Data tests go in `packages/data/tests/<area>/`. Run one file with `npx vitest run <path>`.
- **Every task's last step:** `npm run typecheck`, the targeted tests and `npx prettier --check .` are clean, then commit.

## File map

```
packages/data/src/
  @types/skycells/{VisitOrder,VisitRule,GroupedSkycells}.ts          (new / modify)
  @types/asdf/{AsdfTree,VisitArray}.ts                               (modify / new)
  @types/stack/{VisitBlocks,SkySamples,VisitStack}.ts                (new)
  @types/levels/{LevelManifest,build/BuildStage}.ts, @types/devServer/LevelStore.ts (modify)
  skycells.constants.ts, utils/skycells/{groupSkycells,longestExposure,latestVisit,parseRegions}.ts (modify)
  utils/asdf/parseAsdfTree.ts                                        (modify)
  utils/stack/{skySamples,skyOffsets,featherWeights,addVisit,stackedImage,stack.constants}.ts (new)
  utils/levels/sameVisits.ts                                         (new)
  devServer/visits/{readVisitBlocks,decodeVisitBlock,stackVisits}.ts (new)
  devServer/levels/{buildCoaddLevels,levelStore,levelsPlugin,levels.constants}.ts (modify)
  buildPreviews.ts                                                   (modify)
packages/data/tests/
  skycells/{groupSkycells,visitRules}.test.ts, asdf/parseAsdfTree.test.ts, devServer/{levelStore,buildCoaddLevels,levelsPlugin}.test.ts (modify)
  devServer/helpers/syntheticCoadd.ts, fixtures/asdf/ngc2862-head-excerpt.yaml (modify)
  stack/{skyOffsets,featherWeights,stackVisits}.test.ts              (new)
packages/explorer/src/  the Prepare row label for `stack`                (modify; find by `BUILD_STAGES`)
```

---

## Ground preparation (own commits, first)

### Task 1: The visit rule ranks · review: yes · prep

**Files:** `src/@types/skycells/VisitOrder.ts` (create; replaces `VisitRule.ts`, deleted), `src/utils/skycells/{longestExposure,latestVisit,groupSkycells,parseRegions}.ts`, `src/skycells.constants.ts`, `tests/skycells/{visitRules,groupSkycells}.test.ts` (modify).

**Contract:**
```ts
/**
 * Ranks a pair's visits, best first: negative when `a` comes before `b`. A strict order, 0 only for a
 * row against itself, so a rebuild ranks the same.
 */
export type VisitOrder = (a: InventoryRow, b: InventoryRow) => number;
export const VISIT_RULES: Record<VisitRuleName, VisitOrder>; // longestExposure, latest: latestVisit
```

**Behaviour:**
- `longestExposure` and `latestVisit` return a number with today's precedence: exposure, then program, then fileSetName; and the start time as a string, then `longestExposure`.
- `groupSkycells` collects each pair's rows and sorts them with the cell's order, in place of the `best` map's running winner (`groupSkycells.ts:25,48-50`). It builds `SkycellFilter` from the first row. Its output is unchanged.

- [x] The two `visitRules` cases become comparator cases: `latestVisit ranks the later start first whatever its precision` (`2026-11-10T02:00:00` against `2026-11-09T11:58:00.5170000` < 0, the reverse > 0), and `latestVisit breaks a tied start by the longest exposure, then program`.
- [x] Add `longestExposure is 0 only for a row against itself` (two rows equal in exposure and program but not in fileSetName → non-zero, with opposite signs).
- [x] Existing `groupSkycells` tests pass unchanged.
- [x] Verify, commit.

### Task 2: The per-visit read is its own function · review: yes · prep

**Files:** `src/devServer/visits/{readVisitBlocks,decodeVisitBlock}.ts` (create), `src/@types/stack/VisitBlocks.ts`, `src/@types/asdf/VisitArray.ts` (create), `src/devServer/levels/buildCoaddLevels.ts` (modify: `verifyBlock`, `decodeSource`, `readFull` and the tail/tree read at `:183-206` move out).

**Contract:**
```ts
/** A named array of a coadd's ASDF; `data` is the science image. Grows to weight and context in Task 4. */
export type VisitArray = 'data';
/**
 * One visit as read from MAST: its parsed head and the compressed bytes of each block asked for, by array.
 * The bytes are what `decodeVisitBlock` checks and decodes; nothing else reads them.
 */
export type VisitBlocks = {
    coadd: CoaddRef;
    tree: AsdfTree;
    bytes: Partial<Record<VisitArray, Uint8Array>>;
};
export function readVisitBlocks(
    coadd: CoaddRef,
    reader: RangeReader,
    report: BuildReporter,
    arrays: readonly VisitArray[],
): Promise<VisitBlocks>;
/** Checks the block's MD5 (a block without one only logs) and lz4-decodes it: little-endian raw bytes. */
export function decodeVisitBlock(visit: VisitBlocks, array: VisitArray, logger: BuildLogger): Uint8Array;
```

**Behaviour:**
- `buildCoaddLevels` reads `[coadd]`'s `data` through these. Its stages, reports, errors and memory shape are unchanged.
- The compressed bytes must still die before the hole pass: read and decode inside one helper frame, as `readFull` does now.
- The shape check and the "block index lists no block" error move with the read.

- [x] No new test: a move. All of `buildCoaddLevels.test.ts` passes unchanged, including `a block whose bytes differ from its MD5 fails the build and writes no manifest` and `buildCoaddLevels reports reads ending at the block size`.
- [x] Verify, commit as a refactor.

### Task 3: Manifests name their visits · review: yes · prep

**Files:** `src/@types/levels/LevelManifest.ts`, `src/@types/devServer/LevelStore.ts`, `src/devServer/levels/{levelStore,buildCoaddLevels}.ts` (modify), `src/utils/levels/sameVisits.ts` (create), `tests/devServer/levelStore.test.ts` (modify).

**Contract:**
```ts
// LevelManifest gains:
/** The file sets this pyramid was built from, in rule order; the first is `coadd.fileSetName`. */
visits: string[];
/** The same file sets, in any order. */
export function sameVisits(a: readonly string[], b: readonly string[]): boolean;
```

**Behaviour:**
- `readManifest` gives a current manifest without `visits` as `visits: [coadd.fileSetName]`. That is the only place the default lives. `visits` is not added to `LEVEL_BUILD_FIELDS`, so no set already built goes stale.
- `write` throws when `manifest.visits[0] !== manifest.coadd.fileSetName`.
- **The guard** (`levelStore.ts`, the `hasLevel(fileSetName, finest)` early return): the set already there is kept only when it holds `finest` **and** `sameVisits(existing.visits, manifest.visits)`. The `LevelStore` doc states the new guard.
- `buildCoaddLevels` stamps `visits: [coadd.fileSetName]` for now.

- [x] Test `a manifest written without visits reads as built from its own coadd` (write the JSON by hand into the temp cache).
- [x] Test `a write from other visits replaces a set that holds its levels; one from the same visits in another order keeps it`.
- [x] Test `write refuses visits whose first is not the coadd`.
- [x] Verify, commit.

---

## Feature

### Task 4: The tree names the weight and context blocks · review: yes

**Files:** `src/@types/asdf/{AsdfTree,VisitArray}.ts`, `src/utils/asdf/parseAsdfTree.ts`, `src/utils/asdf/asdf.constants.ts` (modify). Also `tests/asdf/parseAsdfTree.test.ts` and `tests/fixtures/asdf/ngc2862-head-excerpt.yaml` (add the `context`, `err`, `weight`, `var_poisson` and `var_rnoise` entries as a real tree writes them). Update every `tree.source` reader.

**Contract:**
```ts
export type VisitArray = 'data' | 'weight' | 'context';
/**
 * …as today, but `blocks` gives each array's block index, and `contextPlanes` is the context's
 * leading axis: input `i` is bit `i % 32` of plane `Math.floor(i / 32)`.
 */
export type AsdfTree = { blocks: Record<VisitArray, number>; contextPlanes: number; shape: Vec2; wcs: TanWcs };
```

**Rules:**
- `data` and `weight` must be little-endian `float32`, and `context` little-endian `uint32` of shape `[k, rows, cols]`. Anything else throws, naming the array.
- In the real head, `roman.data` is at block 0, `weight` at 1 and `context` at 2 (`context` has shape `[1, 5000, 5000]`).

- [x] Test `parseAsdfTree gives the block of data, weight and context, and the context planes` (the excerpt: 0, 1, 2, and 1 plane).
- [x] Test `parseAsdfTree rejects a weight that is not little-endian float32`.
- [x] Verify, commit.

### Task 5: The sky match per input · review: yes

**Files:** `src/@types/stack/SkySamples.ts`, `src/utils/stack/{skySamples,skyOffsets,stack.constants}.ts` (create), `tests/stack/skyOffsets.test.ts` (create).

> **As built (deviation, found on the real-data trial):** nodes are (visit, input combination), not (visit, input). `SkySamples` keeps every made pixel with its combination (`combos`, `keys`, `inputs`), `skyOffsets` returns `VisitOffsets[]` (`combos` by `contextKey`, `inputs` as the fallback) and `addVisit` takes one `VisitOffsets`. The solver moved to `solveSkyEdges`. Why: the spec's Sky match section.

**Contract:**
```ts
/** One visit's pixels at every `stride`-th index where exactly one input made the pixel: index, value (MJy/sr) and input. */
export type SkySamples = { pixels: Uint32Array; values: Float32Array; inputs: Uint16Array };
export function skySamples(data: Float32Array, context: Uint32Array, planes: number, stride: number): SkySamples;
/**
 * MJy/sr to subtract from each visit's input: `offsets[visit][input]`. For every pair of (visit, input) nodes
 * sharing at least `minShared` samples, d = median(x_a − x_b); the least-squares solve of o_a − o_b = d, each
 * equation weighted by its shared count, with each connected component's count-weighted offsets summing to 0.
 * An input that shares too few samples gets 0.
 */
export function skyOffsets(samples: readonly SkySamples[], minShared: number): number[][];
// stack.constants
export const SKY_MATCH_STRIDE = 31;        // odd, so no column repeats; ~800 k samples of a 25 M px visit
export const SKY_MATCH_MIN_SAMPLES = 1000; // IQR ~0.13 MJy/sr (measured) → median error ~0.005
```

**Why per input, not per visit** (put this in `skyOffsets`' doc comment): in Orion 083m06x39y58 F158, visit 006's input 2 sits 2.7 MJy/sr under all three inputs of visit 003, while its input 4 sits within 0.09 of them.

- [x] Test `skyOffsets recovers each input combination's offset from shared samples and sums them to zero`.
  - Visit 0: input 0 at true offset 0 over pixels 0–999, input 1 at +2.7 over pixels 1000–1999.
  - Visit 1: input 0 at −1.5 over all 2000.
  - The same sky plus signal in both.
  - Expect, up to 1e-6, the true offsets minus their count-weighted mean: 0, +2.7 and −1.5 less (1000·0 + 1000·2.7 + 2000·(−1.5))/4000 = −0.075.
- [x] Test `skyOffsets gives 0 to an input that shares too few samples` (a third visit sharing 999 with `minShared` 1000).
- [x] Test `skySamples keeps every made pixel with its combination, and reads inputs past 32 from the next plane` (one pixel with bit 3 of plane 1 → input 35; a two-bit pixel is its own combination).
- [x] Verify, commit.

### Task 6: The feathered weight · review: yes

**Files:** `src/utils/stack/featherWeights.ts` (create), `src/utils/stack/stack.constants.ts` (`BLEND_MARGIN_PX`), `tests/stack/featherWeights.test.ts` (create).

**Contract:**
```ts
/**
 * In place: `weight` becomes 0 where `image` is NaN, and is multiplied by smoothstep(d / marginPx),
 * smoothstep(t) = t²(3 − 2t), at a pixel within `marginPx` (Euclidean) of its nearest gap pixel.
 * A gap pixel is NaN in a 4-connected NaN component of more than `speckMaxPx` pixels, edge-joined or not.
 */
export function featherWeights(image: LevelImage, weight: Float32Array, marginPx: number, speckMaxPx: number): void;
/** px. In Orion 083m06x39y56 F158 a donor's residual near the chosen visit's coverage edge is biased up to
 * 0.07 MJy/sr and flat (±0.003) beyond 32 px. 4 px at L3, 1 px at L5. */
export const BLEND_MARGIN_PX = 32;
```
The caller passes `SMALL_HOLE_MAX_PX` as `speckMaxPx`: a gap is anything the hole pass would not fill as a dropout.

- [x] Test `featherWeights fades a weight to the gap by smoothstep over the margin and leaves it whole beyond`. A 1×40 row of weight 1, NaN at x < 10 (edge-joined), margin 8. Expect 0 at x < 10, smoothstep(d/8) at x = 10..17 (d = x − 9), and 1 from x = 18.
- [x] Test `featherWeights zeroes a speck's own pixels and feathers nothing around it` (a 2×2 NaN island with `speckMaxPx` 6: its neighbours keep weight 1).
- [x] Test `featherWeights feathers around an enclosed gap as around an edge-joined one` (a 7-px enclosed NaN island: a pixel at distance 1 gets smoothstep(1/8)).
- [x] Verify, commit.

### Task 7: The stack · review: yes

**Files:** `src/@types/stack/VisitStack.ts`, `src/utils/stack/{addVisit,stackedImage}.ts` (create), `tests/stack/stackVisits.test.ts` (create).

**Contract:**
```ts
/** A stack being summed: per pixel Σ w·x (MJy/sr · weight) and Σ w, f32 (≤ 16 terms of ≤ 4e10 each). */
export type VisitStack = { width: number; height: number; sum: Float32Array; weight: Float32Array };
/** Adds one visit: x is `data` less the mean of `offsets` over the pixel's inputs; NaN or weight 0 adds nothing. */
export function addVisit(stack: VisitStack, data: Float32Array, weight: Float32Array, context: Uint32Array, planes: number, offsets: readonly number[]): void;
/** Σ w·x / Σ w, NaN where Σ w is 0. */
export function stackedImage(stack: VisitStack): LevelImage;
```

The owner's blend requirement is pinned by the first two tests. They run `skySamples` → `skyOffsets` → `featherWeights` → `addVisit` → `stackedImage` on noise-free synthetic visits, margin 8, stride 1, `minShared` 1:
- [x] Test `a visit offset by a constant leaves no step across the blend band after the sky match`. On 16×120:
  - visit A covers x < 80 at value 5 (input 0);
  - visit B covers x ≥ 40 at 5 + 2.7 (input 0);
  - both have weight 1.
  - Every row's neighbouring values differ by less than 1e-5.
- [x] Test `a ramp stays monotone across the blend band`: the same coverage, both sampling 0.01·x, with B +2.7. Every row strictly increases.
- [x] Test `a pixel NaN in every visit stays NaN, and one NaN in one visit takes the other's value` (no feather: a 1-px speck).
- [x] Test `a one-visit stack is the visit` (data with NaN and varied weight → equal, NaN where NaN). Removed by the deletion audit: a one-visit build never reaches the stack.
- [x] Verify, commit.

### Task 8: A build stacks its visits · review: yes

**Files:** `src/devServer/visits/stackVisits.ts` (create: both passes), `src/devServer/levels/buildCoaddLevels.ts`, `src/devServer/levels/levels.constants.ts` (`BUILD_STAGES` gains `'stack'` after `'verify'`), `src/@types/levels/build/BuildStage.ts` (modify). Callers move to the new signature: `src/devServer/levels/levelsPlugin.ts` and `src/buildPreviews.ts`, with `[coadd]` until Task 9. Also the explorer's Prepare row label for `stack` ("Stack"; find it by `BUILD_STAGES` in `packages/explorer/src/utils/levels/prepStages.ts` and its labels), `tests/devServer/helpers/syntheticCoadd.ts` (a second visit, and `weight` and `context` blocks) and `tests/devServer/buildCoaddLevels.test.ts`.

**Contract:**
```ts
/** `visits[0]` is the pair's coadd (folder, manifest `coadd`); `visits` is stamped into the manifest. */
export function buildCoaddLevels(visits: CoaddRef[], reader: RangeReader, store: LevelStore, logger: BuildLogger, report: BuildReporter, finestLevel = 0): Promise<LevelManifest>;
/** The stacked science image of `visits`, before the hole pass. One visit: its decoded data, read alone. */
export function stackVisits(visits: CoaddRef[], reader: RangeReader, logger: BuildLogger, report: BuildReporter): Promise<LevelImage>;
```

**Passes** (in `stackVisits`):
- **`source`:** read each visit's tree first, so `report.read`'s total is the sum of every block to read. Then read its `data`, `context` and `weight` blocks, one visit after another. `read` stays cumulative.
- **Checks:** a visit whose `shape` or `wcs` differs from `visits[0]`'s throws, naming both file sets.
- **`verify`:** check and decode `data` and `context` per visit, keep its `skySamples`, and let the decoded arrays die. The compressed bytes stay.
- **`stack`:** `skyOffsets`, then per visit decode `data`, `weight` and `context`, then `featherWeights(…, BLEND_MARGIN_PX, SMALL_HOLE_MAX_PX)` and `addVisit`. Return `stackedImage`.
- **One visit:** `[coadd]` reads `data` only and reports `stack` as a no-op stage, so the progress rows stay the same shape.
- **After:** `readSource` runs the hole pass on the returned image as today. The log line gains the visit count and each visit's offsets.

- [x] Test `a two-visit build stacks its visits after the sky match`: synthetic visits of constant 1 and 3, one input each over the whole image → the L5 chunk's values are all 2.
- [x] Test `a one-visit build reads only the science block` (the fake reader records its ranges: the tail, the head and block 0).
- [x] Test `a build throws when a visit's WCS differs from the first's, and writes nothing`.
- [x] Update `buildCoaddLevels reports every stage in order` to include `stack`.
- [x] Verify, commit.

### Task 9: Rules stack; only changed pairs rebuild · review: yes

**Files:** `src/@types/skycells/{VisitRule,VisitRuleName,GroupedSkycells}.ts`, `src/skycells.constants.ts`, `src/utils/skycells/groupSkycells.ts`, `src/buildPreviews.ts`, `src/devServer/levels/levelsPlugin.ts` (modify). Tests: `tests/skycells/groupSkycells.test.ts`, `tests/devServer/levelsPlugin.test.ts`.

**Contract:**
```ts
export type VisitRuleName = 'deepest' | 'latest'; // 'longestExposure' is renamed: same order, now stacked
/** How a region shows a pair: its visits ranked by `order`; all of them stacked when `stacks`, else the first alone. */
export type VisitRule = { order: VisitOrder; stacks: boolean };
export const VISIT_RULES: Record<VisitRuleName, VisitRule> = {
    deepest: { order: longestExposure, stacks: true },
    latest: { order: latestVisit, stacks: false },
};
/** …as today, plus `visits`: by the pair's fileSetName, the visits a build combines, in rule order (the first is the key). */
export type GroupedSkycells = { skycells: Skycell[]; dropped: number; visits: ReadonlyMap<string, CoaddRef[]> };
```

**Behaviour:**
- `groupSkycells`' default rule name is `deepest`.
- **`build-previews`:** for each pair in the wanted regions, `planned = visits.get(fileSetName)`. Skip when the set holds L3 **and** `sameVisits(manifest.visits, planned)`. Otherwise build `planned` with `PREVIEW_FINEST_LEVEL`.
  - The final line reads `built N, failed N, already there N (restacked N)`, where restacked counts the builds that replaced a set holding L3.
  - The file header states the identity rule.
- **Dev server** (`levelsPlugin.ts`, `build()`): the visits are the current manifest's `visits`, else `[coadd]`. It reads them from the manifest `build()` already reads. A cold coadd with no manifest builds alone.

- [x] Test `groupSkycells lists every visit of a deepest pair, longest first, and the latest alone for a latest region` (two cells × three rows).
- [x] Test `a full build over a stacked preview reads every visit its manifest names` (levelsPlugin: seed the temp cache with a two-visit L3–L5 write; the L0 chunk request's build fetches both visits' URLs).
- [x] Verify, commit.

### Task 10: Rerun on Nexus and check in the browser

**Files:** none (a scratch Playwright script in the session scratchpad, launched through `tools/shot/launchGpuChromium.ts`).

- [x] **Nexus:** run `npm run build-previews -w @roman-explorer/data -- Orion` first, then the Galactic Centre and Carina. The log shows Fornax A, Abell 3128, the LMC and every one-visit pair as already there. About 723 Orion pairs restack.
  - Done as one run of all three regions, 6 shards: 4,102 pairs (2,470 stacked, 1,632 one-visit), 4,063 built in the first pass in 15,960 s, the 39 fetch failures all built on retry. CPU-bound; peak memory 11.6–19.8 GB of 61 GB.
- [x] **Locally:** copy the rebuilt sets in, then run `build-index` and `seed`. Headless, metal GPU flags, 1728 × 1117, log the WebGL renderer.
  - The 4,102 sets replaced their same-named v7 sets; the cache holds exactly the 6,606 v7 sets (221 dev-server strays removed). `build-index`: previewed pairs 6,606.
- [x] **083m06x39y58 F158:** the grain region of `orion-artifacts/grain-F158.png` is filled and even, and no straight edge shows where visit 006's coverage ends. Screenshot at the same view.
  - Grain view (ra 83.8831, dec −5.3007, fov 0.113): the salt-and-pepper sheet is gone. A faint speckle stays in the dark lane where only visit 006 has data, with no straight edge.
- [x] **083m06x39y56 F158:** the strip only visit 002 lacked is filled, with no seam over the 32 px band. Screenshot.
  - Cuts view (ra 83.8125, dec −5.3543, fov 0.0718): the flat wedge is filled with nebula, no seam.
- [x] **A one-visit Fornax A pair:** its folder's mtime did not change.
  - None of the 476 Fornax A folders changed in the merge.
- [x] **A small selection inside Orion zoomed to L0:** the dev server log shows the full build reading every visit the manifest names.
  - The two views' 44 full builds: 40 stacked 2–4 visits (`levels: stacking N visits in 1 component(s)`), the rest one visit.

## Review Focus

1. **A seam at a visit's edge.** `a visit offset by a constant leaves no step across the blend band after the sky match` and `a ramp stays monotone across the blend band` (Task 7). Also `featherWeights fades a weight to the gap by smoothstep over the margin and leaves it whole beyond` (Task 6).
2. **Steps inside one visit survive.** `skyOffsets recovers per-input offsets from shared samples and sums them to zero` (Task 5).
3. **A rebuild loop, or a stale set kept.**
   - `a write from other visits replaces a set that holds its levels; one from the same visits in another order keeps it` and `a manifest written without visits reads as built from its own coadd` (Task 3).
   - `a full build over a stacked preview reads every visit its manifest names` (Task 9).
4. **One-visit builds pay for stacking.** `a one-visit build reads only the science block` (Task 8).
5. **Visits on different grids.** `a build throws when a visit's WCS differs from the first's, and writes nothing` (Task 8).

## Definition of Done

- **Deliverables:**
  - `VisitOrder`; `VISIT_RULES` rows `{ order, stacks }` with `deepest` and `latest`; `GroupedSkycells.visits`.
  - `readVisitBlocks`, `decodeVisitBlock`, `AsdfTree.blocks` and `contextPlanes`.
  - `skySamples`, `skyOffsets`, `featherWeights`, `addVisit`, `stackedImage`, `stackVisits`; `BLEND_MARGIN_PX`, `SKY_MATCH_STRIDE`, `SKY_MATCH_MIN_SAMPLES`.
  - `LevelManifest.visits`, `sameVisits`, the store's visit-aware guard; the `stack` build stage and its Prepare row.
  - `build-previews`' identity skip; the dev server building from `manifest.visits`.
- **Observable behaviours:**
  - Orion 083m06x39y58 F158 draws without its salt-and-pepper region, and 083m06x39y56 F158 without its straight-edged cut.
  - No seam where one visit's coverage ends inside a stacked skycell.
  - A rerun of `build-previews` over all six regions restacks only multi-visit pairs in deepest regions, and a second rerun builds nothing.
  - A small selection inside Orion zooms to a full-resolution pyramid of the same stack.
  - The Prepare rows show a Stack step.
- **Deferred:**
  - Stacking outside curated regions (the dev server has no inventory).
  - Stacking the LMC's epochs (open decision 3).
  - Drizzle weights inside a combination that matched nothing (it takes the mean of its inputs' offsets).
  - Fixing internal steps of one-visit pairs.
  - A client view of a pair's visits.
