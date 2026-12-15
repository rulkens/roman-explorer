# Detector gains in visit stacking: design

Status: **shape signed off by the owner, 2026-12-15** (via the coordinator, after the refactor-ground checkpoint). One PR, prep commits first.
- **Builds on:** the visit gap fill spec, [`completed/2026-12-14-visit-gap-fill-design.md`](2026-12-14-visit-gap-fill-design.md) (the sky match per input combination, the two-pass stack, `manifest.visits`).
- **Rulings (owner, 2026-12-15):** ratio edges from single-input combinations only; gauge = zero mean log-gain per connected group (the existing solver, unchanged); a detector with no overlap gets gain 1 and is named in the build log; one PR, each prep its own commit.

## Intent

**Person and job.** A visitor pans across a curated field, such as Orion. Where two skycells meet, the sky should run on without a step.

**Why.** Roman's 18 WFI detectors differ in photometric scale by 4–6% in early data. Our stack matches only additive sky offsets, solved per skycell. So the same input pixels get different offsets in neighbouring cells, and borders show steps where the input combination changes.

## Goals, non-goals, anti-goals

- **Goals:**
  - One gain per (program, filter, detector), solved once across every overlap of the curated stacked sets. Every input is divided by its gain before the existing additive match.
  - Single-visit sets get the same scale, so their neighbours agree.
  - Builds on Nexus and on the dev server use one committed table, so they produce the same bytes.
  - A manifest names the table it was built with, and a new table makes every set stale.
  - **Bug fix:** an on-demand build takes its visits from the visit rule, never from a stale manifest (see Design: "On-demand builds plan their visits").
- **Non-goals:**
  - Gains that vary with time, flux or exposure.
  - Gain uncertainties, a UI toggle, gains in the client.
  - Re-fitting the sky match itself.
- **Anti-goals:**
  - Solving gains inside a build. The solve is a deliberate, committed step.
  - A second staleness rule beside `LEVEL_BUILD_FIELDS`.
  - Gains keyed by visit rule. Gains do not depend on which visits a set uses.

## Evidence

- **The owner's measurements** (in-cell pair ratios, early Roman data):
  - F062: wfi16/wfi18 = 0.941, wfi16/wfi09 = 0.960, wfi18/wfi09 = 1.019.
  - F158: 0.967, 0.990, 1.048.
  - The ratio holds from 10 to 225 MJy/sr, and all of these exposures are 294.1 s on MA table 1018.
- **Where the steps come from today** (`packages/data/src/`):
  - `utils/stack/skyOffsets.ts:44-47` reduces a pair to median(x_a − x_b);
  - `utils/stack/solveSkyEdges.ts:31-37` sets a zero-sum gauge per cell;
  - `utils/stack/addVisit.ts:43` applies x − offset.
- **A coadd's inputs are named in its head.** `meta.resample.members` lists the input files in order. The head is already read whole (`devServer/visits/readVisitBlocks.ts:20`) but never parsed for this list.
  - `r01083_p_v01003001001001_305m21x70y68_f158` has 96 members (`r0108301003001001001_0001_wfi11_f158_cal.asdf` … `_0048_wfi12_f158_cal.asdf`), with context `[3, 5000, 5000]`.
  - Each name carries program (`r01083…`), detector (`wfi11`) and filter (`f158`), so the gain key comes from the name alone.
- **Context bit i is `meta.resample.members[i]`** (verified 2026-12-15 against upstream at romancal `73d4731`, stcal `0cb0a7f`, drizzle `c061a91`):
  - `romancal/resample/resample_step.py:164` calls `resamp.resample_group(range(len(input_models)))`, which adds models in index order.
  - `romancal/resample/resample.py:424-428`: each `add_model` first calls stcal's `add_model` (one `self._driz.add_image(...)`, `stcal/resample/resample.py:884/886`) and then `MetaBlender.blend`. `blend` appends `model.meta.filename` to `meta.resample.members` (`_meta_blender.py:185`).
  - drizzle `resample.py:913`: every `add_image` takes `self._increment_ctx_id()`. That starts at `begin_ctx_id=0` (stcal `resample.py:703`) and returns plane `id // 32`, bit `id % 32` (drizzle `resample.py:663-682`). No path skips an input between the id and the member append.
  - So member index i is context id i, which is bit `i % 32` of plane `Math.floor(i / 32)`. That is `contextInputs`' layout.
  - **Guard:** the build checks `32·(planes − 1) < members.length ≤ 32·planes` and throws otherwise. The data was made by an older romancal (`calibration_software_version` 1.2.0 in the input tables), so the guard catches a layout change.

## Design

### The gain table

`packages/data/detectorGains.json` sits beside `regions.json` and is committed:

| Field | Type | Meaning |
| --- | --- | --- |
| `id` | string | The first 12 hex digits of the sha256 of `gains` as canonical JSON (keys sorted). `none` for the empty table. |
| `gains` | `Record<GainKey, number>` | Linear gain. An input's pixels are divided by it. |

- A `GainKey` is `<program>/<FILTER>/<DETECTOR>`, for example `1083/F158/WFI11`, parsed from a member file name.
- A key absent from the table means gain 1. The build log names it once per build: `levels: <set> no gain for 1083/F158/WFI03, …`.
- Until the Nexus measure pass lands, the committed table is `{ "id": "none", "gains": {} }`, so the output is today's.

### Applying it

- `AsdfTree.inputs` holds the members, read whenever the context is asked for.
- `stackVisits` decodes each visit through one private helper (`visitScience`, then `divideByGain` with the visit's `inputGains`), and so divides its data by its gain in place:
  - A pixel made by several inputs is divided by the mean of their gains.
  - A pixel of no input is left as it is.
  - The division is cached per combination, as offsets are (`comboLookup`).
  - A context input past the last member throws: the guard on the member count, per pixel.
- This happens in pass 1 (the samples), in pass 2 (the stack) and on the one-visit path. So the sky match runs on gain-corrected values, and offsets stay in MJy/sr.
- **The one-visit path now reads `data` and `context`.** The 4,572 single-visit sets in the cache each read one more block, which compresses well. It stays its own branch: sending it through the stack would also read `weight`, run a sample pass it does not need, and turn NaN the pixels whose weight is 0.

### Measuring and solving

- **Measure.** `npm run measure-gains -w @roman-explorer/data -- [region …] [--shard=k/n]` works like `build-previews`. It plans the same pairs (same regions, same rule), keeps the stacked ones and shards them.
  - For each pair it reads `data` and `context` of every visit and samples each visit raw, before any gain, as pass 1 does.
  - For every two visits, it takes the samples of each combination pair (`pairedSamples`). It keeps pairs where both combinations are single inputs with different keys, sharing at least `GAIN_MIN_SHARED` samples.
  - From each such pair it writes raw bins, ungated (`pairBins`): samples are binned by their mean on `GAIN_BIN_EDGES` (MJy/sr); each bin with at least `GAIN_BIN_MIN_SAMPLES` gives the medians (x = m_b, y = m_a), the count and each median's standard error. The observation {a, b, bins} is written with a < b. One Nexus run is then enough: every gate is tuned locally on the downloaded observations.
  - One JSON line per pair is appended to `packages/data/build/gains/observations-<k>of<n>.jsonl` (gitignored). A rerun skips the pairs already in the file.
- **Solve.** `npm run solve-gains -w @roman-explorer/data` reads every observation file and pools per key pair (`poolKeyPair`), across all cells: one shared slope s with a free intercept per observation (the sky offset differs per cell and visit pair), weighted by the bins' errors plus a relative floor `GAIN_BIN_FLOOR`. The pooled pair is the edge {a, b, d = ln s, w = 1/var(ln s)}, once it passes the gate.
  - Each key gets one node; ln g_a − ln g_b = d is solved with `solveDifferences` (today's `solveSkyEdges`, renamed and unchanged): weighted least squares, and per connected group a zero mean.
  - It writes `detectorGains.json` with g = exp(x), and prints per key pair the cells, s ± σ, reduced χ² and the verdict, then each key's gain and the corrected ratios.
- **Why single-input edges only (owner):** they are pure differences between two nodes, which the existing solver takes unchanged. A multi-input combination would be a fractional equation, which needs a new solver.

### Reproducibility and staleness

- `LEVEL_MANIFEST_VERSION` 7 → 8, and `LevelManifest.version` becomes `8`.
- `LEVEL_BUILD_FIELDS` gains `gains: DETECTOR_GAINS.id`, so `LevelManifest` gains `gains: string`. Both it and `LEVEL_MANIFEST_VERSION` move to `devServer/levels/cache/levelBuild.constants.ts`: `utils/levels/levels.constants.ts` is imported by the explorer, which would otherwise bundle the table.
- The store already treats a manifest that differs in any build field as absent (`levelStore.ts:54-57`). So a new table makes every set stale with no new code. A set records the table id. With its `visits` and the members in each visit's head, that reproduces the build.
- The visit rule records nothing: gains apply to every set, whatever its rule.

### On-demand builds plan their visits (bug fix)

- **Today** (`devServer/levels/levelsPlugin.ts:106`): `const visits = cached ? cached.visits.map(coaddRefOf) : [coadd];`. After any build-field change, `readManifest` returns null for every set, so a stacked set rebuilds from its coadd alone and overwrites the stack.
- **After:** the plugin plans visits the way `build-previews` does: the inventory, `regions.json` and `groupSkycells`. It takes the pair's list from the plan, and never reads `cached.visits`.
  - The plan is read once, lazily, on the first build (about 2 s and 1 GB transient, measured on 919,518 rows).
  - The inventory is the main checkout's (`packages/data/mast/inventory.jsonl` beside the git common dir), as the cache is.
  - A missing inventory, or a coadd that is not in the plan, fails the build with that reason. It never builds the coadd alone.
- **Consequence:** the rule now applies on the dev server everywhere, as it does in `build-previews`. A cold coadd outside the regions stacks its visits under `deepest`; the gap-fill spec left that out only because the dev server had no inventory. Memory stays under `VISIT_BUDGET`.
- **Test first:** `a stale stacked set rebuilds from the visit rule, not from its coadd alone` fails on today's code.

### Nexus workflow

The main session runs Nexus; nothing here touches its token.

1. **Measure:** on the Nexus server, in a clone of this branch with `packages/data/mast/inventory.jsonl` present, run 8 shards in parallel: `npm run measure-gains -w @roman-explorer/data -- --shard=k/8` for k = 0…7.
2. **Solve and commit:** `npm run solve-gains -w @roman-explorer/data`. Check the printed ratios (see Acceptance), then commit `packages/data/detectorGains.json` to this branch.
3. **Rebuild:** `npm run build-previews -w @roman-explorer/data -- --shard=k/8` for k = 0…7. Version 8 with the new id makes every set stale.
4. **Sync:** tar the rebuilt `.data-cache/levels` on Nexus in chunks of ≤ 3 GB, fetch each tar with `scripts/nexus.py get` (a 2.7 GB tar has worked; `get-tree` would fetch ~87k files one request at a time), unpack and replace the local shared cache, then merge. Until the sync, no session on version 8 may run a dev server on the shared cache.

**Edge quality (owner rulings):** an edge must be one scale or it doesn't count, judged on the pooled fit, not per cell (a per-cell gate kept 1 edge in 50 on the Orion sample). `poolKeyPair` rejects a key pair with no degrees of freedom left (`bins`), contributing bins spanning less than a factor `GAIN_MIN_LEVER` (`lever`), a slope ≤ 0 (`slope`), a reduced χ² above `GAIN_MAX_CHI2` (`scatter`), or |ln s| beyond `GAIN_MAX_LOG_RATIO` (`ratio`); solve-gains prints each verdict. `solve-gains` inflates edge errors by the overdispersion it measures with 10-fold cross-validation (1.4826·MAD of held-out pulls; 6.1 on the Nexus measure), solves per connected group, and leaves a group with any |ln g| > `GAIN_MAX_LOG_RATIO` at gain 1, logged as "model misfit: likely colour term" (owner ruling; the Galactic Centre's 1054/F062 group, whose precise, consistent edges solve to 0.67–1.22). Program stays in the key: per-program gains of one detector disagree by up to 8%. Found on the local sample: F106 WFI03/WFI04 in Orion gave per-bin ratios of 0.18–0.31 and solved gains of 0.61–1.59.

## Acceptance

- **Pair ratios:** the solve prints the raw ratio of F062 wfi16/wfi18 near 0.941 (and the other owner pairs near their values), and after correction within 0.005 of 1.
- **Orion borders** (measured by the main session after the sync, with the seam-fix work's shot-and-measure scripts in the session scratchpad, `seamshots/` and `bisect/`):
  - the wide view's mean step of 1.54 drops;
  - the max of 7.7, at x37 y58|59, drops;
  - the Trapezium borders x40|41 y57, x41 y55|56 and x43 y52|53 drop.
- **No regression with identity gains:** with the empty table, `npm run seam-check` gives today's result on a copy of the current cache's seam sets. As measured, the empty table changes no pixel (byte-identical levels); ngc2862's 7 seam FAILs at the feature HEAD come from the visit-rule fix (see the plan's As built).

## Ground preparation

The ideal shape: an input's gain comes from its member name, gains are one more per-combination value read per pixel, the solve reuses the difference solver, and the table id is one more build field. What the code forces today (`packages/data/src/`):

| Touchpoint | Today | Verdict |
| --- | --- | --- |
| `utils/stack/` | 11 of 12 entries | **bolt-on:** the context readers move out (prep 1) |
| per-pixel combination lookup | inline in `addVisit.ts:20-42` | **bolt-on:** `divideByGain` would copy it (prep 2) |
| visit decode | `f32(decodeVisitBlock(visit, 'data'))` at `stackVisits.ts:38, 48, 115` | **bolt-on:** gains at 3 sites, and the measure pass would copy the decode (prep 3) |
| two visits' shared samples | merge-join inline in `skyOffsets.ts:29-43` | **bolt-on:** the measure pass would copy it (prep 4) |
| `SkyEdge` / `solveSkyEdges` | documented as MJy/sr (`SkyEdge.ts:2`) | **bolt-on:** log-gain edges in an MJy/sr type (prep 5) |
| visit plan and CLI arguments | inventory + regions + `groupSkycells` copied in `buildIndex.ts:16-21` and `buildPreviews.ts:29-53`; region and shard arguments in `buildPreviews.ts:30-46` | **bolt-on:** the plugin and `measure-gains` would be the 3rd and 4th copies (prep 6) |
| `AsdfTree` | no inputs | grows: `inputs` |
| `LEVEL_BUILD_FIELDS`, `LevelManifest` | build fields decide staleness | grows: `gains`, version 8 |
| one-visit read | `['data']` at `stackVisits.ts:106` | grows: `data` and `context` |

1. **The context readers get their own folder.** `contextInputs` and `contextKey` move from `utils/stack/` into `utils/stack/context/` (8 importers). No behaviour change. *(Nested, not `utils/context/`: `utils/` already holds 12 entries; gains nest as `utils/stack/gains/` for the same reason.)*
2. **The combination lookup is its own function.** `comboLookup` in `utils/stack/context/` resolves a pixel's per-combination value with the cache and the one-plane shortcut from `addVisit.ts:20-42`, and `addVisit` uses it. No behaviour change.
3. **One decode per visit.** `visitScience(visit)` gives the decoded data, context and planes. `stackVisits`' two passes use it, and the one-visit path joins in the feature, when it reads the context. `samplesOf` stays private: it verifies `weight` too, which the measure pass never reads, so the measure pass composes `visitScience` and `skySamples` itself. No behaviour change. *(Changed from the checkpoint, which also moved `samplesOf`.)*
4. **Shared samples are their own function.** `pairedSamples(a, b)` gives the samples of each combination pair two visits share. `skyOffsets` uses it. No behaviour change.
5. **The difference solver says no unit.** `SkyEdge` → `DifferenceEdge` and `solveSkyEdges` → `solveDifferences`, with docs that name no unit. No behaviour change.
6. **One visit plan reader and one CLI argument parser.** `readVisitPlan(inventory, previewed)` (inventory + regions + `groupSkycells`) and `parseBuildArgs(argv, regions)` (region names and `--shard`). `buildIndex` and `buildPreviews` use them. No behaviour change. Added after the checkpoint, for the plugin fix the coordinator added.

**Contracts that change:**

```diff
 AsdfTree.ts:11-16   export type AsdfTree = { blocks; contextPlanes; shape; wcs };
+                    inputs: string[];   // meta.resample.members; index = context id; [] unless context asked
 LevelManifest.ts:16 version: 7;   →   version: 8;  gains: string;
 levels.constants.ts:10  LEVEL_MANIFEST_VERSION = 7   →   devServer/levels/cache/levelBuild.constants.ts: 8;  LEVEL_BUILD_FIELDS + gains: DETECTOR_GAINS.id
 stackVisits.ts:106  visits.length === 1 ? ['data'] : STACK_ARRAYS   →   visits.length === 1 ? SCIENCE_ARRAYS : STACK_ARRAYS
```

**Growth, in one line:** `AsdfTree.inputs` · `utils/stack/gains/` (`gainKeyOf`, `inputGains`, `divideByGain`, `pairBins`, `poolKeyPair`, `solveGains`, `dropMisfitGroups`, `crossValidate`, `pairObservations`, `parseObservations`) · `@types/gains/` · `detectorGains.json` · `measureGains.ts`, `solveGains.ts` · `LEVEL_BUILD_FIELDS.gains` · `LevelsPluginOptions.planVisits`. `addVisit`, `skyOffsets`, `levelStore` and `buildPreviews`' skip are untouched by the feature.

## Decisions

- **Table: a committed JSON, imported, not injected** *(controller's call)*. Importing keeps `LEVEL_BUILD_FIELDS` the single staleness rule, with no new call-site parameter. Injection would cost 15 `buildCoaddLevels` calls plus a store parameter. Tests use member names whose program is absent from the table, so they see gain 1.
- **Manifest records the table id, not the values** *(controller's call)*. Recording values would need a second staleness rule. The values at an id are in git.
- **One-visit branch kept** *(controller's call)*. See Applying it.

## Risks

- **Bright overlaps only.** Faint sky gives the slope no lever arm, so most edges come from nebulae, galaxies and bright stars. Keys with no edge stay at 1, and the log names them.
- **Bin constants are first guesses** (`GAIN_BIN_EDGES` 0.5…512 MJy/sr in octaves, `GAIN_BIN_MIN_SAMPLES` 30, `GAIN_MIN_BINS` 3, `GAIN_MIN_SHARED` 1000). They are tuned once on the local 20-set sample, and the plan records the values used.
- **Dev servers after the bump.** Every set is stale until the Nexus sync. A dev server on version 8 rebuilds what it is asked for: correctly stacked after the fix, but with whatever table is committed.

## Left out

- Gains in multi-input combinations' edges.
- Measuring outside the curated regions.
- Per-set recorded gain values.
