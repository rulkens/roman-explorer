# Detector gains Implementation Plan

> **For agentic workers:** run this plan subagent-driven under [`sdd-execution.md`](../../conventions/sdd-execution.md). Spec: [`2026-12-15-detector-gains-design.md`](../../specs/completed/2026-12-15-detector-gains-design.md). Branch `feat/detector-gains`, ledger [`2026-12-15-detector-gains.ledger.md`](2026-12-15-detector-gains.ledger.md).

**Goal:** one gain per (program, filter, detector), divided out of every input before the sky match. The gains are measured and solved once, offline, and committed. On-demand builds take their visits from the visit rule.

## Global constraints

- All paths are under `packages/data/` unless they say otherwise. `type` aliases only, one exported symbol per `utils/` or `@types/` file, no barrels, constants in `<thing>.constants.ts`, folders ≤ 12 entries, files ≤ 250 lines.
- **Tests never touch the shared cache** (`.data-cache/levels` in the main checkout). Every build in a test writes to a temp root (`createLevelStore(tempRoot())`, `levelsPlugin({ root })`). No test reads `packages/data/mast/`.
- Prep tasks (1–6) change no output. The existing suite passes unchanged after each.
- Sources stream to memory only. No task writes a downloaded byte to disk.
- Verify: `npm run typecheck` and `npx vitest run --configLoader runner <the touched test files>`, plus `npx vitest run --configLoader runner tests/conventions` for any task that adds or moves files.

## File map

| File | Tasks |
| --- | --- |
| `src/utils/stack/context/{contextInputs,contextKey,comboLookup}.ts`, `context.constants.ts` | 1, 2 |
| `src/utils/stack/{addVisit,skySamples,skyOffsets,pairedSamples,stack.constants}.ts` | 1, 2, 4, 5 |
| `src/utils/stack/solveDifferences.ts`, `src/@types/stack/DifferenceEdge.ts` (renamed) | 5 |
| `src/devServer/visits/{visitScience,f32View,readVisitPlan,createVisitPlanner,inventoryVisits,stackVisits,readBuildArgsOrExit}.ts` | 3, 6, 10, 12 |
| `src/utils/skycells/{parseBuildArgs,inShard}.ts`, `src/@types/skycells/BuildArgs.ts`, `src/@types/skycells/visits/VisitPlan.ts` | 6, 12 |
| `src/buildIndex.ts`, `src/buildPreviews.ts` | 6 |
| `src/devServer/levels/{levelsPlugin,levels.constants}.ts`, `src/@types/devServer/LevelsPluginOptions.ts` | 7 |
| `src/utils/asdf/parseAsdfTree.ts`, `src/@types/asdf/AsdfTree.ts`, `tests/fixtures/asdf/ngc2862-head-excerpt.yaml` | 8 |
| `src/utils/stack/gains/{gainKeyOf,inputGains,divideByGain,pairRatio,solveGains,pairObservations,parseObservations,weightedMedian}.ts`, `gains.constants.ts` | 9, 10, 11, 12 |
| `src/@types/gains/{DetectorGains,InputGains,GainObservation,PairRatio,PairObservations,ObservationsFile}.ts` | 9, 10, 11, 12 |
| `detectorGains.json`, `src/devServer/levels/cache/levelBuild.constants.ts` (moved from `utils/levels/levels.constants.ts`), `src/@types/levels/LevelManifest.ts`, `tsconfig.json` | 10 |
| `src/measureGains.ts`, `src/solveGains.ts`, `src/buildIndex.constants.ts` (`GAINS_DIR`, `DETECTOR_GAINS_FILE`), `package.json`, `README.md` | 12 |

## Ground preparation (own commits, first)

### Task 1: The context readers get their own folder · prep

**Files:** `src/utils/stack/contextInputs.ts` → `src/utils/stack/context/contextInputs.ts`, `src/utils/stack/contextKey.ts` → `src/utils/stack/context/contextKey.ts`, `src/utils/stack/context/context.constants.ts` (create, takes `CONTEXT_PLANE_BITS` from `src/utils/stack/stack.constants.ts`), and every importer (`src/utils/stack/skySamples.ts`, `src/utils/stack/addVisit.ts`, the tests that import them). Fix the doc references in `src/@types/asdf/AsdfTree.ts`, `src/@types/stack/SkySamples.ts` and `src/@types/stack/VisitOffsets.ts` if their wording names the old folder.

- [x] Move with `git mv`, then fix the imports.
- [x] No new test: a move. The suite passes unchanged, including `tests/conventions`.
- [x] Verify, commit (`Context readers get their own folder`).

### Task 2: The combination lookup is its own function · prep

**Files:** `src/utils/stack/context/comboLookup.ts` (create), `src/utils/stack/addVisit.ts`, `tests/stack/context/comboLookup.test.ts` (create).

**Signature:**
```ts
/** A per-pixel resolver of `valueOf(key, inputs)` for the input combination that made pixel `p`, cached per key. */
export function comboLookup(
    context: Uint32Array,
    planes: number,
    n: number,
    valueOf: (key: string, inputs: number[]) => number,
): (p: number) => number;
```
**Behaviour:** this is `addVisit.ts:20-42` lifted out. `valueOf` runs once per distinct `contextKey`, and `inputs` is `contextInputs` for that pixel. A one-plane context keeps its last context word's value, so a run of equal words never builds a key. `addVisit` keeps its own per-pixel loop and calls the resolver. Its fallback stays: the combination's offset, else the mean of its inputs' offsets, else `offsets.mean`.

- [x] Test `comboLookup calls valueOf once per combination and gives each pixel its combination's value` (one plane, context `[1, 1, 2, 1, 3]`: `valueOf` called 3 times, with inputs `[0]`, `[1]` and `[0, 1]`).
- [x] Test `comboLookup keys a two-plane pixel by both words` (context words of pixel 0 `1, 0` and pixel 1 `1, 1` resolve to different values; pixel 1's inputs are `[0, 32]`).
- [x] The existing `tests/stack/stackVisits.test.ts` passes unchanged.
- [x] Verify, commit (`The combination lookup is its own function`).

### Task 3: One decode per visit · prep

**Files:** `src/devServer/visits/visitScience.ts` (create), `src/@types/stack/VisitScience.ts` (create), `src/devServer/visits/stackVisits.ts`.

**Contract:**
```ts
/** One visit's decoded science image (MJy/sr) and context, `planes` planes of it (layout: `contextInputs`). */
export type VisitScience = { data: Float32Array; context: Uint32Array; planes: number };
export function visitScience(visit: VisitBlocks): VisitScience;
```
**Behaviour:** decodes `data` and `context` with `decodeVisitBlock`, views them as f32 and u32 (the `f32` and `u32` helpers in `stackVisits.ts:27-30` move here), and takes `planes` from `visit.tree.contextPlanes`. `samplesOf` and `addDecoded` call it. The one-visit path (`stackVisits.ts:111-117`) is left alone: it reads no context until Task 10. `samplesOf` stays private in `stackVisits.ts`.

- [x] No new test: a move. `tests/devServer/buildCoaddLevels.test.ts` and `tests/stack/` pass unchanged.
- [x] Verify, commit (`One decode per visit`).

### Task 4: Shared samples are their own function · prep

**Files:** `src/utils/stack/pairedSamples.ts` (create), `src/@types/stack/PairedValues.ts` (create), `src/utils/stack/skyOffsets.ts`.

**Contract:**
```ts
/** The values two visits' samples hold at the pixels they share, one list each, in pixel order. */
export type PairedValues = { a: number[]; b: number[] };
/** By `comboA * NODE_KEY_BASE + comboB`: the paired values of each combination pair `a` and `b` share. */
export function pairedSamples(a: SkySamples, b: SkySamples): Map<number, PairedValues>;
```
**Behaviour:** the merge-join of `skyOffsets.ts:33-43`, which keeps both values instead of their difference. `skyOffsets` takes `median` of the element-wise `a − b` for each key, and its result is unchanged.

- [x] Test `pairedSamples pairs only the pixels both visits sampled, by combination pair` (a: pixels `[0, 2, 4]`, combos `[0, 0, 1]`; b: pixels `[2, 3, 4]`, combos `[1, 1, 0]` → two keys: `0·65536 + 1` holds a `[a@2]`, b `[b@2]`; `1·65536 + 0` holds a `[a@4]`, b `[b@4]`).
- [x] `tests/stack/skyOffsets.test.ts` passes unchanged.
- [x] Verify, commit (`Shared samples are their own function`).

### Task 5: The difference solver says no unit · prep

**Files:** `src/@types/stack/SkyEdge.ts` → `src/@types/stack/DifferenceEdge.ts`, `src/utils/stack/solveSkyEdges.ts` → `src/utils/stack/solveDifferences.ts`, `src/utils/stack/skyOffsets.ts`, any test naming either.

**Contract:** `type DifferenceEdge = { a: number; b: number; w: number; d: number }`, documented as x_a − x_b = d between nodes `a` and `b`, weighted by `w`, with no unit. `solveDifferences(count, edges)` has today's body and return. Its doc says "each node's value" instead of "offset", and names the gauge: per connected component, the values weighted by each node's summed edge weight sum to 0. `skyOffsets` keeps its own MJy/sr wording.

- [x] Rename with `git mv`. No new test: a rename.
- [x] Verify, commit (`The difference solver says no unit`).

### Task 6: One visit plan reader and one CLI argument parser · prep

**Files:** `src/devServer/visits/readVisitPlan.ts` (create), `src/@types/skycells/visits/VisitPlan.ts` (create), `src/utils/skycells/parseBuildArgs.ts` (create), `src/@types/skycells/BuildArgs.ts` (create), `src/buildIndex.ts`, `src/buildPreviews.ts`, `tests/skycells/parseBuildArgs.test.ts` (create).

**Contract:**
```ts
/** The curated regions, and the inventory grouped into skycells with each pair's planned visits. */
export type VisitPlan = GroupedSkycells & { regions: Region[]; skipped: number };
/** Reads `regions.json` (REGIONS) and the inventory at `inventory`, and groups them (`groupSkycells`). */
export function readVisitPlan(inventory: URL, previewed: ReadonlySet<string>): Promise<VisitPlan>;

/** The region names a CLI was asked for (all when none) and its shard. */
export type BuildArgs = { wanted: Set<string>; shard?: Shard };
/** Throws an Error naming every unknown region and listing the known ones, or naming a bad `--shard=`. */
export function parseBuildArgs(args: string[], regions: Region[]): BuildArgs;
```
**Behaviour:** `buildIndex.ts:16-21` and `buildPreviews.ts:29-53` call these. `buildPreviews` prints a thrown message and exits 1, as it does today. Console output of both scripts is unchanged.

- [x] Test `parseBuildArgs names every unknown region and the known ones` (`['Orion', 'Nowhere', 'Elsewhere']` → the message holds `"Nowhere"`, `"Elsewhere"` and `Orion`).
- [x] Test `parseBuildArgs takes the shard apart from the region names` (`['--shard=1/4', 'Orion']` → wanted `{Orion}`, shard index 1, count 4; `[]` → wanted is every region).
- [x] Verify, commit (`One visit plan reader and one CLI argument parser`).

## Feature

### Task 7: On-demand builds plan their visits · review: yes

A bug: today `levelsPlugin.ts:106` builds a stale stacked set from its coadd alone. **Write the failing test first, run it, and see it fail. Then fix.**

**Files:** `src/devServer/levels/levelsPlugin.ts`, `src/@types/devServer/LevelsPluginOptions.ts`, `src/devServer/levels/levels.constants.ts`, `tests/devServer/levelsPlugin.test.ts`.

**Contract:**
```ts
/** … `planVisits` gives each pair coadd's visits as its region's rule plans them (default: the main checkout's inventory). */
export type LevelsPluginOptions = {
    root?: string;
    reader?: RangeReader;
    planVisits?: () => Promise<ReadonlyMap<string, CoaddRef[]>>;
};
```
**Behaviour:**
- `build(coadd, finestLevel)` takes its visits from `planVisits()`, never from `cached.visits`. The plan is awaited once, lazily, and memoised. A rejected plan is dropped, so the next build tries again.
- A coadd absent from the plan fails the build: `levels: <fileSetName> is not in the visit plan`. The reason reaches the client as other build failures do.
- The default `planVisits` is `readVisitPlan(<inventory>, new Set()).then((plan) => plan.visits)`. `<inventory>` is `join(dirname(gitCommonDir()), INVENTORY_FILE)` with `INVENTORY_FILE = 'packages/data/mast/inventory.jsonl'` in `levels.constants.ts`, beside `LEVELS_CACHE_DIR`. A missing file fails the build with its path relative to the main checkout.
- `coaddRefOf` is no longer imported here; delete it if nothing else uses it.

- [x] Test `a stale stacked set rebuilds from the visit rule, not from its coadd alone`. Write a manifest by hand into the temp root for `coadd` with `visits: [coadd, donor]` and `chunkPx` one off the build fields. Run the plugin with `planVisits` resolving `{coadd → [coadd, donor]}`, request the manifest and poll to done. The rebuilt manifest's `visits` is `[coadd, donor]`. **Run it before the fix: it must fail with `[coadd]`.**
- [x] Test `an on-demand build of a coadd the plan lacks fails and writes no manifest` (empty plan → the poll ends in the failure, and the temp root holds no manifest for it).
- [x] Existing `levelsPlugin` tests pass with `planVisits` resolving each test's coadd to `[coadd]`.
- [x] Verify, commit (`On-demand builds plan their visits from the rule`).

### Task 8: The tree names its inputs · review: yes

**Files:** `src/@types/asdf/AsdfTree.ts`, `src/utils/asdf/parseAsdfTree.ts`, `tests/fixtures/asdf/ngc2862-head-excerpt.yaml`, `tests/asdf/parseAsdfTree.test.ts`, and `tests/devServer/helpers/syntheticCoadd.ts` if its head needs the members.

**Contract:** `AsdfTree` gains `inputs: string[]`, documented as `meta.resample.members`, where index i is context id i (bit `i % 32` of plane `⌊i/32⌋`), and `[]` unless the context was asked for.

**Behaviour:**
- When `arrays` includes `context`, parse the flow sequence under `meta.resample`. It spans lines: `^ {4}resample:` then, at 6 spaces, `members: [a, b,\n        c]`. Split on commas and trim.
- Throw `ASDF tree: meta.resample.members not found` when it is absent.
- Throw `ASDF tree: <n> members do not fill <planes> context plane(s)` unless `32·(planes − 1) < n ≤ 32·planes`.
- Fixture: add these lines of the real NGC 2862 F158 head (`r01020_p_v04003001005001_142p27x59y40_f158`) to the excerpt, under a `  meta:` and `    resample:` block, keeping its other keys:
  ```yaml
      resample:
        good_bits: ~DO_NOT_USE
        members: [r0102004003001005001_0001_wfi13_f158_cal.asdf, r0102004003001005001_0001_wfi16_f158_cal.asdf,
          r0102004003001005001_0002_wfi13_f158_cal.asdf, r0102004003001005001_0002_wfi16_f158_cal.asdf,
          r0102004003001005001_0003_wfi13_f158_cal.asdf, r0102004003001005001_0003_wfi16_f158_cal.asdf,
          r0102004003001005001_0004_wfi13_f158_cal.asdf, r0102004003001005001_0004_wfi16_f158_cal.asdf,
          r0102004003001005001_0004_wfi17_f158_cal.asdf]
        pixel_scale_ratio: 0.5042345293317538
  ```

- [x] Test `parseAsdfTree reads the inputs of NGC 2862 F158 in order` (9 inputs; the first is `r0102004003001005001_0001_wfi13_f158_cal.asdf`, the last `…_0004_wfi17_f158_cal.asdf`).
- [x] Test `parseAsdfTree rejects members that do not fill the context planes` (the excerpt with its context shape edited to `[2, 5000, 5000]`: 9 members cannot fill 2 planes).
- [x] The existing test `parseAsdfTree reads a head without weight or context when only the science array is asked for` also asserts `inputs` is `[]`.
- [x] Verify, commit (`The tree names its inputs`).

### Task 9: An input's gain, and dividing it out

**Files:** `src/utils/stack/gains/gainKeyOf.ts`, `src/utils/stack/gains/inputGains.ts`, `src/utils/stack/gains/divideByGain.ts`, `src/@types/gains/InputGains.ts` (create all), `tests/stack/gains/gains.test.ts` (create).

**Contract:**
```ts
/** `<program>/<FILTER>/<DETECTOR>` of an input file name: `r0108301003001001001_0001_wfi11_f158_cal.asdf` → `1083/F158/WFI11`. Throws on any other shape. */
export function gainKeyOf(member: string): string;
/** Each input's gain by index, and the keys the table lacks: they take 1. */
export type InputGains = { gains: number[]; missing: string[] };
export function inputGains(inputs: readonly string[], table: Readonly<Record<string, number>>): InputGains;
/** In place: each made pixel divided by the mean gain of the inputs that made it; NaN and pixels of no input unchanged. Throws on a context input ≥ gains.length. */
export function divideByGain(science: VisitScience, gains: readonly number[]): void;
```
**Behaviour:** the program is the 5 digits after `r`, as a number. Detector and filter are upper-cased. `missing` holds each key once, in input order. `divideByGain` resolves per combination with `comboLookup`.

- [x] Test `gainKeyOf reads program, filter and detector from an input name` (the example above, and `r0102004003001005001_0004_wfi17_f158_cal.asdf` → `1020/F158/WFI17`; `foo.asdf` throws).
- [x] Test `inputGains gives a missing key gain 1 and names it once` (two inputs of one absent key, one present at 0.95 → gains `[1, 0.95, 1]`, missing `['…']` with one entry).
- [x] Test `divideByGain divides a two-input pixel by the mean of its gains`. One plane, data `[10, 10, 10, NaN]`, context `[1, 2, 3, 1]`, gains `[0.9, 1.1]` → `[11.111…, 9.0909…, 10, NaN]`; the third pixel is 10 / 1.0 exactly.
- [x] Test `divideByGain refuses a context input past the members` (context `[4]`, gains of length 2 → throws).
- [x] Verify, commit (`An input's gain, and dividing it out`).

### Task 10: Builds divide by the committed gains · review: yes

**Files:** `detectorGains.json` (create), `src/@types/gains/DetectorGains.ts` (create), `src/utils/stack/gains/gains.constants.ts` (create), `tsconfig.json` (`"resolveJsonModule": true`), `src/devServer/visits/stackVisits.ts`, `src/utils/stack/stack.constants.ts`, `src/utils/levels/levels.constants.ts`, `src/@types/levels/LevelManifest.ts`, `tests/devServer/helpers/syntheticCoadd.ts`, `tests/devServer/buildCoaddLevels.test.ts`, the tests that pin `version: 7`.

**Contract:**
```ts
/** The committed gain table: `id` names it in every manifest (`none` while empty); a key it lacks has gain 1. */
export type DetectorGains = { id: string; gains: Record<string, number> };
// detectorGains.json at this task: { "id": "none", "gains": {} }
// levels.constants.ts: LEVEL_MANIFEST_VERSION = 8; LEVEL_BUILD_FIELDS gains 'gains' (= DETECTOR_GAINS.id)
// (as built: both moved to src/devServer/levels/cache/levelBuild.constants.ts, so the explorer bundle stays free of the table)
// LevelManifest: version: 8; gains: string;
// stack.constants.ts: export const SCIENCE_ARRAYS: readonly VisitArray[] = ['data', 'context'];
```
**Behaviour:**
- The table has one home: `src/utils/stack/gains/gains.constants.ts` (created here; Task 11 adds its `GAIN_*` constants) exports `DETECTOR_GAINS: DetectorGains`, from `import table from '../../../../detectorGains.json' with { type: 'json' }`. `levels.constants.ts` (for the id) and `stackVisits` (for the gains) import `DETECTOR_GAINS` from there, never the JSON. Check the explorer bundle: `npm run build`, then grep `packages/explorer/dist` for `"gains"`. The table must not ship. If it does, move `LEVEL_BUILD_FIELDS` out of the file the explorer imports.
- Per visit, `inputGains(visit.tree.inputs, DETECTOR_GAINS.gains)`. A private `gainedScience(visit, gains)` = `visitScience` + `divideByGain`, called in pass 1, in pass 2 and on the one-visit path. The one-visit path reads `SCIENCE_ARRAYS`, and its `report.stage` order is unchanged.
- Once per build, if any key is missing: `levels: <coadd fileSetName> no gain for <keys joined by ', '>`.
- The `STACK_ARRAYS` doc: "a one-visit build reads `SCIENCE_ARRAYS`".
- The synthetic one-visit coadd gains a context block (input 0 everywhere), and its head names one member of a program absent from the table, so the chunk values stay `[1, 2, 3, 4]`.

- [x] Test `a build divides each input by its committed gain`. Module-mock `detectorGains.json` to `{ id: 't', gains: { '1020/F158/WFI13': 2 } }` and give the synthetic visit the member `r0102004003001005001_0001_wfi13_f158_cal.asdf`. The one-visit build's L5 chunk values are halved, and the manifest's `gains` is `t`.
- [x] Test `a build logs the keys its table lacks, once` (empty table, the logger hears one `no gain for 1020/F158/WFI13` line).
- [x] Existing `buildCoaddLevels`, `levelStore`, `levelsPlugin` and `progressRoute` tests pass. They spread `LEVEL_BUILD_FIELDS`, so they follow the bump.
- [x] Verify, commit (`Builds divide by the committed gains; manifest version 8`).

### Task 11: A pair's ratio, and the solve

**Files:** `src/utils/stack/gains/pairRatio.ts`, `src/utils/stack/gains/solveGains.ts`, `src/utils/stack/gains/gains.constants.ts` (add the `GAIN_*` constants), `src/@types/gains/PairRatio.ts`, `src/@types/gains/GainObservation.ts` (create all), `tests/stack/gains/pairRatio.test.ts`, `tests/stack/gains/solveGains.test.ts` (create).

**Contract:**
```ts
/** ln of the slope of a's binned medians against b's (d), and the samples in the bins used (w). */
export type PairRatio = { d: number; w: number };
/** null with fewer than GAIN_MIN_BINS bins of GAIN_BIN_MIN_SAMPLES, or a slope ≤ 0. */
export function pairRatio(a: ArrayLike<number>, b: ArrayLike<number>): PairRatio | null;
/** One measured edge: ln g_a − ln g_b = d between gain keys, weighted by w. */
export type GainObservation = { a: string; b: string; d: number; w: number };
/** Each key's gain exp(x): the weighted least squares of the edges by `solveDifferences`, zero mean ln g per group; and the group count. */
export function solveGains(observations: readonly GainObservation[]): { gains: Record<string, number>; groups: number };
```
**Constants** (`gains.constants.ts`, the first guesses; Task 12's sample run may retune them, and the ledger records the values used):
- `GAIN_BIN_EDGES = [0.5, 1, 2, 4, 8, 16, 32, 64, 128, 256, 512]` (MJy/sr, on the sample mean (a+b)/2);
- `GAIN_BIN_MIN_SAMPLES = 30`;
- `GAIN_MIN_BINS = 3`;
- `GAIN_MIN_SHARED = 1000`.

**Behaviour:** per bin, the medians of a and of b. Then a least-squares line m_a = s·m_b + c, weighted by bin counts. d = ln s.

- [x] Test `pairRatio reads the scale and ignores an offset`. b spans 1…400 MJy/sr, a = 0.941·b + 0.3 → d ≈ ln 0.941 within 1e-3, and w = the samples in the bins used.
- [x] Test `pairRatio gives null without a lever arm` (as built: four bins whose b medians sit one float32 ulp apart, so only the `GAIN_MIN_LEVER` guard gives null; the one-bin form could never fail).
- [x] Test `solveGains recovers three detectors' gains up to the gauge`. Edges built from g = {A: 0.95, B: 1.0, C: 1.05} with equal weights; expect the ratios A/B, C/B within 1e-9, Σ ln g = 0, groups 1. A second disconnected pair → groups 2.
- [x] Verify, commit (`A pair's ratio, and the solve`).

### Task 12: measure-gains and solve-gains

**Files:** `src/measureGains.ts`, `src/solveGains.ts` (create); as built, the pure parts went to `utils/stack/gains/{pairObservations,parseObservations,weightedMedian}.ts` with `@types/gains/{PairObservations,ObservationsFile}.ts`, and the shard filter and argument exit, shared with `buildPreviews`, to `utils/skycells/inShard.ts` and `devServer/visits/readBuildArgsOrExit.ts`; `package.json` (scripts `measure-gains`, `solve-gains`), `README.md` (a "Detector gains on Nexus" section with the spec's four-step workflow, verbatim commands).

**Behaviour:**
- `measure-gains [region …] [--shard=k/n]`: `readVisitPlan(INVENTORY, new Set())` and `parseBuildArgs`, then the stacked pairs (visits > 1) in the wanted regions, sharded as `buildPreviews` shards (index over the filtered list).
- Per pair, under `createLimiter(BUILD_LIMIT)` and `VISIT_BUDGET` as in `buildPreviews`:
  - `readVisitBlocks(visits, reader, silent, SCIENCE_ARRAYS)`;
  - per visit, `verifyVisitBlock` for `data` and `context`, then `skySamples(visitScience(v).data, …, SKY_MATCH_STRIDE)`, raw with no gains;
  - for every visit pair, `pairedSamples`: keep a combination pair when both combinations are single inputs (`samples.inputs[c].length === 1`), their `gainKeyOf` keys differ, and it holds ≥ `GAIN_MIN_SHARED` values; then `pairRatio`.
- Append one JSON line per pair, `{ pair: fileSetName, observations: GainObservation[] }`, to `build/gains/observations-<k>of<n>.jsonl` (`observations.jsonl` unsharded; `build/` is gitignored). The file's first line is `{ "constants": { GAIN_BIN_EDGES, GAIN_BIN_MIN_SAMPLES, GAIN_MIN_BINS, GAIN_MIN_SHARED, SKY_MATCH_STRIDE } }`. On start, refuse a file whose constants differ (name the file to delete), else skip the pairs it already holds. So a retune never mixes edges measured two ways. `solve-gains` refuses files whose constants differ from each other. Log `measured <pair> (<i>/<total>), <m> edges, <s> s`, and at the end the total seconds and the seconds spent reading versus measuring.
- `solve-gains`: read every `build/gains/*.jsonl`, run `solveGains` and write `detectorGains.json` with `id` = the first 12 hex of sha256 over `JSON.stringify` of the gains with sorted keys. Print the group count, every key with its gain, and per key pair the weighted-median raw ratio exp(d) and the corrected ratio exp(d − ln g_a + ln g_b).
- No new test: orchestration over tested helpers. The task's evidence is a run (Task 12 check below).

- [x] `npm run measure-gains -w @roman-explorer/data -- Orion --shard=0/20` runs to the end on the local inventory (main checkout). The controller runs the timing sample, not the implementer.
- [x] Verify, commit (`measure-gains and solve-gains`).

## Definition of Done

- **Deliverables:** `utils/stack/context/`, `comboLookup`, `visitScience`, `pairedSamples`, `solveDifferences`/`DifferenceEdge`, `readVisitPlan`, `parseBuildArgs`; `AsdfTree.inputs`; `utils/stack/gains/` (`gainKeyOf`, `inputGains`, `divideByGain`, `pairRatio`, `solveGains`, `pairObservations`, `parseObservations`, `weightedMedian`); `inShard`, `readBuildArgsOrExit`; `detectorGains.json` (`id: none`); `LEVEL_MANIFEST_VERSION` 8 with `gains` in `LEVEL_BUILD_FIELDS`, both in `devServer/levels/cache/levelBuild.constants.ts`; `measure-gains` and `solve-gains` scripts; the README's Nexus section.
- **Observable behaviours:**
  - A stale stacked set rebuilds from the rule's visits, and the test proves it failed before the fix.
  - A build with the empty table gives today's pixels: seam-check at the prep HEAD and at the feature HEAD, each on a copy of the seam sets, equals the baseline.
  - The measure pass on ~20 local Orion sets prints edges, and solve-gains prints raw F062 wfi16/wfi18 near 0.941 when those detectors are present, and corrected within 0.005 of 1.
  - A timing estimate for the Nexus measure pass, from that sample.
- **Deferred:** the Nexus measure, solve, commit of the real table, rebuild and sync (the main session); the Orion border-step acceptance (after the rebuild); gains for multi-input edges.

## As built

- **Seam-check.** Prep HEAD: 748/748, rows identical to baseline. Feature HEAD (8314bd6, cold, empty table): 741/748. carina's rows are identical. ngc2862's 7 FAILs (1.1–1.3σ, L3 bg-on, 58y39|59y39) come from Task 7: the cold ngc2862 sets now stack v03+v04 by the deepest rule, where the pristine cache held one-visit builds from the manifest bug. A cold build at f00cca5 (Task 7, before the gains) gives the same rows, and its 2,100 level files are byte-identical to the empty-table build, so the empty table changes no pixel.
- **Timing sample.** `Orion --shard=0/36` measured 21 pairs in 302 s wall, at 2.5 GB peak RSS. Reading took 881 s and measuring 8 s, summed over pairs, so the pass is I/O-bound. It yielded 10 edges, 12 keys and 4 groups; the F062 WFI16/WFI18 pair was not in the sample.
- **Measure quality (open).** In the sample, F106 WFI03/WFI04 at 083m06x39y50 gives per-bin ratios of 0.18–0.31, which is not one scale. The solve then gives F106 gains of 0.61–1.59. `pairRatio` has no fit-quality or plausibility gate, so the owner must rule on one before the Nexus measure.
- **Measure redesigned (owner rulings, after the sample).** A per-cell gate (57e100b) kept 1 edge in 50. Since f25aa9c, `measure-gains` writes raw binned medians with their errors, ungated, and `solve-gains` pools each key pair across cells in a fixed-effects fit (one slope, an intercept per observation) and gates the pooled fit. `pairRatio` and `weightedMedian` are gone; `pairBins` and `poolKeyPair` replace them.
